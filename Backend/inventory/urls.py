from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import StockInViewSet, StockMovementViewSet, StockAdjustmentView

router = DefaultRouter()
router.register("stock-in", StockInViewSet, basename="stock-in")
router.register("movements", StockMovementViewSet, basename="stock-movement")

urlpatterns = [
    path("adjust/", StockAdjustmentView.as_view(), name="stock-adjust"),
    path("", include(router.urls)),
]
