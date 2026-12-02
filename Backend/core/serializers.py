from rest_framework import serializers
from .models import StoreSetting


class StoreSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSetting
        fields = [
            "id",
            "store_name",
            "phone",
            "email",
            "address",
            "tax",
            "currency",
            "receipt_footer",
            "primary_color",
            "sidebar_color",
            "font_family",
            "is_maintenance_mode",
            "maintenance_message",
        ]
