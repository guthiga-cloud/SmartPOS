from django.urls import path

from .views import DashboardAPIView
from .chart import SalesChartAPIView

urlpatterns = [
    path("", DashboardAPIView.as_view()),
    path("chart/", SalesChartAPIView.as_view()),
]
