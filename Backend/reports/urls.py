from django.urls import path
from .views import (
    DailyReportView,
    EmployeeReportAPIView,
    FinanceReportView,
    InventoryReportAPIView,
    SummaryReportView,
    ExportCSVReportView,
)

urlpatterns = [
    path("summary/", SummaryReportView.as_view(), name="summary-report"),
    path("export-csv/", ExportCSVReportView.as_view(), name="export-csv-report"),
    path("daily/", DailyReportView.as_view(), name="daily-report"),
    path("finance/", FinanceReportView.as_view(), name="finance-report"),
    path("inventory/", InventoryReportAPIView.as_view(), name="inventory-report"),
    path("employees/", EmployeeReportAPIView.as_view(), name="employee-report"),
]
