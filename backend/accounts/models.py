"""Django ORM models for student accounts and JWT token revocation."""

from django.db import models


class Student(models.Model):
    ROLE_CHOICES = [
        ("student", "Student"),
        ("admin", "Administrator"),
    ]

    full_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True, db_index=True)
    password_hash = models.CharField(max_length=255)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="student")
    department = models.CharField(max_length=120, blank=True, default="")
    year_of_study = models.CharField(max_length=50, blank=True, default="")
    institution = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "students"
        ordering = ["-created_at"]

    @property
    def is_authenticated(self) -> bool:
        return True

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"

    def to_dict(self) -> dict:
        return {
            "id": str(self.id),
            "email": self.email,
            "full_name": self.full_name,
            "role": self.role,
            "department": self.department,
            "year_of_study": self.year_of_study,
            "institution": self.institution,
            "created_at": self.created_at.isoformat() if self.created_at else "",
        }

    def __str__(self) -> str:
        return f"{self.full_name} ({self.email})"


class RevokedToken(models.Model):
    jti = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    revoked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "revoked_tokens"

    def __str__(self) -> str:
        return self.jti
