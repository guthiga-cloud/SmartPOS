from rest_framework import serializers
from .models import Category, Product, StockMovement


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "description", "is_active", "product_count", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_product_count(self, obj):
        return obj.products.count()


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), required=False, allow_null=True
    )
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source="category", write_only=True, required=False, allow_null=True
    )
    category_name = serializers.ReadOnlyField(source="category.name")
    created_by_name = serializers.ReadOnlyField(source="created_by.username")
    is_low_stock = serializers.SerializerMethodField()
    cost_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=True)
    selling_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)
    sku = serializers.CharField(required=False, allow_null=True, allow_blank=True, default="")
    barcode = serializers.CharField(required=False, allow_null=True, allow_blank=True, default="")
    brand = serializers.CharField(required=False, allow_null=True, allow_blank=True, default="")

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "category_id",
            "category_name",
            "created_by",
            "created_by_name",
            "name",
            "brand",
            "sku",
            "barcode",
            "cost_price",
            "selling_price",
            "stock_quantity",
            "minimum_stock",
            "is_low_stock",
            "image",
            "is_active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_by", "created_at", "updated_at"]

    def get_is_low_stock(self, obj):
        return obj.stock_quantity <= obj.minimum_stock

    def validate_name(self, value):
        if value:
            name_clean = value.strip()
            qs = Product.objects.filter(name__iexact=name_clean)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError("Product already exists. Please use the Restock button.")
        return value

    def validate(self, attrs):
        cost_price = attrs.get("cost_price")
        if cost_price is None and self.instance:
            cost_price = self.instance.cost_price

        selling_price = attrs.get("selling_price")
        if selling_price is None or float(selling_price) == 0:
            attrs["selling_price"] = cost_price or 0

        return attrs


class StockMovementSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source="product.name")
    category_name = serializers.ReadOnlyField(source="product.category.name", default="Uncategorized")
    brand = serializers.ReadOnlyField(source="product.brand", default="")
    barcode = serializers.ReadOnlyField(source="product.barcode", default="")
    performed_by_name = serializers.ReadOnlyField(source="performed_by.username")

    class Meta:
        model = StockMovement
        fields = "__all__"
        read_only_fields = ["id", "created_at"]
