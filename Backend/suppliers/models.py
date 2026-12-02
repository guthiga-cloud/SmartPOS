from django.db import models

from accounts.models import User
from products.models import Product


class Supplier(models.Model):

    name = models.CharField(max_length=150)

    phone = models.CharField(
        max_length=20,
        blank=True,
    )

    email = models.EmailField(
        blank=True,
    )

    address = models.TextField(
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    def __str__(self):
        return self.name


class Purchase(models.Model):

    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.CASCADE,
        related_name="purchases",
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
    )

    quantity = models.PositiveIntegerField()

    buying_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    purchased_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
    )

    purchased_at = models.DateTimeField(
        auto_now_add=True,
    )

    def save(self, *args, **kwargs):

        is_new = self.pk is None

        super().save(*args, **kwargs)

        if is_new:
            self.product.stock_quantity += self.quantity
            self.product.cost_price = self.buying_price
            self.product.save()

    def __str__(self):
        return f"{self.supplier.name} - {self.product.name}"
