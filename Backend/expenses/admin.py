from django.contrib import admin
from .models import Expense


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):

    list_display = (
        "title",
        "category",
        "amount",
        "recorded_by",
        "created_at",
    )

    list_filter = (
        "category",
    )

    search_fields = (
        "title",
    )
