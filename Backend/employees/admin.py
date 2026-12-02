from django.contrib import admin
from .models import Attendance


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = (
        "employee",
        "check_in",
        "check_out",
        "hours_worked",
        "is_active",
    )

    list_filter = ("is_active",)
    search_fields = ("employee__username",)
