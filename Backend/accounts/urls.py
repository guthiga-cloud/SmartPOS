from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    ApproveEmployeeView,
    EmployeeCheckInView,
    EmployeeCheckOutView,
    AttendanceHistoryView,
    EmployeeListView,
    EmployeeRegistrationView,
    UserViewSet,
    RoleViewSet,
    ProfileView,
    ChangePasswordView,
    LogoutView,
    FastLoginView,
    RegistrationEligibilityView,
    AdminSecurityLogsView,
)

router = DefaultRouter()
router.register("roles", RoleViewSet, basename="role")
router.register("users", UserViewSet, basename="user")

urlpatterns = [
    path("", include(router.urls)),
    path("login/", FastLoginView.as_view(), name="accounts_login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="accounts_token_refresh"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("profile/", ProfileView.as_view(), name="profile"),
    path("change-password/", ChangePasswordView.as_view(), name="change-password"),
    path("employees/", EmployeeListView.as_view(), name="employees"),
    path("register/", EmployeeRegistrationView.as_view(), name="employee-register"),
    path("registration-eligibility/", RegistrationEligibilityView.as_view(), name="registration-eligibility"),
    path("admin/security-logs/", AdminSecurityLogsView.as_view(), name="admin-security-logs"),
    path("approve/<int:user_id>/", ApproveEmployeeView.as_view(), name="approve-employee"),
    path("checkin/", EmployeeCheckInView.as_view(), name="checkin"),
    path("checkout/", EmployeeCheckOutView.as_view(), name="checkout"),
    path("attendance/", AttendanceHistoryView.as_view(), name="attendance-history"),
]
