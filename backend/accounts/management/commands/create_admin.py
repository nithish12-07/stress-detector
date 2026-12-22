"""Create or promote an admin account in SQLite using environment variables."""

import os

from django.core.management.base import BaseCommand, CommandError

from accounts.auth import hash_password
from accounts.models import Student


class Command(BaseCommand):
    help = "Create an administrator account using ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME env vars."

    def handle(self, *args, **options):
        email = os.getenv("ADMIN_EMAIL", "").strip().lower()
        password = os.getenv("ADMIN_PASSWORD", "")
        name = os.getenv("ADMIN_NAME", "System Administrator").strip()

        if not email or not password:
            raise CommandError("Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables first.")
        if len(password) < 8:
            raise CommandError("ADMIN_PASSWORD must be at least 8 characters long.")

        student, created = Student.objects.update_or_create(
            email=email,
            defaults={
                "full_name": name,
                "password_hash": hash_password(password),
                "role": "admin",
                "department": "Administration",
            },
        )
        action = "Created" if created else "Updated existing"
        self.stdout.write(self.style.SUCCESS(f"{action} admin account: {student.email}"))
