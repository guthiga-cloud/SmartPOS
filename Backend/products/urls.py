from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CategoryViewSet, ProductViewSet, StockInView, BarcodeLookupView

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"", ProductViewSet, basename="product")

urlpatterns = [
    path("stock-in/", StockInView.as_view(), name="stock-in"),
    path("barcode/<str:barcode>/", BarcodeLookupView.as_view(), name="barcode"),
    path("", include(router.urls)),
]
