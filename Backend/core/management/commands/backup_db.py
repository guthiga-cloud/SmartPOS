from datetime import datetime
from pathlib import Path

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Backup Database"

    def handle(self, *args, **kwargs):
        folder = Path(settings.BASE_DIR) / "backups"
        folder.mkdir(parents=True, exist_ok=True)

        filename = datetime.now().strftime("%Y%m%d_%H%M%S.json")
        filepath = folder / filename

        with filepath.open("w", encoding="utf-8") as backup_file:
            call_command("dumpdata", stdout=backup_file)

        self.stdout.write(
            self.style.SUCCESS(f"Backup created: {filepath}")
        )
