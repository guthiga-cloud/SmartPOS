from rest_framework.permissions import BasePermission
from core.models import StoreSetting


class MaintenanceModePermission(BasePermission):
    message = "System is currently undergoing scheduled maintenance. Non-SuperAdmin access is restricted."

    def has_permission(self, request, view):
        path = request.path
        # Allow GET requests to store settings and token endpoints
        if path.endswith("/settings/") and request.method == "GET":
            return True
        if path.endswith("/profile/") and request.method == "GET":
            return True
        if "/token/" in path or "/login/" in path:
            return True

        setting = StoreSetting.objects.first()
        if setting and setting.is_maintenance_mode:
            user = request.user
            is_super = user and user.is_authenticated and (
                getattr(user, "is_superuser", False) or 
                (hasattr(user, "role") and user.role and user.role.name == "Super Admin")
            )
            if not is_super:
                if setting.maintenance_message:
                    self.message = setting.maintenance_message
                return False

        return True
