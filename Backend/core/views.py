from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import StoreSetting
from .serializers import StoreSettingSerializer
from audit.models import AuditLog


class StoreSettingView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated()]

    def get(self, request):
        setting = StoreSetting.objects.first()
        if not setting:
            setting = StoreSetting.objects.create(
                store_name="Immanutech Limited",
                phone="+254 700 000 000",
                email="info@immanutech.com",
                address="Nairobi, Kenya",
                tax=16.00,
                currency="KES",
                receipt_footer="Thank you for shopping with Immanutech Limited!",
                primary_color="#0284c7",
                sidebar_color="#0f172a",
                font_family="Inter",
                is_maintenance_mode=False,
                maintenance_message="The POS system is currently undergoing scheduled maintenance. Please check back shortly."
            )
        serializer = StoreSettingSerializer(setting)
        return Response(serializer.data)

    def put(self, request):
        setting = StoreSetting.objects.first()
        if not setting:
            setting = StoreSetting.objects.create(
                store_name="Immanutech Limited",
                phone="+254 700 000 000",
                email="info@immanutech.com",
                address="Nairobi, Kenya",
                tax=16.00,
                currency="KES",
                receipt_footer="Thank you for shopping with Immanutech Limited!",
                primary_color="#0284c7",
                sidebar_color="#0f172a",
                font_family="Inter",
                is_maintenance_mode=False,
                maintenance_message="The POS system is currently undergoing scheduled maintenance. Please check back shortly."
            )
        
        user = request.user
        is_super = user.is_superuser or (hasattr(user, "role") and user.role and user.role.name == "Super Admin")

        # Restrict system branding & maintenance mode toggles to SuperAdmin
        data = request.data.copy()
        if not is_super:
            data.pop("is_maintenance_mode", None)
            data.pop("maintenance_message", None)
            data.pop("primary_color", None)
            data.pop("sidebar_color", None)
            data.pop("font_family", None)

        serializer = StoreSettingSerializer(setting, data=data, partial=True)
        if serializer.is_valid():
            instance = serializer.save()

            if instance.is_maintenance_mode:
                from accounts.models import EmployeeAttendance
                from django.utils import timezone
                active_shifts = EmployeeAttendance.objects.filter(is_active=True).exclude(
                    employee__is_superuser=True
                ).exclude(
                    employee__role__name="Super Admin"
                )
                now = timezone.now()
                for shift in active_shifts:
                    shift.is_active = False
                    shift.check_out = now
                    shift.save()

            AuditLog.objects.create(
                user=request.user,
                action="SETTINGS",
                description=f"{request.user.username} updated store settings (Maintenance Mode: {instance.is_maintenance_mode})."
            )
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SystemResetView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        is_super = user and user.is_authenticated and (
            getattr(user, "is_superuser", False) or 
            (hasattr(user, "role") and user.role and user.role.name == "Super Admin")
        )
        if not is_super:
            return Response(
                {"detail": "Only SuperAdmin accounts can perform a system data reset."},
                status=status.HTTP_403_FORBIDDEN
            )

        password = request.data.get("password")
        if not password or not user.check_password(password):
            return Response(
                {"detail": "Invalid SuperAdmin password authorization."},
                status=status.HTTP_400_BAD_REQUEST
            )

        filter_type = request.data.get("range", "all_time")
        start_date_str = request.data.get("start_date")
        end_date_str = request.data.get("end_date")
        data_type = request.data.get("data_type", "all")

        from reports.views import get_date_range
        from sales.models import Sale, SaleItem
        from expenses.models import Expense
        from accounts.models import EmployeeAttendance

        start_date, end_date = get_date_range(filter_type, start_date_str, end_date_str)

        deleted_sales = 0
        deleted_expenses = 0
        deleted_shifts = 0
        deleted_audit = 0

        # 1. Clean Sales
        if data_type in ["all", "sales"]:
            sales_qs = Sale.objects.all()
            if start_date and end_date:
                sales_qs = sales_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)
            deleted_sales = sales_qs.count()
            sale_ids = list(sales_qs.values_list("id", flat=True))
            SaleItem.objects.filter(sale_id__in=sale_ids).delete()
            sales_qs.delete()

        # 2. Clean Expenses
        if data_type in ["all", "expenses"]:
            expenses_qs = Expense.objects.all()
            if start_date and end_date:
                expenses_qs = expenses_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)
            deleted_expenses = expenses_qs.count()
            expenses_qs.delete()

        # 3. Clean Shifts / Attendance
        if data_type in ["all", "shifts"]:
            shifts_qs = EmployeeAttendance.objects.all()
            if start_date and end_date:
                shifts_qs = shifts_qs.filter(check_in__date__gte=start_date, check_in__date__lte=end_date)
            deleted_shifts = shifts_qs.count()
            shifts_qs.delete()

        # 4. Clean Audit Logs
        if data_type in ["all", "audit"]:
            audit_qs = AuditLog.objects.all()
            if start_date and end_date:
                audit_qs = audit_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)
            deleted_audit = audit_qs.count()
            audit_qs.delete()

        time_desc = f"Period: {filter_type.replace('_', ' ').title()}"
        if start_date and end_date:
            time_desc += f" ({start_date} to {end_date})"

        AuditLog.objects.create(
            user=user,
            action="SYSTEM_RESET",
            description=f"SuperAdmin {user.username} executed system data cleanup [{time_desc}] (Sales: {deleted_sales}, Expenses: {deleted_expenses}, Shifts: {deleted_shifts}, Audit: {deleted_audit})."
        )

        return Response({
            "message": f"System database cleanup executed successfully for {time_desc}.",
            "deleted_sales": deleted_sales,
            "deleted_expenses": deleted_expenses,
            "deleted_shifts": deleted_shifts,
            "deleted_audit": deleted_audit,
        })
