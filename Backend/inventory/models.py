from django.db import models

from accounts.models import User
from products.models import Product
from suppliers.models import Supplier


class StockIn(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="stock_entries",
    )

    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    received_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
    )

    quantity = models.PositiveIntegerField()

    cost_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    received_at = models.DateTimeField(
        auto_now_add=True,
    )

    notes = models.TextField(
        blank=True,
    )

    def save(self, *args, **kwargs):
        is_new = self.pk is None

        if not is_new:
            try:
                orig = StockIn.objects.get(pk=self.pk)
                diff = self.quantity - orig.quantity
            except StockIn.DoesNotExist:
                diff = self.quantity

            super().save(*args, **kwargs)
            self.product.stock_quantity = max(0, self.product.stock_quantity + diff)
            self.product.cost_price = self.cost_price
            self.product.save()
        else:
            super().save(*args, **kwargs)
            self.product.stock_quantity += self.quantity
            self.product.cost_price = self.cost_price
            self.product.save()

    def delete(self, *args, **kwargs):
        self.product.stock_quantity = max(0, self.product.stock_quantity - self.quantity)
        self.product.save()
        super().delete(*args, **kwargs)

    def __str__(self):
        return f"{self.product.name} ({self.quantity})"
