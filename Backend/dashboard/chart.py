from django.db.models import Sum
from rest_framework.response import Response
from rest_framework.views import APIView

from sales.models import Sale


class SalesChartAPIView(APIView):
    def get(self, request):
        sales = (
            Sale.objects.values("created_at__date")
            .annotate(total=Sum("total_amount"))
            .order_by("created_at__date")
        )

        return Response(sales)
