from rest_framework import serializers
from .models import Supplier, Purchase


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = ["id", "name", "phone", "email", "address", "created_at"]
        read_only_fields = ["id", "created_at"]


class PurchaseSerializer(serializers.ModelSerializer):
    supplier_name = serializers.ReadOnlyField(source="supplier.name")
    product_name = serializers.ReadOnlyField(source="product.name")
    purchased_by_name = serializers.ReadOnlyField(source="purchased_by.username")

    class Meta:
        model = Purchase
        fields = [
            "id",
            "supplier",
            "supplier_name",
            "product",
            "product_name",
            "quantity",
            "buying_price",
            "purchased_by",
            "purchased_by_name",
            "purchased_at",
        ]
        read_only_fields = ["id", "purchased_by", "purchased_at"]
