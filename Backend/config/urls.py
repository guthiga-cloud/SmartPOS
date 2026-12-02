"""
URL configuration for config project.
"""
from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse
from django.utils import timezone
from rest_framework_simplejwt.views import TokenRefreshView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from accounts.views import ApprovedUserTokenObtainPairView

from django.conf import settings
from django.conf.urls.static import static


def health_check(request):
    """
    Lightweight, zero-DB keep-warm health endpoint for UptimeRobot / cron-job.org.
    """
    return JsonResponse({
        "status": "healthy",
        "service": "SmartPOS Backend",
        "timestamp": timezone.now().isoformat(),
    })


urlpatterns = [
    path("api/health/", health_check, name="health_check"),
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "swagger/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path(
        "redoc/",
        SpectacularRedocView.as_view(url_name="schema"),
        name="redoc",
    ),
    path("api/accounts/", include("accounts.urls")),
    path("api/sales/", include("sales.urls")),
    path("api/dashboard/", include("dashboard.urls")),
    path("api/inventory/", include("inventory.urls")),
    path("api/reports/", include("reports.urls")),
    path("api/products/", include("products.urls")),
    path("api/audit/", include("audit.urls")),
    path("api/expenses/", include("expenses.urls")),
    path("api/suppliers/", include("suppliers.urls")),
    path("api/settings/", include("core.urls")),
    path("api/login/", ApprovedUserTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
]

from django.views.static import serve
from django.urls import re_path

urlpatterns += [
    re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
]
