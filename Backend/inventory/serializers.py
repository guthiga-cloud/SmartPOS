from rest_framework import serializers
from products.models import StockMovement
from .models import StockIn


from suppliers.models import Supplier


class StockInSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    supplier = serializers.PrimaryKeyRelatedField(
        queryset=Supplier.objects.all(),
        required=False,
        allow_null=True
    )
    supplier_name = serializers.SerializerMethodField()
    employee_name = serializers.CharField(source="received_by.username", read_only=True)

    def get_supplier_name(self, obj):
        return obj.supplier.name if obj.supplier else "Direct Check-In"

    class Meta:
        model = StockIn
        fields = "__all__"
        read_only_fields = ["id", "received_by", "received_at"]


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name", read_only=True)
    category_name = serializers.CharField(source="product.category.name", read_only=True, default="Uncategorized")
    brand = serializers.CharField(source="product.brand", read_only=True, default="")
    barcode = serializers.CharField(source="product.barcode", read_only=True, default="")
    performed_by_name = serializers.CharField(source="performed_by.username", read_only=True)

    class Meta:
        model = StockMovement
        fields = "__all__"
        read_only_fields = ["id", "created_at"]
