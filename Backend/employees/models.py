from django.db import models
from accounts.models import User
from django.utils import timezone


class Attendance(models.Model):

    employee = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="attendance_records"
    )

    check_in = models.DateTimeField(default=timezone.now)

    check_out = models.DateTimeField(
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=20,
        default="Present"
    )

    hours_worked = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-check_in"]

    def calculate_hours(self):
        if self.check_out:
            duration = self.check_out - self.check_in
            self.hours_worked = round(duration.total_seconds() / 3600, 2)

    def save(self, *args, **kwargs):
        self.calculate_hours()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.employee.username} - {self.check_in.date()}"
