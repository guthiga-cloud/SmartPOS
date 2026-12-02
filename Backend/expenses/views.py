from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from audit.models import AuditLog
from .models import Expense
from .serializers import ExpenseSerializer


class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title", "category", "description"]
    ordering_fields = ["created_at", "amount"]

    def perform_create(self, serializer):
        expense = serializer.save(recorded_by=self.request.user)
        AuditLog.objects.create(
            user=self.request.user,
            action="EXPENSE",
            description=f"{self.request.user.username} recorded expense: {expense.title} ({expense.amount})."
        )
