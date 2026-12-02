import uuid
from decimal import Decimal

from django.db import models

from accounts.models import User
from products.models import Product


class Sale(models.Model):
    PAYMENT_METHODS = (
        ("CASH", "Cash"),
        ("MPESA", "M-Pesa"),
    )

    invoice_number = models.CharField(
        max_length=30,
        unique=True,
        editable=False,
    )

    employee = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sales",
    )

    customer = models.ForeignKey(
        "customers.Customer",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sales",
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHODS,
        default="CASH",
    )

    mpesa_code = models.CharField(
        max_length=50,
        blank=True,
        null=True,
        default="",
    )

    amount_paid = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    change_given = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    tax_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    total_profit = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            self.invoice_number = (
                "INV-" + uuid.uuid4().hex[:8].upper()
            )

        super().save(*args, **kwargs)

    def __str__(self):
        return self.invoice_number


class SaleItem(models.Model):
    sale = models.ForeignKey(
        Sale,
        related_name="items",
        on_delete=models.CASCADE,
    )

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
    )

    quantity = models.PositiveIntegerField()

    cost_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    selling_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    subtotal = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    profit = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    def save(self, *args, **kwargs):
        if not self.cost_price:
            self.cost_price = self.product.cost_price
        if not self.selling_price or Decimal(str(self.selling_price)) == 0:
            self.selling_price = self.product.selling_price

        self.subtotal = Decimal(self.quantity) * Decimal(str(self.selling_price))

        self.profit = (
            Decimal(str(self.selling_price)) - Decimal(str(self.cost_price))
        ) * Decimal(self.quantity)

        if self.product.stock_quantity < self.quantity:
            raise ValueError("Not enough stock available.")

        super().save(*args, **kwargs)

        self.product.stock_quantity -= self.quantity
        self.product.save()

    def __str__(self):
        return self.product.name
