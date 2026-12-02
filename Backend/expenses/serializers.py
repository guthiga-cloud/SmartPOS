from rest_framework import serializers
from .models import Expense


class ExpenseSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.ReadOnlyField(source="recorded_by.username")

    class Meta:
        model = Expense
        fields = [
            "id",
            "title",
            "category",
            "amount",
            "description",
            "recorded_by",
            "recorded_by_name",
            "created_at",
        ]
        read_only_fields = ["id", "recorded_by", "created_at"]
