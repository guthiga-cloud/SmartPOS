from django.contrib import admin

from .models import StoreSetting


@admin.register(StoreSetting)
class StoreSettingAdmin(admin.ModelAdmin):
    list_display = ("store_name", "phone", "email", "currency", "tax")

    def has_add_permission(self, request):
        return not StoreSetting.objects.exists()
