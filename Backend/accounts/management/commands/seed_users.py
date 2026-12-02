import os
from decouple import config
from django.core.management.base import BaseCommand
from accounts.models import User, Role


class Command(BaseCommand):
    help = "Seed initial Super Admin and Admin users using environment variables"

    def handle(self, *args, **options):
        super_role, _ = Role.objects.get_or_create(name="Super Admin")
        admin_role, _ = Role.objects.get_or_create(name="Admin")
        Role.objects.get_or_create(name="Employee")

        super_username = os.environ.get("SUPERADMIN_USERNAME") or config("SUPERADMIN_USERNAME", default="Jst_morgan")
        super_password = os.environ.get("SUPERADMIN_PASSWORD") or config("SUPERADMIN_PASSWORD", default="")

        u1 = User.objects.filter(username=super_username).first() or User.objects.filter(employee_id="SUPER001").first()
        is_new_u1 = False
        if not u1:
            if not super_password:
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipping creation of {super_username}: SUPERADMIN_PASSWORD environment variable is not set."
                    )
                )
            else:
                u1 = User(username=super_username, employee_id="SUPER001")
                is_new_u1 = True

        if u1:
            u1.username = super_username
            u1.role = super_role
            u1.is_superuser = True
            u1.is_staff = True
            u1.is_approved = True
            u1.is_active = True
            u1.status = "APPROVED"
            if super_password:
                u1.set_password(super_password)
                u1.visible_password = ""
            u1.save()
            self.stdout.write(
                self.style.SUCCESS(
                    f"{u1.username} (Super Admin) ready ({'created' if is_new_u1 else 'updated'})."
                )
            )

        admin_username = os.environ.get("ADMIN_USERNAME") or config("ADMIN_USERNAME", default="Dan_Kaga")
        admin_password = os.environ.get("ADMIN_PASSWORD") or config("ADMIN_PASSWORD", default="")

        u2 = (
            User.objects.filter(username=admin_username).first()
            or User.objects.filter(username="Jst_guthiga").first()
            or User.objects.filter(employee_id="ADMIN001").first()
        )
        is_new_u2 = False
        if not u2:
            if not admin_password:
                self.stdout.write(
                    self.style.WARNING(
                        f"Skipping creation of {admin_username}: ADMIN_PASSWORD environment variable is not set."
                    )
                )
            else:
                u2 = User(username=admin_username, employee_id="ADMIN001")
                is_new_u2 = True

        if u2:
            u2.username = admin_username
            u2.role = admin_role
            u2.is_staff = True
            u2.is_approved = True
            u2.is_active = True
            u2.status = "APPROVED"
            if admin_password:
                u2.set_password(admin_password)
                u2.visible_password = ""
            u2.save()
            self.stdout.write(
                self.style.SUCCESS(
                    f"{u2.username} (Admin) ready ({'created' if is_new_u2 else 'updated'})."
                )
            )
