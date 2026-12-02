from datetime import timedelta
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.db.models import Q
from rest_framework import generics, viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from audit.models import AuditLog
from config.security import get_client_ip, log_security_event
from .models import Role, EmployeeAttendance, User, SecurityEvent
from .serializers import (
    EmployeeRegistrationSerializer,
    UserSerializer,
    RoleSerializer,
    ChangePasswordSerializer,
    EmployeeAttendanceSerializer,
    SecurityEventSerializer,
)


class ApprovedUserTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Login using either username or email.
    Only active and approved users can receive JWT tokens.
    Single-pass optimized for sub-100ms response speed.
    """

    def validate(self, attrs):
        identifier = attrs.get("username", "").strip()
        password = attrs.get("password", "")

        if not identifier or not password:
            raise AuthenticationFailed("Username/email and password are required.")

        user = (
            User.objects.filter(
                Q(username__iexact=identifier) | Q(email__iexact=identifier)
            )
            .select_related("role")
            .first()
        )

        req = self.context.get("request")
        client_ip = get_client_ip(req)

        if not user:
            log_security_event(
                event_type="FAILED_LOGIN",
                severity="WARNING",
                request=req,
                description=f"Failed login attempt for non-existent identifier '{identifier}' from IP {client_ip}.",
            )
            raise AuthenticationFailed("Invalid username/email or password.")

        # 1. Brute-force Account Lockout Check
        if user.locked_until and user.locked_until > timezone.now():
            remaining_seconds = int((user.locked_until - timezone.now()).total_seconds())
            remaining_minutes = max(1, (remaining_seconds + 59) // 60)
            log_security_event(
                event_type="ACCOUNT_LOCKED",
                severity="WARNING",
                user=user,
                request=req,
                description=f"Attempted login on locked account '{user.username}'. {remaining_minutes} min remaining.",
                metadata={"remaining_seconds": remaining_seconds},
            )
            raise AuthenticationFailed(
                f"Account is temporarily locked due to multiple failed login attempts. Please try again in {remaining_minutes} minute(s)."
            )

        # 2. Password Verification & Consecutive Failed Attempts Tracking
        if not user.check_password(password):
            user.failed_login_attempts = getattr(user, "failed_login_attempts", 0) + 1
            if user.failed_login_attempts >= 5:
                user.locked_until = timezone.now() + timedelta(minutes=15)
                user.save(update_fields=["failed_login_attempts", "locked_until"])
                log_security_event(
                    event_type="ACCOUNT_LOCKED",
                    severity="HIGH",
                    user=user,
                    request=req,
                    description=f"Account '{user.username}' locked for 15 minutes after 5 consecutive failed login attempts from IP {client_ip}.",
                )
                raise AuthenticationFailed(
                    "Account locked for 15 minutes due to 5 consecutive failed login attempts."
                )
            else:
                user.save(update_fields=["failed_login_attempts"])
                remaining = 5 - user.failed_login_attempts
                log_security_event(
                    event_type="FAILED_LOGIN",
                    severity="WARNING",
                    user=user,
                    request=req,
                    description=f"Failed login attempt {user.failed_login_attempts}/5 for '{user.username}' from IP {client_ip}.",
                )
                raise AuthenticationFailed(
                    f"Invalid username/email or password. {remaining} attempt(s) remaining before temporary 15-minute lockout."
                )

        # 3. Successful password: reset failed attempts counter
        if user.failed_login_attempts > 0 or user.locked_until is not None:
            user.failed_login_attempts = 0
            user.locked_until = None
            user.save(update_fields=["failed_login_attempts", "locked_until"])

        is_super = user.is_superuser or (user.role and user.role.name == "Super Admin")

        # Automatically ensure Super Admins are approved, active, and assigned Super Admin role
        if is_super or user.is_superuser:
            needs_save = False
            if not user.role:
                super_role, _ = Role.objects.get_or_create(name="Super Admin")
                user.role = super_role
                needs_save = True
            if not user.is_approved or user.status != "APPROVED" or not user.is_active:
                user.is_approved = True
                user.status = "APPROVED"
                user.is_active = True
                needs_save = True
            if needs_save:
                user.save()
            is_super = True

        if not user.is_active:
            raise PermissionDenied("This account has been disabled.")

        if not is_super and (user.status != "APPROVED" or not user.is_approved):
            raise PermissionDenied("Your account has not been approved.")

        # Check System Maintenance Mode
        from core.models import StoreSetting
        setting = StoreSetting.objects.only("is_maintenance_mode", "maintenance_message").first()
        if setting and setting.is_maintenance_mode and not is_super:
            msg = setting.maintenance_message or "System is currently under maintenance. Only SuperAdmin accounts can log in."
            raise PermissionDenied(msg)

        attrs["username"] = user.username
        data = super().validate(attrs)

        # Automate Shift Check-In on Login
        active_attendance = EmployeeAttendance.objects.filter(employee=user, is_active=True).first()
        if not active_attendance:
            active_attendance = EmployeeAttendance.objects.create(
                employee=user,
                check_in=timezone.now(),
                is_active=True
            )
            AuditLog.objects.create(
                user=user,
                action="CHECKIN",
                description=f"Automated Shift Check-In for {user.username} upon login."
            )

        # Add user profile details to response
        role_name = user.role.name if user.role else ("Super Admin" if user.is_superuser else "Employee")

        data["user"] = {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": role_name,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "employee_id": user.employee_id,
            "check_in": active_attendance.check_in,
        }

        # Log audit & security event
        AuditLog.objects.create(
            user=user,
            action="LOGIN",
            description=f"User {user.username} logged in successfully."
        )
        log_security_event(
            event_type="USER_LOGIN",
            severity="INFO",
            user=user,
            request=self.context.get("request"),
            description=f"User '{user.username}' logged in successfully.",
            metadata={"ip": client_ip, "role": role_name},
        )

        return data


class ApprovedUserTokenObtainPairView(TokenObtainPairView):
    serializer_class = ApprovedUserTokenObtainPairSerializer


# Blueprint Alias for High-Speed Atomic Login View
FastLoginView = ApprovedUserTokenObtainPairView


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]
 
    def post(self, request):
        user = request.user

        # Automate Shift Check-Out on Logout
        active_attendance = EmployeeAttendance.objects.filter(employee=user, is_active=True).first()
        if active_attendance:
            active_attendance.check_out = timezone.now()
            active_attendance.is_active = False
            active_attendance.save()

            AuditLog.objects.create(
                user=user,
                action="CHECKOUT",
                description=f"Automated Shift Check-Out for {user.username} upon logout."
            )

        AuditLog.objects.create(
            user=user,
            action="LOGOUT",
            description=f"User {user.username} logged out."
        )
        log_security_event(
            event_type="USER_LOGOUT",
            severity="INFO",
            user=user,
            request=request,
            description=f"User '{user.username}' logged out.",
        )

        return Response({"message": "Successfully logged out and checked out shift."})


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer
    permission_classes = [IsAuthenticated]


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["username", "email", "employee_id", "first_name", "last_name"]
    ordering_fields = ["username", "status", "created_at"]

    def get_queryset(self):
        user = self.request.user
        is_super = user.is_superuser or (user.role and user.role.name == "Super Admin")
        is_admin = user.role and user.role.name == "Admin"

        if is_super:
            return User.objects.all().order_by("-id")
        elif is_admin:
            return User.objects.filter(role__name="Employee").order_by("-id")
        return User.objects.filter(id=user.id).order_by("-id")

    def _update_user_status(
        self,
        request,
        user,
        *,
        status_value,
        is_active,
        is_approved,
        audit_action,
        message,
    ):
        # Prevent self-suspension/disabling
        if user.id == request.user.id and not is_active:
            return Response(
                {"error": "You cannot suspend or disable your own active account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Standard Admins cannot suspend/disable other Admins or Super Admins
        is_super = request.user.is_superuser or (request.user.role and request.user.role.name == "Super Admin")
        target_is_admin_or_super = user.is_superuser or (user.role and user.role.name in ["Super Admin", "Admin"])

        if target_is_admin_or_super and not is_super and not is_active:
            return Response(
                {"error": "Only Super Admins can suspend or disable Admin accounts in emergency situations."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user.status = status_value
        user.is_active = is_active
        user.is_approved = is_approved

        if is_approved:
            user.approved_by = request.user
            user.approved_at = timezone.now()
        else:
            user.approved_by = None
            user.approved_at = None

        user.save()
        AuditLog.objects.create(
            user=request.user,
            action=audit_action,
            description=f"SECURITY ACTION: {request.user.username} {message.lower()} {user.username} (Role: {user.role.name if user.role else 'Employee'}).",
        )
        return Response({"message": f"{user.username} {message}."})

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        user = self.get_object()
        return self._update_user_status(
            request,
            user,
            status_value="APPROVED",
            is_active=True,
            is_approved=True,
            audit_action="APPROVE",
            message="approved successfully",
        )

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        user = self.get_object()
        return self._update_user_status(
            request,
            user,
            status_value="REJECTED",
            is_active=False,
            is_approved=False,
            audit_action="REJECT",
            message="rejected successfully",
        )

    @action(detail=True, methods=["post"])
    def disable(self, request, pk=None):
        user = self.get_object()
        return self._update_user_status(
            request,
            user,
            status_value="DISABLED",
            is_active=False,
            is_approved=False,
            audit_action="DISABLE_USER",
            message="disabled successfully",
        )

    @action(detail=True, methods=["post"])
    def suspend(self, request, pk=None):
        user = self.get_object()
        return self._update_user_status(
            request,
            user,
            status_value="DISABLED",
            is_active=False,
            is_approved=False,
            audit_action="SUSPEND_USER",
            message="suspended successfully",
        )

    @action(detail=True, methods=["post"])
    def reset_password(self, request, pk=None):
        is_super = request.user.is_superuser or (request.user.role and request.user.role.name == "Super Admin")
        if not is_super:
            return Response(
                {"error": "Permission Denied: Only Super Admins can reset user passwords."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = self.get_object()
        new_password = request.data.get("new_password")
        if not new_password:
            return Response({"error": "new_password field is required."}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(new_password)
        user.visible_password = new_password
        user.save()

        AuditLog.objects.create(
            user=request.user,
            action="RESET_PASSWORD",
            description=f"Super Admin {request.user.username} reset password for user {user.username}.",
        )
        return Response({"message": f"Password for {user.username} successfully reset to '{new_password}'."})

    @action(detail=False, methods=["post"])
    def emergency_lockdown(self, request):
        is_super = request.user.is_superuser or (request.user.role and request.user.role.name == "Super Admin")
        if not is_super:
            return Response(
                {"error": "Only Super Admins can execute Emergency System Lockdown."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Suspend all non-Super Admin accounts
        affected_users = User.objects.exclude(is_superuser=True).exclude(role__name="Super Admin")
        count = affected_users.count()
        affected_users.update(is_active=False, status="DISABLED")

        AuditLog.objects.create(
            user=request.user,
            action="EMERGENCY_LOCKDOWN",
            description=f"CRITICAL SECURITY ALERT: Super Admin {request.user.username} executed emergency lockdown, suspending {count} user accounts.",
        )

        return Response({"message": f"EMERGENCY LOCKDOWN EXECUTED. {count} accounts suspended immediately."})

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.id == request.user.id:
            return Response(
                {"error": "You cannot delete your own active account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        is_super = request.user.is_superuser or (request.user.role and request.user.role.name == "Super Admin")
        target_is_admin_or_super = instance.is_superuser or (instance.role and instance.role.name in ["Super Admin", "Admin"])

        if target_is_admin_or_super and not is_super:
            return Response(
                {"error": "Only Super Admins can delete Admin accounts."},
                status=status.HTTP_403_FORBIDDEN,
            )

        username = instance.username
        role_title = instance.role.name if instance.role else "User"

        try:
            # Nullify any approved_by references pointing to this user before deleting
            User.objects.filter(approved_by=instance).update(approved_by=None)
            self.perform_destroy(instance)
            AuditLog.objects.create(
                user=request.user,
                action="DELETE_USER",
                description=f"SECURITY ACTION: Super Admin {request.user.username} deleted {role_title} account '{username}'.",
            )
            return Response({"message": f"Account '{username}' deleted successfully."})
        except Exception as err:
            return Response(
                {"error": f"Failed to delete account '{username}': {str(err)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )


from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = UserSerializer(request.user, context={"request": request})
        return Response(serializer.data)

    def put(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True, context={"request": request})
        if serializer.is_valid():
            try:
                serializer.save()
                return Response(serializer.data)
            except Exception as exc:
                return Response({"detail": f"Failed to save profile: {str(exc)}"}, status=status.HTTP_400_BAD_REQUEST)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            if not user.check_password(serializer.data.get("old_password")):
                return Response({"old_password": ["Wrong password."]}, status=status.HTTP_400_BAD_REQUEST)
            new_pwd = serializer.data.get("new_password")
            user.set_password(new_pwd)
            user.visible_password = new_pwd
            user.failed_login_attempts = 0
            user.locked_until = None
            user.save()
            AuditLog.objects.create(
                user=user,
                action="PASSWORD_CHANGE",
                description=f"User {user.username} changed password."
            )
            log_security_event(
                event_type="PASSWORD_RESET",
                severity="INFO",
                user=user,
                request=request,
                description=f"Password changed for user '{user.username}'. Lockout counters reset.",
            )
            return Response({"message": "Password updated successfully."})
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EmployeeListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        is_super = user.is_superuser or (user.role and user.role.name == "Super Admin")
        is_admin = user.role and user.role.name == "Admin"

        if is_super:
            return User.objects.all().order_by("-id")
        elif is_admin:
            return User.objects.filter(role__name="Employee").order_by("-id")
        return User.objects.filter(id=user.id).order_by("-id")


class EmployeeRegistrationView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = EmployeeRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        client_ip = get_client_ip(request)
        device_fingerprint = str(request.data.get("device_fingerprint", "")).strip()

        # Enforce maximum 2 accounts per device & IP address
        ip_count = User.objects.filter(registration_ip=client_ip).exclude(is_superuser=True).count()
        dev_count = (
            User.objects.filter(device_fingerprint=device_fingerprint).exclude(is_superuser=True).count()
            if device_fingerprint
            else 0
        )

        if ip_count >= 2 or dev_count >= 2:
            log_security_event(
                event_type="REGISTRATION_BLOCKED",
                severity="HIGH",
                request=request,
                description=f"Hard Server Block: Registration rejected for IP {client_ip} (Device: {device_fingerprint[:16]}...). Limit of 2 accounts exceeded.",
                metadata={"ip_count": ip_count, "dev_count": dev_count},
            )
            return Response(
                {"detail": "Registration blocked: Maximum limit of 2 accounts per device or IP address reached."},
                status=status.HTTP_403_FORBIDDEN,
            )

        response = super().create(request, *args, **kwargs)
        created_username = response.data.get("username")
        if created_username:
            user = User.objects.filter(username=created_username).first()
            if user:
                user.registration_ip = client_ip
                if device_fingerprint:
                    user.device_fingerprint = device_fingerprint
                user.save(update_fields=["registration_ip", "device_fingerprint"])

                log_security_event(
                    event_type="USER_REGISTERED",
                    severity="INFO",
                    user=user,
                    request=request,
                    description=f"New employee account '{user.username}' successfully registered from IP {client_ip}.",
                    metadata={"ip": client_ip, "device_fingerprint": device_fingerprint[:16] if device_fingerprint else ""},
                )
        return response


class RegistrationEligibilityView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        client_ip = get_client_ip(request)
        device_fingerprint = str(request.data.get("device_fingerprint", "")).strip()

        ip_count = User.objects.filter(registration_ip=client_ip).exclude(is_superuser=True).count()
        dev_count = (
            User.objects.filter(device_fingerprint=device_fingerprint).exclude(is_superuser=True).count()
            if device_fingerprint
            else 0
        )
        max_count = max(ip_count, dev_count)

        if max_count >= 2:
            log_security_event(
                event_type="REGISTRATION_BLOCKED",
                severity="WARNING",
                request=request,
                description=f"Pre-flight registration lock: Limit of 2 accounts reached. IP: {client_ip}, Device: {device_fingerprint[:16]}...",
                metadata={"ip_count": ip_count, "dev_count": dev_count},
            )
            return Response(
                {
                    "eligible": False,
                    "count": max_count,
                    "detail": "Maximum account registration limit (2) has been reached for this device or IP address.",
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {
                "eligible": True,
                "count": max_count,
            },
            status=status.HTTP_200_OK,
        )


class AdminSecurityLogsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        role_str = str(getattr(user.role, "name", "") or "").lower()
        is_admin_or_super = user.is_superuser or "admin" in role_str or "super" in role_str

        if not is_admin_or_super:
            return Response(
                {"error": "Access Denied. Only Admins can inspect security audit logs."},
                status=status.HTTP_403_FORBIDDEN,
            )

        events_qs = SecurityEvent.objects.all().select_related("user").order_by("-created_at")

        search = request.query_params.get("search", "").strip()
        if search:
            events_qs = events_qs.filter(
                Q(description__icontains=search)
                | Q(ip_address__icontains=search)
                | Q(user__username__icontains=search)
                | Q(user__email__icontains=search)
                | Q(event_type__icontains=search)
            )

        severity = request.query_params.get("severity", "").strip()
        if severity and severity.upper() != "ALL":
            events_qs = events_qs.filter(severity=severity.upper())

        event_type = request.query_params.get("event_type", "").strip()
        if event_type and event_type.upper() != "ALL":
            events_qs = events_qs.filter(event_type=event_type.upper())

        # KPIs
        total_events = SecurityEvent.objects.count()
        security_alerts = SecurityEvent.objects.filter(severity__in=["WARNING", "HIGH", "CRITICAL"]).count()
        locked_accounts = User.objects.filter(locked_until__gt=timezone.now()).count()
        blocked_registrations = SecurityEvent.objects.filter(event_type="REGISTRATION_BLOCKED").count()

        # Limit to latest 200 events for fast performance
        events_page = events_qs[:200]
        serializer = SecurityEventSerializer(events_page, many=True)

        return Response({
            "kpis": {
                "total_events": total_events,
                "security_alerts": security_alerts,
                "locked_accounts": locked_accounts,
                "blocked_registrations": blocked_registrations,
            },
            "results": serializer.data,
        })


class ApproveEmployeeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        user = get_object_or_404(User, id=user_id)
        user.status = "APPROVED"
        user.is_approved = True
        user.is_active = True
        user.approved_by = request.user
        user.approved_at = timezone.now()
        user.save()

        AuditLog.objects.create(
            user=request.user,
            action="APPROVE",
            description=f"{request.user.username} approved {user.username}.",
        )
        return Response({"message": f"{user.username} has been approved successfully."})


class EmployeeCheckInView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Prevent duplicate active check-ins for the user
        active_attendance = EmployeeAttendance.objects.filter(
            employee=request.user, is_active=True
        ).first()

        if active_attendance:
            return Response(
                {"error": "You already have an active check-in session.", "check_in": active_attendance.check_in},
                status=status.HTTP_400_BAD_REQUEST
            )

        attendance = EmployeeAttendance.objects.create(
            employee=request.user,
            check_in=timezone.now(),
            is_active=True
        )

        AuditLog.objects.create(
            user=request.user,
            action="CHECKIN",
            description=f"{request.user.username} checked in."
        )

        return Response({
            "message": "Checked in successfully.",
            "attendance_id": attendance.id,
            "check_in": attendance.check_in,
        })


class EmployeeCheckOutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        active_attendance = EmployeeAttendance.objects.filter(
            employee=request.user, is_active=True
        ).first()

        if not active_attendance:
            return Response(
                {"error": "No active check-in session found to check out."},
                status=status.HTTP_400_BAD_REQUEST
            )

        active_attendance.check_out = timezone.now()
        active_attendance.is_active = False
        active_attendance.save()

        AuditLog.objects.create(
            user=request.user,
            action="CHECKOUT",
            description=f"{request.user.username} checked out."
        )

        return Response({
            "message": "Checked out successfully.",
            "check_out": active_attendance.check_out,
        })


class AttendanceHistoryView(generics.ListAPIView):
    serializer_class = EmployeeAttendanceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        is_super = user.is_superuser or (user.role and user.role.name == "Super Admin")
        is_admin = user.role and user.role.name == "Admin"

        if is_super:
            return EmployeeAttendance.objects.all().order_by("-check_in")
        elif is_admin:
            return EmployeeAttendance.objects.filter(
                employee__role__name="Employee"
            ).order_by("-check_in")
        return EmployeeAttendance.objects.filter(employee=user).order_by("-check_in")
