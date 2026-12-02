from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone


class Role(models.Model):
    name = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class User(AbstractUser):
    phone_number = models.CharField(max_length=20, blank=True)
    employee_id = models.CharField(max_length=30, unique=True, null=True, blank=True)
    profile_picture = models.ImageField(
        upload_to="profile_pictures/",
        blank=True,
        null=True
    )
    visible_password = models.CharField(
        max_length=128,
        blank=True,
        null=True,
        default="",
    )

    role = models.ForeignKey(
        Role,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.username

    STATUS_CHOICES = [
        ("PENDING", "Pending"),
        ("APPROVED", "Approved"),
        ("REJECTED", "Rejected"),
        ("DISABLED", "Disabled"),
    ]

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="PENDING",
    )

    is_approved = models.BooleanField(default=False)

    approved_by = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="approved_users",
    )

    approved_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    # Security & Abuse Prevention Fields
    registration_ip = models.GenericIPAddressField(
        null=True,
        blank=True,
        db_index=True,
    )
    device_fingerprint = models.CharField(
        max_length=64,
        null=True,
        blank=True,
        db_index=True,
    )
    failed_login_attempts = models.PositiveIntegerField(
        default=0,
    )
    locked_until = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        indexes = [
            models.Index(fields=["email"], name="user_email_idx"),
            models.Index(fields=["username"], name="user_username_idx"),
            models.Index(fields=["registration_ip"], name="user_reg_ip_idx"),
            models.Index(fields=["device_fingerprint"], name="user_dev_fp_idx"),
        ]


class SecurityEvent(models.Model):
    SEVERITY_CHOICES = [
        ("INFO", "Info"),
        ("WARNING", "Warning"),
        ("HIGH", "High"),
        ("CRITICAL", "Critical"),
    ]

    EVENT_CHOICES = [
        # User Activity
        ("USER_LOGIN", "User Login"),
        ("USER_LOGOUT", "User Logout"),
        ("USER_REGISTERED", "User Registered"),
        ("DOCUMENT_SCANNED", "Document Scanned"),
        ("TEXT_SCANNED", "Text Scanned"),
        ("REPORT_DOWNLOADED", "Report Downloaded"),
        ("REPORT_DELETED", "Report Deleted"),
        ("PROFILE_UPDATED", "Profile Updated"),
        # Security Alerts
        ("ACCOUNT_LOCKED", "Account Locked"),
        ("FAILED_LOGIN", "Failed Login"),
        ("REGISTRATION_BLOCKED", "Registration Blocked"),
        ("SPOOFED_FILE_UPLOAD", "Spoofed File Upload"),
        ("BOT_BLOCKED", "Bot Blocked"),
        ("USER_SUSPENDED", "User Suspended"),
        ("USER_DELETED", "User Deleted"),
        ("PASSWORD_RESET", "Password Reset"),
    ]

    user = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="security_events",
    )
    event_type = models.CharField(
        max_length=50,
        choices=EVENT_CHOICES,
        db_index=True,
    )
    severity = models.CharField(
        max_length=20,
        choices=SEVERITY_CHOICES,
        default="INFO",
        db_index=True,
    )
    ip_address = models.CharField(
        max_length=50,
        null=True,
        blank=True,
        db_index=True,
    )
    device_fingerprint = models.CharField(
        max_length=64,
        null=True,
        blank=True,
        db_index=True,
    )
    description = models.TextField()
    metadata = models.JSONField(
        default=dict,
        blank=True,
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True,
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["event_type"], name="sec_event_type_idx"),
            models.Index(fields=["severity"], name="sec_severity_idx"),
            models.Index(fields=["ip_address"], name="sec_ip_idx"),
            models.Index(fields=["created_at"], name="sec_created_at_idx"),
        ]

    def __str__(self):
        return f"[{self.severity}] {self.event_type} - {self.ip_address} ({self.created_at})"


class EmployeeAttendance(models.Model):
    employee = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="attendance",
    )
    check_in = models.DateTimeField(default=timezone.now)
    check_out = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.employee.username} - {self.check_in}"


class AuditLog(models.Model):

    ACTIONS = (
        ("LOGIN", "Login"),
        ("LOGOUT", "Logout"),
        ("REGISTER", "Register"),
        ("APPROVE", "Approve"),
        ("CHECKIN", "Check In"),
        ("CHECKOUT", "Check Out"),
        ("SALE", "Sale"),
        ("PRODUCT", "Product"),
        ("STOCK", "Stock"),
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    action = models.CharField(
        max_length=30,
        choices=ACTIONS
    )

    description = models.TextField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} - {self.action}"
