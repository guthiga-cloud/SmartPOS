from django.db import models
from accounts.models import User


class Expense(models.Model):

    CATEGORY_CHOICES = [
        ("RENT", "Rent"),
        ("SALARY", "Salary"),
        ("TRANSPORT", "Transport"),
        ("INTERNET", "Internet"),
        ("ELECTRICITY", "Electricity"),
        ("WATER", "Water"),
        ("OTHER", "Other"),
    ]

    title = models.CharField(max_length=200)

    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )

    description = models.TextField(blank=True)

    recorded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
