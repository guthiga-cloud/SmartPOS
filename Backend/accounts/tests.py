from django.urls import reverse
from rest_framework.test import APITestCase

from .models import User


class LoginApprovalTests(APITestCase):
    password = "safe-test-password"

    def create_user(self, **kwargs):
        defaults = {
            "username": "employee",
            "employee_id": "EMP-001",
            "status": "PENDING",
            "is_active": True,
        }
        defaults.update(kwargs)
        return User.objects.create_user(password=self.password, **defaults)

    def test_pending_employee_cannot_obtain_jwt(self):
        self.create_user()

        response = self.client.post(
            reverse("token_obtain_pair"),
            {"username": "employee", "password": self.password},
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["detail"], "Your account has not been approved.")

    def test_disabled_employee_cannot_obtain_jwt(self):
        self.create_user(status="DISABLED", is_active=False)

        response = self.client.post(
            reverse("token_obtain_pair"),
            {"username": "employee", "password": self.password},
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data["detail"], "This account has been disabled.")

    def test_approved_active_employee_obtains_jwt(self):
        self.create_user(status="APPROVED")

        response = self.client.post(
            reverse("token_obtain_pair"),
            {"username": "employee", "password": self.password},
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
