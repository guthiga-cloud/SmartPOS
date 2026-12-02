from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import viewsets

from accounts.permissions import IsEmployee
from .models import Attendance
from .serializers import AttendanceSerializer
from sales.models import Sale


class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer


class CheckInView(APIView):

    permission_classes = [IsAuthenticated, IsEmployee]

    def post(self, request):

        attendance = Attendance.objects.create(
            employee=request.user,
            check_in=timezone.now(),
            is_active=True,
        )

        return Response({
            "message": "Check-in successful",
            "attendance_id": attendance.id,
        })


class CheckOutView(APIView):

    permission_classes = [IsAuthenticated, IsEmployee]

    def post(self, request):

        attendance = Attendance.objects.filter(
            employee=request.user,
            is_active=True,
        ).last()

        if not attendance:
            return Response(
                {"error": "No active check-in found."},
                status=400,
            )

        attendance.check_out = timezone.now()
        attendance.is_active = False
        attendance.save()

        return Response({
            "message": "Check-out successful",
            "hours_worked": attendance.hours_worked,
        })


class EmployeePerformanceView(APIView):

    def get(self, request):

        User = get_user_model()

        employees = User.objects.filter(role__name="EMPLOYEE")

        data = []

        for employee in employees:

            sales = Sale.objects.filter(employee=employee)

            total_sales = sales.aggregate(
                total=Sum("total_amount")
            )["total"] or 0

            total_profit = sales.aggregate(
                total=Sum("total_profit")
            )["total"] or 0

            attendance = employee.attendance_records.last()

            data.append({
                "employee": employee.username,
                "sales": total_sales,
                "profit": total_profit,
                "last_check_in": attendance.check_in if attendance else None,
                "last_check_out": attendance.check_out if attendance else None,
            })

        return Response(data)
