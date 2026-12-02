from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, Role, AuditLog


@admin.register(Role)
class RoleAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "description")
    search_fields = ("name",)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = (
        "username",
        "email",
        "employee_id",
        "role",
        "is_staff",
    )

    fieldsets = UserAdmin.fieldsets + (
        (
            "SmartPOS Information",
            {
                "fields": (
                    "phone_number",
                    "employee_id",
                    "profile_picture",
                    "role",
                )
            },
        ),
    )


admin.site.register(AuditLog)
