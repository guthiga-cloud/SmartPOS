from rest_framework import serializers


class DashboardSerializer(serializers.Serializer):
    total_products = serializers.IntegerField()
    total_employees = serializers.IntegerField()
    today_sales = serializers.DecimalField(max_digits=12, decimal_places=2)
    today_profit = serializers.DecimalField(max_digits=12, decimal_places=2)
