from django.db import models
from django.conf import settings


class AuditLog(models.Model):

    ACTIONS = [
        ("LOGIN", "Login"),
        ("LOGOUT", "Logout"),
        ("CHECK_IN", "Check In"),
        ("CHECK_OUT", "Check Out"),
        ("SALE", "Sale"),
        ("STOCK_IN", "Stock In"),
        ("STOCK_OUT", "Stock Out"),
        ("APPROVE_EMPLOYEE", "Approve Employee"),
        ("REJECT_EMPLOYEE", "Reject Employee"),
        ("DISABLE_USER", "Disable User"),
        ("ENABLE_USER", "Enable User"),
        ("PASSWORD_RESET", "Password Reset"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="audit_logs",
    )

    action = models.CharField(
        max_length=50,
        choices=ACTIONS,
    )

    description = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.action}"
