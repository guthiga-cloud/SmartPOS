from decimal import Decimal
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import RetrieveAPIView

from audit.models import AuditLog
from accounts.permissions import IsAdmin
from .models import Category, Product, StockMovement
from .serializers import CategorySerializer, ProductSerializer, StockMovementSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]

    def get_permissions(self):
        if self.action in ["update", "partial_update", "destroy"]:
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().order_by("-created_at")
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "brand", "category__name"]
    ordering_fields = ["name", "stock_quantity", "selling_price", "created_at"]

    def get_permissions(self):
        if self.action in ["update", "partial_update", "destroy"]:
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        queryset = super().get_queryset()
        category = self.request.query_params.get("category")
        low_stock = self.request.query_params.get("low_stock")

        if category:
            queryset = queryset.filter(category_id=category)

        if low_stock and low_stock.lower() == "true":
            queryset = [p for p in queryset if p.stock_quantity <= p.minimum_stock]
            p_ids = [p.id for p in queryset]
            return Product.objects.filter(id__in=p_ids)

        return queryset

    def perform_create(self, serializer):
        product = serializer.save(created_by=self.request.user)
        if product.stock_quantity > 0:
            StockMovement.objects.create(
                product=product,
                performed_by=self.request.user,
                movement_type="IN",
                quantity=product.stock_quantity,
                buying_price=product.cost_price,
                selling_price=product.selling_price or product.cost_price,
                notes=f"New Item (Initial Quantity: {product.stock_quantity})",
            )
        AuditLog.objects.create(
            user=self.request.user,
            action="PRODUCT",
            description=f"{self.request.user.username} created product: {product.name} (Brand: {product.brand})."
        )

    def perform_update(self, serializer):
        product = serializer.save()
        AuditLog.objects.create(
            user=self.request.user,
            action="PRODUCT",
            description=f"{self.request.user.username} updated product: {product.name}."
        )

    def perform_destroy(self, instance):
        name = instance.name
        instance.delete()
        AuditLog.objects.create(
            user=self.request.user,
            action="PRODUCT",
            description=f"{self.request.user.username} deleted product: {name}."
        )


class StockInView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            quantity = int(request.data.get("quantity") or 0)
            buying_price = Decimal(str(request.data.get("buying_price") or 0))
            selling_price = Decimal(str(request.data.get("selling_price") or 0))
        except (ValueError, TypeError, Exception):
            return Response(
                {"error": "Invalid quantity or prices provided."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        notes = request.data.get("notes", "")

        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response(
                {"error": "Product not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if buying_price > 0:
            product.cost_price = buying_price
        if selling_price > 0:
            product.selling_price = selling_price

        product.stock_quantity += quantity
        product.save()

        StockMovement.objects.create(
            product=product,
            performed_by=request.user,
            movement_type="IN",
            quantity=quantity,
            buying_price=product.cost_price,
            selling_price=product.selling_price,
            notes=notes,
        )

        AuditLog.objects.create(
            user=request.user,
            action="STOCK",
            description=f"{request.user.username} added stock ({quantity} units) to {product.name}."
        )

        return Response({
            "message": "Stock added successfully.",
            "new_stock": product.stock_quantity,
        })


class BarcodeLookupView(RetrieveAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, barcode):
        try:
            product = Product.objects.get(barcode=barcode)
        except Product.DoesNotExist:
            return Response(
                {"error": "Product not found"},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = ProductSerializer(product)
        return Response(serializer.data)
