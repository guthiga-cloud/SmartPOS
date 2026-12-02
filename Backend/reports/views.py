import csv
from datetime import datetime, timedelta
from decimal import Decimal
from django.http import HttpResponse
from django.db.models import F, Sum, Count
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin
from expenses.models import Expense
from sales.models import Sale, SaleItem
from products.models import Product


def get_date_range(filter_type, start_date_str=None, end_date_str=None):
    now = timezone.now()
    today = now.date()

    if filter_type == "today":
        return today, today
    elif filter_type == "yesterday":
        yesterday = today - timedelta(days=1)
        return yesterday, yesterday
    elif filter_type == "this_week":
        start = today - timedelta(days=today.weekday())
        return start, today
    elif filter_type == "last_week":
        start_this_week = today - timedelta(days=today.weekday())
        start_last_week = start_this_week - timedelta(days=7)
        end_last_week = start_this_week - timedelta(days=1)
        return start_last_week, end_last_week
    elif filter_type == "this_month":
        start = today.replace(day=1)
        return start, today
    elif filter_type == "last_month":
        first_of_this_month = today.replace(day=1)
        last_day_of_last_month = first_of_this_month - timedelta(days=1)
        first_day_of_last_month = last_day_of_last_month.replace(day=1)
        return first_day_of_last_month, last_day_of_last_month
    elif filter_type == "this_year":
        start = today.replace(month=1, day=1)
        return start, today
    elif filter_type == "last_year":
        start = today.replace(year=today.year - 1, month=1, day=1)
        end = today.replace(year=today.year - 1, month=12, day=31)
        return start, end
    elif filter_type == "custom" and start_date_str and end_date_str:
        try:
            start = datetime.strptime(start_date_str, "%Y-%m-%d").date()
            end = datetime.strptime(end_date_str, "%Y-%m-%d").date()
            return start, end
        except ValueError:
            pass
    return None, None


class DailyReportView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        today = timezone.now().date()
        sales = Sale.objects.filter(created_at__date=today)
        total_sales = sales.aggregate(total=Sum("total_amount"))["total"] or 0
        return Response({
            "date": str(today),
            "total_sales": total_sales,
            "transactions": sales.count(),
        })


class FinanceReportView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        sales = Sale.objects.aggregate(total=Sum("total_amount"))["total"] or 0
        profit = Sale.objects.aggregate(total=Sum("total_profit"))["total"] or 0
        expenses = Expense.objects.aggregate(total=Sum("amount"))["total"] or 0
        net_profit = profit - expenses
        return Response({
            "sales": sales,
            "gross_profit": profit,
            "expenses": expenses,
            "net_profit": net_profit,
        })


class InventoryReportAPIView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        inventory = Product.objects.aggregate(
            stock_value=Sum(F("stock_quantity") * F("cost_price")),
            selling_value=Sum(F("stock_quantity") * F("selling_price")),
        )
        return Response(inventory)


class EmployeeReportAPIView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        report = Sale.objects.values("employee__username").annotate(
            sales=Sum("total_amount"),
            profit=Sum("total_profit"),
        )
        return Response(report)


class SummaryReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        filter_type = request.query_params.get("range", "today")
        start_date_str = request.query_params.get("start_date")
        end_date_str = request.query_params.get("end_date")

        start_date, end_date = get_date_range(filter_type, start_date_str, end_date_str)

        sales_qs = Sale.objects.all()
        expenses_qs = Expense.objects.all()

        if start_date and end_date:
            sales_qs = sales_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)
            expenses_qs = expenses_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)

        total_sales = sales_qs.aggregate(total=Sum("total_amount"))["total"] or Decimal("0")
        total_profit = sales_qs.aggregate(total=Sum("total_profit"))["total"] or Decimal("0")
        total_expenses = expenses_qs.aggregate(total=Sum("amount"))["total"] or Decimal("0")
        net_profit = total_profit - total_expenses
        total_orders = sales_qs.count()

        inventory_stats = Product.objects.aggregate(
            total_items=Sum("stock_quantity"),
            cost_value=Sum(F("stock_quantity") * F("cost_price")),
            retail_value=Sum(F("stock_quantity") * F("selling_price")),
        )

        employee_sales = list(
            sales_qs.values("employee__username")
            .annotate(sales_total=Sum("total_amount"), profit_total=Sum("total_profit"), orders=Count("id"))
            .order_by("-sales_total")
        )

        return Response({
            "filter_type": filter_type,
            "start_date": str(start_date) if start_date else None,
            "end_date": str(end_date) if end_date else None,
            "total_sales": float(total_sales),
            "total_profit": float(total_profit),
            "total_expenses": float(total_expenses),
            "net_profit": float(net_profit),
            "total_orders": total_orders,
            "inventory": {
                "total_items": inventory_stats["total_items"] or 0,
                "cost_value": float(inventory_stats["cost_value"] or 0),
                "retail_value": float(inventory_stats["retail_value"] or 0),
            },
            "employee_performance": employee_sales,
        })


class ExportCSVReportView(APIView):
    def get(self, request):
        user = request.user
        if not user or not user.is_authenticated:
            token_str = request.query_params.get("token")
            if token_str:
                from rest_framework_simplejwt.tokens import AccessToken
                from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
                from accounts.models import User
                try:
                    token = AccessToken(token_str)
                    user_id = token.get("user_id")
                    user = User.objects.filter(id=user_id).first()
                except (InvalidToken, TokenError):
                    pass

        if not user or not user.is_authenticated:
            return Response({"detail": "Authentication credentials were not provided."}, status=401)

        report_type = request.query_params.get("type", "sales")
        filter_type = request.query_params.get("range")
        start_date_str = request.query_params.get("start_date")
        end_date_str = request.query_params.get("end_date")

        start_date, end_date = get_date_range(filter_type, start_date_str, end_date_str)

        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="{report_type}_report.csv"'

        writer = csv.writer(response)

        if report_type == "sales":
            writer.writerow(["Invoice Number", "Date", "Employee", "Customer", "Payment Method", "Total Amount", "Profit"])
            sales_qs = Sale.objects.all()
            if start_date and end_date:
                sales_qs = sales_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)
            for sale in sales_qs.order_by("-created_at"):
                writer.writerow([
                    sale.invoice_number,
                    sale.created_at.strftime("%Y-%m-%d %H:%M"),
                    sale.employee.username if sale.employee else "N/A",
                    sale.customer.name if sale.customer else "Walk-in",
                    sale.payment_method,
                    sale.total_amount,
                    sale.total_profit,
                ])

        elif report_type == "inventory":
            writer.writerow(["Product Name", "SKU", "Category", "Stock Quantity", "Cost Price", "Selling Price", "Stock Value"])
            for p in Product.objects.all().order_by("name"):
                writer.writerow([
                    p.name,
                    p.sku,
                    p.category.name if p.category else "N/A",
                    p.stock_quantity,
                    p.cost_price,
                    p.selling_price,
                    p.stock_quantity * p.cost_price,
                ])

        elif report_type == "expenses":
            writer.writerow(["Title", "Category", "Amount", "Recorded By", "Date"])
            expenses_qs = Expense.objects.all()
            if start_date and end_date:
                expenses_qs = expenses_qs.filter(created_at__date__gte=start_date, created_at__date__lte=end_date)
            for e in expenses_qs.order_by("-created_at"):
                writer.writerow([
                    e.title,
                    e.category,
                    e.amount,
                    e.recorded_by.username if e.recorded_by else "N/A",
                    e.created_at.strftime("%Y-%m-%d %H:%M"),
                ])

        return response
