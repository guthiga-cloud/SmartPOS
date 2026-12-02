from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AttendanceViewSet,
    CheckInView,
    CheckOutView,
    EmployeePerformanceView,
)

router = DefaultRouter()
router.register("attendance", AttendanceViewSet, basename="attendance")

urlpatterns = [
    path("", include(router.urls)),
    path("check-in/", CheckInView.as_view(), name="check-in"),
    path("check-out/", CheckOutView.as_view(), name="check-out"),
    path(
        "performance/",
        EmployeePerformanceView.as_view(),
        name="employee-performance",
    ),
]
