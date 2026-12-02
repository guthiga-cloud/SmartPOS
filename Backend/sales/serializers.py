from decimal import Decimal
from django.db import transaction
from rest_framework import serializers
from audit.models import AuditLog
from products.models import Product, StockMovement
from .models import Sale, SaleItem


class SaleItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source="product.name")
    selling_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)
    subtotal = serializers.ReadOnlyField()

    class Meta:
        model = SaleItem
        fields = [
            "id",
            "product",
            "product_name",
            "quantity",
            "cost_price",
            "selling_price",
            "subtotal",
            "profit",
        ]
        read_only_fields = ["id", "cost_price", "subtotal", "profit"]


class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemSerializer(many=True)
    employee_name = serializers.ReadOnlyField(source="employee.username")
    customer_name = serializers.ReadOnlyField(source="customer.name")

    class Meta:
        model = Sale
        fields = [
            "id",
            "invoice_number",
            "employee",
            "employee_name",
            "customer",
            "customer_name",
            "payment_method",
            "mpesa_code",
            "amount_paid",
            "change_given",
            "tax_amount",
            "discount_amount",
            "total_amount",
            "total_profit",
            "items",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "invoice_number",
            "employee",
            "employee_name",
            "customer_name",
            "total_amount",
            "total_profit",
            "created_at",
        ]

    @transaction.atomic
    def create(self, validated_data):
        items_data = validated_data.pop("items")
        request = self.context.get("request")

        if validated_data.get("payment_method") == "MPESA" and not validated_data.get("mpesa_code"):
            raise serializers.ValidationError({"mpesa_code": "M-Pesa Transaction Code is required for M-Pesa payments!"})

        if request and hasattr(request, "user") and request.user.is_authenticated:
            validated_data["employee"] = request.user

        sale = Sale.objects.create(**validated_data)

        total_subtotal = Decimal("0")
        total_profit = Decimal("0")

        for item_data in items_data:
            product = item_data["product"]
            quantity = item_data["quantity"]
            custom_price = item_data.get("selling_price")

            if product.stock_quantity < quantity:
                raise serializers.ValidationError(
                    f"Not enough stock for {product.name}. Available: {product.stock_quantity}"
                )

            cost_price_val = product.cost_price or Decimal("0")
            selling_price_val = custom_price if custom_price else (product.selling_price or cost_price_val)

            sale_item = SaleItem.objects.create(
                sale=sale,
                product=product,
                quantity=quantity,
                cost_price=cost_price_val,
                selling_price=selling_price_val,
            )

            # Deduct stock quantity for sold product
            product.stock_quantity -= quantity
            product.save(update_fields=["stock_quantity"])

            # Record automated Stock OUT movement for the sale item
            StockMovement.objects.create(
                product=product,
                performed_by=sale.employee,
                movement_type="OUT",
                quantity=quantity,
                buying_price=cost_price_val,
                selling_price=selling_price_val,
                notes=f"Sale (Invoice #{sale.invoice_number})",
            )

            total_subtotal += sale_item.subtotal
            total_profit += sale_item.profit

        tax = Decimal(str(sale.tax_amount or 0))
        discount = Decimal(str(sale.discount_amount or 0))

        grand_total = total_subtotal + tax - discount
        if grand_total < 0:
            grand_total = Decimal("0")

        sale.total_amount = grand_total
        sale.total_profit = total_profit

        if sale.amount_paid and sale.amount_paid > grand_total:
            sale.change_given = sale.amount_paid - grand_total
        else:
            sale.change_given = Decimal("0")

        sale.save()

        if sale.customer:
            # Award 1 loyalty point per 100 currency units spent
            points = int(grand_total // 100)
            if points > 0:
                sale.customer.loyalty_points += points
                sale.customer.save()

        user_for_log = request.user if (request and hasattr(request, "user") and request.user.is_authenticated) else sale.employee
        ref_text = f" (Ref: {sale.mpesa_code})" if sale.mpesa_code else ""
        AuditLog.objects.create(
            user=user_for_log,
            action="SALE",
            description=f"Completed Sale #{sale.invoice_number} - Total: {sale.total_amount} ({sale.payment_method}{ref_text})"
        )

        return sale
