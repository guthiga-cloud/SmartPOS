from rest_framework.permissions import BasePermission


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                request.user.is_superuser
                or (request.user.role and request.user.role.name == "Super Admin")
            )
        )


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                request.user.is_superuser
                or (request.user.role and request.user.role.name in ["Super Admin", "Admin"])
            )
        )


class IsAdminUserOnly(BasePermission):
    """Allows only standard Admin or Super Admin."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                request.user.is_superuser
                or (request.user.role and request.user.role.name in ["Admin", "Super Admin"])
            )
        )


class IsEmployee(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role
            and request.user.role.name == "Employee"
        )
