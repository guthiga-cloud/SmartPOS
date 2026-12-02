from django.db import models


class StoreSetting(models.Model):
    store_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=30)
    email = models.EmailField()
    address = models.TextField()
    tax = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
    )
    currency = models.CharField(max_length=10, default="KES")
    receipt_footer = models.TextField()
    primary_color = models.CharField(max_length=20, default="#0284c7")
    sidebar_color = models.CharField(max_length=20, default="#0f172a")
    font_family = models.CharField(max_length=100, default="Inter")
    is_maintenance_mode = models.BooleanField(default=False)
    maintenance_message = models.TextField(
        default="The POS system is currently undergoing scheduled maintenance. Please check back shortly."
    )

    def __str__(self):
        return self.store_name
