from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import SaleViewSet
from .receipt import ReceiptAPIView

router = DefaultRouter()
router.register("", SaleViewSet)

urlpatterns = [
    path("", include(router.urls)),
    path("receipt/<int:pk>/", ReceiptAPIView.as_view()),
]
