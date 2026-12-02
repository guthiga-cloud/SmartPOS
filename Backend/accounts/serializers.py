from rest_framework import serializers
from config.security import validate_strong_password, validate_file_magic_bytes
from .models import Role, User, EmployeeAttendance, SecurityEvent


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "name", "description"]


class UserSerializer(serializers.ModelSerializer):
    role_name = serializers.ReadOnlyField(source="role.name")
    role_id = serializers.PrimaryKeyRelatedField(
        queryset=Role.objects.all(), source="role", write_only=True, required=False, allow_null=True
    )
    profile_picture = serializers.ImageField(required=False, allow_null=True)

    def validate_profile_picture(self, value):
        if value:
            request = self.context.get("request")
            validate_file_magic_bytes(value, request=request)
        return value

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "employee_id",
            "phone_number",
            "role",
            "role_id",
            "role_name",
            "status",
            "profile_picture",
            "visible_password",
            "is_approved",
            "is_active",
            "created_at",
            "date_joined",
        ]
        read_only_fields = ["id", "employee_id", "created_at", "date_joined"]

    def update(self, instance, validated_data):
        role_data = validated_data.pop("role", None)
        if role_data is not None:
            instance.role = role_data

        profile_picture_data = validated_data.pop("profile_picture", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if profile_picture_data is not None:
            try:
                instance.profile_picture = profile_picture_data
                instance.save()
            except Exception as e:
                # Revert image change, save text details and raise specific validation error
                old_pic = User.objects.get(pk=instance.pk).profile_picture
                instance.profile_picture = old_pic
                instance.save()
                raise serializers.ValidationError({
                    "profile_picture": f"Cloudinary Upload Error ({str(e)}). Please verify CLOUDINARY_API_SECRET in Render Environment Variables."
                })
        else:
            instance.save()

        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if request and hasattr(request, "user") and request.user and request.user.is_authenticated:
            user = request.user
            is_superadmin = user.is_superuser or (user.role and user.role.name == "Super Admin")
            if not is_superadmin:
                data.pop("visible_password", None)
        else:
            data.pop("visible_password", None)
        return data


class EmployeeRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    device_fingerprint = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=""
    )

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "first_name",
            "last_name",
            "employee_id",
            "phone_number",
            "password",
            "device_fingerprint",
        ]

    def validate_password(self, value):
        validate_strong_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        device_fingerprint = validated_data.pop("device_fingerprint", "")
        role = Role.objects.filter(name="Employee").first()

        user = User(**validated_data)
        user.set_password(password)
        user.visible_password = password
        user.role = role
        user.status = "PENDING"
        user.is_approved = False
        user.is_active = False
        if device_fingerprint:
            user.device_fingerprint = device_fingerprint

        user.save()
        return user


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

    def validate_new_password(self, value):
        validate_strong_password(value)
        return value


class EmployeeAttendanceSerializer(serializers.ModelSerializer):
    employee_name = serializers.ReadOnlyField(source="employee.username")
    employee_full_name = serializers.SerializerMethodField()
    employee_role = serializers.SerializerMethodField()
    employee_profile_picture = serializers.SerializerMethodField()

    class Meta:
        model = EmployeeAttendance
        fields = [
            "id",
            "employee",
            "employee_name",
            "employee_full_name",
            "employee_role",
            "employee_profile_picture",
            "check_in",
            "check_out",
            "is_active",
        ]

    def get_employee_full_name(self, obj):
        if not obj.employee:
            return "Employee"
        full = f"{obj.employee.first_name} {obj.employee.last_name}".strip()
        return full if full else obj.employee.username

    def get_employee_role(self, obj):
        if not obj.employee or not obj.employee.role:
            return "Employee"
        return obj.employee.role.name

    def get_employee_profile_picture(self, obj):
        if obj.employee and obj.employee.profile_picture:
            return obj.employee.profile_picture.url
        return None


class SecurityEventSerializer(serializers.ModelSerializer):
    username = serializers.SerializerMethodField()
    user_email = serializers.SerializerMethodField()

    class Meta:
        model = SecurityEvent
        fields = [
            "id",
            "user",
            "username",
            "user_email",
            "event_type",
            "severity",
            "ip_address",
            "device_fingerprint",
            "description",
            "metadata",
            "created_at",
        ]

    def get_username(self, obj):
        return obj.user.username if obj.user else "Anonymous / System"

    def get_user_email(self, obj):
        return obj.user.email if obj.user else "-"
