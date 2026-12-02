import os
import getpass
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from decouple import config
from accounts.models import User, Role

super_role, _ = Role.objects.get_or_create(name="Super Admin")
admin_role, _ = Role.objects.get_or_create(name="Admin")
Role.objects.get_or_create(name="Employee")

super_username = os.environ.get("SUPERADMIN_USERNAME") or config("SUPERADMIN_USERNAME", default="Jst_morgan")
super_password = os.environ.get("SUPERADMIN_PASSWORD") or config("SUPERADMIN_PASSWORD", default="")
if not super_password:
    super_password = getpass.getpass(f"Enter new password for {super_username} (leave blank to skip): ").strip()

u1 = User.objects.filter(username=super_username).first() or User.objects.filter(employee_id="SUPER001").first()
if u1 and super_password:
    u1.username = super_username
    u1.role = super_role
    u1.is_superuser = True
    u1.is_staff = True
    u1.is_approved = True
    u1.is_active = True
    u1.status = "APPROVED"
    u1.set_password(super_password)
    u1.visible_password = ""
    u1.failed_login_attempts = 0
    u1.locked_until = None
    u1.save()
    print(f"{u1.username} password updated successfully.")

admin_username = os.environ.get("ADMIN_USERNAME") or config("ADMIN_USERNAME", default="Dan_Kaga")
admin_password = os.environ.get("ADMIN_PASSWORD") or config("ADMIN_PASSWORD", default="")
if not admin_password:
    admin_password = getpass.getpass(f"Enter new password for {admin_username} (leave blank to skip): ").strip()

u2 = (
    User.objects.filter(username=admin_username).first()
    or User.objects.filter(username="Jst_guthiga").first()
    or User.objects.filter(employee_id="ADMIN001").first()
)
if u2 and admin_password:
    u2.username = admin_username
    u2.role = admin_role
    u2.is_staff = True
    u2.is_approved = True
    u2.is_active = True
    u2.status = "APPROVED"
    u2.set_password(admin_password)
    u2.visible_password = ""
    u2.failed_login_attempts = 0
    u2.locked_until = None
    u2.save()
    print(f"{u2.username} password updated successfully.")
