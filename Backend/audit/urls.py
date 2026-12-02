from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AuditLogViewSet, DataPurgeView

router = DefaultRouter()
router.register("", AuditLogViewSet, basename="audit-log")

urlpatterns = [
    path("purge-data/", DataPurgeView.as_view(), name="purge-data"),
    path("", include(router.urls)),
]
