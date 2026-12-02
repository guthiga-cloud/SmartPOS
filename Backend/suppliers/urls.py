from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SupplierViewSet, PurchaseViewSet

router = DefaultRouter()
router.register(r"purchases", PurchaseViewSet, basename="purchase")
router.register(r"", SupplierViewSet, basename="supplier")

urlpatterns = [
    path("", include(router.urls)),
]
