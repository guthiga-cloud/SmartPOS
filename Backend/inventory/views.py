from decimal import Decimal
from rest_framework import viewsets, filters, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from audit.models import AuditLog
from accounts.permissions import IsAdmin
from products.models import Product, StockMovement
from .models import StockIn
from .serializers import StockInSerializer, StockMovementSerializer


class StockInViewSet(viewsets.ModelViewSet):
    queryset = StockIn.objects.all().order_by("-received_at")
    serializer_class = StockInSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["product__name", "supplier__name", "notes"]

    def get_permissions(self):
        if self.action in ["update", "partial_update", "destroy"]:
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        stock_in = serializer.save(received_by=self.request.user)
        product = stock_in.product
        product.stock_quantity += stock_in.quantity
        if stock_in.cost_price:
            product.cost_price = stock_in.cost_price
        product.save(update_fields=["stock_quantity", "cost_price"])
        
        # Log automated Stock Movement IN record
        supplier_str = stock_in.supplier.name if stock_in.supplier else "Direct Check-In"
        notes_str = f"Restock ({supplier_str})."
        if stock_in.notes:
            notes_str += f" Notes: {stock_in.notes}"
            
        StockMovement.objects.create(
            product=stock_in.product,
            performed_by=self.request.user,
            movement_type="IN",
            quantity=stock_in.quantity,
            buying_price=stock_in.cost_price,
            selling_price=stock_in.product.selling_price or stock_in.cost_price,
            notes=notes_str,
        )

        AuditLog.objects.create(
            user=self.request.user,
            action="STOCK",
            description=f"{self.request.user.username} received stock in ({stock_in.quantity} units) for {stock_in.product.name} ({supplier_str})."
        )

    def perform_update(self, serializer):
        stock_in = serializer.save()
        StockMovement.objects.create(
            product=stock_in.product,
            performed_by=self.request.user,
            movement_type="ADJUSTMENT",
            quantity=stock_in.quantity,
            buying_price=stock_in.cost_price,
            selling_price=stock_in.product.selling_price or stock_in.cost_price,
            notes=f"Admin updated stock receipt #{stock_in.id} to {stock_in.quantity} units.",
        )
        AuditLog.objects.create(
            user=self.request.user,
            action="STOCK",
            description=f"{self.request.user.username} edited stock check-in #{stock_in.id} ({stock_in.product.name})."
        )

    def perform_destroy(self, instance):
        p_name = instance.product.name
        qty = instance.quantity
        rec_id = instance.id
        instance.delete()
        AuditLog.objects.create(
            user=self.request.user,
            action="STOCK",
            description=f"{self.request.user.username} deleted incorrect stock check-in receipt #{rec_id} ({p_name}, {qty} units removed)."
        )


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = StockMovement.objects.all().order_by("-created_at")
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["product__name", "movement_type", "notes", "performed_by__username"]

    def get_queryset(self):
        queryset = super().get_queryset()
        movement_type = self.request.query_params.get("movement_type")
        if movement_type and movement_type.upper() in ["IN", "OUT", "ADJUSTMENT"]:
            queryset = queryset.filter(movement_type=movement_type.upper())
        return queryset


class StockAdjustmentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        product_id = request.data.get("product")
        movement_type = request.data.get("movement_type") # IN, OUT, ADJUSTMENT
        quantity = int(request.data.get("quantity", 0))
        notes = request.data.get("notes", "")

        if movement_type not in ["IN", "OUT", "ADJUSTMENT"]:
            return Response({"error": "Invalid movement type"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({"error": "Product not found"}, status=status.HTTP_404_NOT_FOUND)

        if movement_type == "IN":
            product.stock_quantity += quantity
        elif movement_type == "OUT":
            if product.stock_quantity < quantity:
                return Response({"error": "Cannot reduce stock below 0"}, status=status.HTTP_400_BAD_REQUEST)
            product.stock_quantity -= quantity
        elif movement_type == "ADJUSTMENT":
            product.stock_quantity = quantity

        product.save()

        movement = StockMovement.objects.create(
            product=product,
            performed_by=request.user,
            movement_type=movement_type,
            quantity=quantity,
            buying_price=product.cost_price,
            selling_price=product.selling_price,
            notes=notes,
        )

        AuditLog.objects.create(
            user=request.user,
            action="STOCK",
            description=f"{request.user.username} performed stock {movement_type} on {product.name} to new quantity: {product.stock_quantity}."
        )

        return Response({
            "message": f"Stock adjusted successfully to {product.stock_quantity}.",
            "new_stock": product.stock_quantity
        })
