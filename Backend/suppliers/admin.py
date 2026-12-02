from django.contrib import admin
from .models import Purchase, Supplier


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "phone",
        "email",
    )

    search_fields = (
        "name",
        "phone",
    )


@admin.register(Purchase)
class PurchaseAdmin(admin.ModelAdmin):

    list_display = (
        "supplier",
        "product",
        "quantity",
        "buying_price",
        "purchased_at",
    )

    list_filter = (
        "supplier",
    )
