from django.urls import path
from .views import StoreSettingView, SystemResetView

urlpatterns = [
    path("", StoreSettingView.as_view(), name="store_setting"),
    path("system-reset/", SystemResetView.as_view(), name="system_reset"),
]
