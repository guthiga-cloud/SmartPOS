from django.db.models import Sum, Count
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from accounts.models import User, EmployeeAttendance
from products.models import Product
from sales.models import Sale, SaleItem
from expenses.models import Expense


class DashboardAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        role_name = user.role.name if user.role else ("Super Admin" if user.is_superuser else "Employee")
        is_admin = role_name in ["Super Admin", "Admin"] or user.is_superuser

        today = timezone.now().date()

        if is_admin:
            today_sales_qs = Sale.objects.filter(created_at__date=today)
            recent_sales_qs = Sale.objects.filter(created_at__date=today).order_by("-created_at")[:10]
        else:
            today_sales_qs = Sale.objects.filter(created_at__date=today, employee=user)
            recent_sales_qs = Sale.objects.filter(created_at__date=today, employee=user).order_by("-created_at")[:10]

        today_sales = today_sales_qs.aggregate(total=Sum("total_amount"))["total"] or 0
        today_profit = today_sales_qs.aggregate(total=Sum("total_profit"))["total"] or 0
        today_orders = today_sales_qs.count()

        total_sales_all_time = (
            Sale.objects.aggregate(total=Sum("total_amount"))["total"] or 0 if is_admin
            else Sale.objects.filter(employee=user).aggregate(total=Sum("total_amount"))["total"] or 0
        )
        total_products = Product.objects.count()
        total_employees = User.objects.filter(is_active=True).count()
        pending_users = User.objects.filter(status="PENDING").count()
        active_shifts_count = EmployeeAttendance.objects.filter(is_active=True).count()

        all_products = Product.objects.all()
        low_stock_products = [p for p in all_products if p.stock_quantity <= max(p.minimum_stock, 2)]
        low_stock_count = len(low_stock_products)

        today_expenses = Expense.objects.filter(created_at__date=today).aggregate(total=Sum("amount"))["total"] or 0
        total_expenses_all_time = Expense.objects.aggregate(total=Sum("amount"))["total"] or 0

        # Group today's sales by employee for Admins (excluding Super Admin developer accounts)
        sales_by_employee = []
        if is_admin:
            active_employees = (
                User.objects.filter(is_active=True)
                .exclude(is_superuser=True)
                .exclude(role__name="Super Admin")
                .select_related("role")
            )
            emp_map = {}
            for emp in active_employees:
                name = f"{emp.first_name} {emp.last_name}".strip() or emp.username
                dp_url = emp.profile_picture.url if emp.profile_picture else None
                emp_map[emp.id] = {
                    "id": emp.id,
                    "name": name,
                    "username": emp.username,
                    "role": emp.role.name if emp.role else "Employee",
                    "profile_picture": dp_url,
                    "total_sales": 0.0,
                    "order_count": 0,
                }

            all_today_sales = Sale.objects.filter(created_at__date=today).select_related("employee", "employee__role")
            for s in all_today_sales:
                emp = s.employee
                if not emp:
                    continue
                is_emp_super = emp.is_superuser or (emp.role and emp.role.name == "Super Admin")
                if is_emp_super:
                    continue
                if emp.id not in emp_map:
                    name = f"{emp.first_name} {emp.last_name}".strip() or emp.username
                    dp_url = emp.profile_picture.url if emp.profile_picture else None
                    emp_map[emp.id] = {
                        "id": emp.id,
                        "name": name,
                        "username": emp.username,
                        "role": emp.role.name if emp.role else "Employee",
                        "profile_picture": dp_url,
                        "total_sales": 0.0,
                        "order_count": 0,
                    }
                emp_map[emp.id]["total_sales"] += float(s.total_amount)
                emp_map[emp.id]["order_count"] += 1

            sales_by_employee = sorted(
                emp_map.values(),
                key=lambda x: (x["total_sales"], x["order_count"]),
                reverse=True
            )

        recent_sales = [
            {
                "id": s.id,
                "invoice_number": s.invoice_number,
                "employee": (f"{s.employee.first_name} {s.employee.last_name}".strip() or s.employee.username) if s.employee else "Cashier",
                "customer": s.customer.name if s.customer else "Walk-in Customer",
                "total_amount": float(s.total_amount),
                "payment_method": s.payment_method,
                "created_at": s.created_at.strftime("%H:%M:%S") if s.created_at else "",
            }
            for s in recent_sales_qs
        ]

        # Top 5 selling products today
        top_products_qs = (
            SaleItem.objects.filter(sale__created_at__date=today)
            .values("product__name")
            .annotate(total_qty=Sum("quantity"))
            .order_by("-total_qty")[:5]
        )
        if not top_products_qs.exists():
            top_products_qs = (
                SaleItem.objects.values("product__name")
                .annotate(total_qty=Sum("quantity"))
                .order_by("-total_qty")[:5]
            )

        top_products = [
            {"name": item["product__name"], "quantity": item["total_qty"]}
            for item in top_products_qs
        ]

        return Response({
            "is_admin": is_admin,
            "role": role_name,
            "today_date": str(today),
            "today_sales": float(today_sales),
            "today_profit": float(today_profit),
            "today_orders": today_orders,
            "total_sales_all_time": float(total_sales_all_time),
            "total_products": total_products,
            "total_employees": total_employees,
            "pending_users": pending_users,
            "active_shifts_count": active_shifts_count,
            "low_stock": low_stock_count,
            "low_stock_products": [
                {"id": p.id, "name": p.name, "stock_quantity": p.stock_quantity, "minimum_stock": p.minimum_stock}
                for p in low_stock_products[:5]
            ],
            "today_expenses": float(today_expenses),
            "total_expenses": float(total_expenses_all_time),
            "sales_by_employee": sales_by_employee,
            "recent_sales": recent_sales,
            "top_products": top_products,
        })
