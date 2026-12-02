from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import StoreSetting
from .models import Sale


class ReceiptAPIView(APIView):
    def get(self, request, pk):
        sale = Sale.objects.get(pk=pk)

        items = []

        for item in sale.items.all():
            items.append({
                "product": item.product.name,
                "quantity": item.quantity,
                "price": item.selling_price,
                "subtotal": item.subtotal,
            })

        settings = StoreSetting.objects.first()

        return Response({
            "invoice": sale.invoice_number,
            "employee": sale.employee.username,
            "date": sale.created_at,
            "total": sale.total_amount,
            "profit": sale.total_profit,
            "items": items,
            "store": {
                "name": settings.store_name if settings else "SMART POS",
                "phone": settings.phone if settings else "",
                "email": settings.email if settings else "",
                "address": settings.address if settings else "",
                "tax": settings.tax if settings else 0,
                "currency": settings.currency if settings else "KES",
                "receipt_footer": settings.receipt_footer if settings else "",
            },
        })
