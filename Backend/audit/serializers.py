from rest_framework import serializers

from .models import AuditLog


class AuditLogSerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source="user.username")
    user_full_name = serializers.SerializerMethodField()
    user_role = serializers.SerializerMethodField()
    user_profile_picture = serializers.SerializerMethodField()

    class Meta:
        model = AuditLog
        fields = (
            "id",
            "user",
            "user_full_name",
            "user_role",
            "user_profile_picture",
            "action",
            "description",
            "created_at",
        )

    def get_user_full_name(self, obj):
        if not obj.user:
            return "System"
        full = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full if full else obj.user.username

    def get_user_role(self, obj):
        if not obj.user or not obj.user.role:
            return "System"
        return obj.user.role.name

    def get_user_profile_picture(self, obj):
        if obj.user and obj.user.profile_picture:
            return obj.user.profile_picture.url
        return None
