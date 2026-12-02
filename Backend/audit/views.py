from datetime import datetime
from django.utils import timezone
from rest_framework import viewsets, filters, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from sales.models import Sale
from inventory.models import StockIn
from products.models import Product, StockMovement
from .models import AuditLog
from .serializers import AuditLogSerializer


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all().order_by("-created_at")
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["user__username", "action", "description"]
    ordering_fields = ["created_at", "action"]


class DataPurgeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        role_str = str(getattr(user.role, "name", "") or getattr(user, "role_name", "") or user.role or "").lower()
        is_super = user.is_superuser or "super admin" in role_str or "superadmin" in role_str or "admin" in role_str

        if not is_super:
            return Response(
                {"error": "Access Denied. Only SuperAdmin can execute system data purge operations."},
                status=status.HTTP_403_FORBIDDEN,
            )

        purge_mode = request.data.get("purge_mode")  # 'cutoff_date', 'all_historical_transactions', 'reset_stock_balances'
        cutoff_date_str = request.data.get("cutoff_date")  # e.g., "2025-12-31"

        deleted_counts = {
            "sales": 0,
            "stock_ins": 0,
            "stock_movements": 0,
            "audit_logs": 0,
        }

        if purge_mode == "cutoff_date":
            if not cutoff_date_str:
                return Response({"error": "Please select a valid cutoff date."}, status=status.HTTP_400_BAD_REQUEST)

            try:
                dt = datetime.strptime(cutoff_date_str, "%Y-%m-%d")
                cutoff_dt = timezone.make_aware(dt) if timezone.is_naive(dt) else dt
            except ValueError:
                return Response({"error": "Invalid date format. Use YYYY-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)

            sales_to_delete = Sale.objects.filter(created_at__lt=cutoff_dt)
            deleted_counts["sales"] = sales_to_delete.count()
            sales_to_delete.delete()

            stock_ins = StockIn.objects.filter(received_at__lt=cutoff_dt)
            deleted_counts["stock_ins"] = stock_ins.count()
            stock_ins.delete()

            movements = StockMovement.objects.filter(created_at__lt=cutoff_dt)
            deleted_counts["stock_movements"] = movements.count()
            movements.delete()

            audits = AuditLog.objects.filter(created_at__lt=cutoff_dt)
            deleted_counts["audit_logs"] = audits.count()
            audits.delete()

            notes = f"SuperAdmin {user.username} purged historical data before {cutoff_date_str}."

        elif purge_mode == "all_historical_transactions":
            sales_cnt = Sale.objects.all().count()
            Sale.objects.all().delete()
            deleted_counts["sales"] = sales_cnt

            stockin_cnt = StockIn.objects.all().count()
            StockIn.objects.all().delete()
            deleted_counts["stock_ins"] = stockin_cnt

            mov_cnt = StockMovement.objects.all().count()
            StockMovement.objects.all().delete()
            deleted_counts["stock_movements"] = mov_cnt

            audit_cnt = AuditLog.objects.all().count()
            AuditLog.objects.all().delete()
            deleted_counts["audit_logs"] = audit_cnt

            notes = f"SuperAdmin {user.username} executed ALL HISTORICAL TRANSACTION PURGE."

        elif purge_mode == "reset_stock_balances":
            updated_cnt = Product.objects.all().update(stock_quantity=0)
            notes = f"SuperAdmin {user.username} reset all product stock balances to 0."
            deleted_counts["products_reset"] = updated_cnt

        else:
            return Response({"error": "Invalid purge mode selected."}, status=status.HTTP_400_BAD_REQUEST)

        # Log high-level Audit entry
        AuditLog.objects.create(
            user=user,
            action="SYSTEM",
            description=f"SYSTEM DATA PURGE: {notes}"
        )

        return Response({
            "message": "Data purge operation completed successfully.",
            "mode": purge_mode,
            "deleted_counts": deleted_counts,
        })
