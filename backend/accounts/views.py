"""Authentication and user profile views backed by SQLite + Django ORM."""

from __future__ import annotations

import re

from django.db import IntegrityError
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.auth import (
    IsAuthenticatedStudent,
    create_tokens,
    decode_token,
    hash_password,
    revoke_token,
    verify_password,
)
from accounts.models import Student

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        full_name = str(data.get("full_name", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        department = str(data.get("department", "")).strip()
        year_of_study = str(data.get("year_of_study", "")).strip()
        institution = str(data.get("institution", "")).strip()

        errors = {}
        if len(full_name) < 2:
            errors["full_name"] = "Full name must be at least 2 characters."
        if not EMAIL_REGEX.match(email):
            errors["email"] = "Enter a valid email address."
        if len(password) < 8:
            errors["password"] = "Password must be at least 8 characters long."
        if errors:
            return Response(
                {"error": "Validation failed", "fields": errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Student.objects.filter(email=email).exists():
            return Response(
                {"error": "An account with this email already exists."},
                status=status.HTTP_409_CONFLICT,
            )

        try:
            student = Student.objects.create(
                full_name=full_name,
                email=email,
                password_hash=hash_password(password),
                role="student",
                department=department,
                year_of_study=year_of_study,
                institution=institution,
            )
        except IntegrityError:
            return Response(
                {"error": "An account with this email already exists."},
                status=status.HTTP_409_CONFLICT,
            )

        tokens = create_tokens(student.id, student.email, student.role)
        return Response(
            {
                "message": "Registration successful.",
                "user": student.to_dict(),
                "tokens": tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data or {}
        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))

        if not email or not password:
            return Response(
                {"error": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            student = Student.objects.get(email=email)
        except Student.DoesNotExist:
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not verify_password(password, student.password_hash):
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        tokens = create_tokens(student.id, student.email, student.role)
        return Response(
            {
                "message": "Login successful.",
                "user": student.to_dict(),
                "tokens": tokens,
            },
            status=status.HTTP_200_OK,
        )


class RefreshTokenView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = str((request.data or {}).get("refresh", "")).strip()
        if not refresh_token:
            return Response(
                {"error": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = decode_token(refresh_token, expected_type="refresh")
        user_id = payload.get("sub")

        try:
            student = Student.objects.get(pk=int(user_id))
        except (ValueError, TypeError, Student.DoesNotExist):
            return Response({"error": "Invalid refresh token."}, status=status.HTTP_401_UNAUTHORIZED)

        revoke_token(payload)
        tokens = create_tokens(student.id, student.email, student.role)
        return Response({"tokens": tokens, "user": student.to_dict()}, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = str((request.data or {}).get("refresh", "")).strip()
        access_payload = getattr(request, "auth", None)

        if isinstance(access_payload, dict):
            revoke_token(access_payload)
        if refresh_token:
            try:
                refresh_payload = decode_token(refresh_token, expected_type="refresh")
                revoke_token(refresh_payload)
            except Exception:
                pass

        return Response({"message": "Logged out successfully."}, status=status.HTTP_200_OK)


class ProfileView(APIView):
    permission_classes = [IsAuthenticatedStudent]

    def get(self, request):
        return Response({"user": request.user.to_dict()}, status=status.HTTP_200_OK)

    def patch(self, request):
        data = request.data or {}
        student: Student = request.user
        changed = False

        if "full_name" in data:
            name = str(data["full_name"]).strip()
            if len(name) < 2:
                return Response(
                    {"error": "Full name must be at least 2 characters."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            student.full_name = name
            changed = True

        for field in ("department", "year_of_study", "institution"):
            if field in data:
                setattr(student, field, str(data[field]).strip())
                changed = True

        if not changed:
            return Response(
                {"error": "No valid profile fields provided."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        student.save()
        return Response(
            {"message": "Profile updated.", "user": student.to_dict()},
            status=status.HTTP_200_OK,
        )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticatedStudent]

    def post(self, request):
        data = request.data or {}
        current_password = str(data.get("current_password", ""))
        new_password = str(data.get("new_password", ""))

        if not current_password or not new_password:
            return Response(
                {"error": "Current password and new password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(new_password) < 8:
            return Response(
                {"error": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        student: Student = request.user
        if not verify_password(current_password, student.password_hash):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        student.password_hash = hash_password(new_password)
        student.save(update_fields=["password_hash", "updated_at"])
        return Response({"message": "Password changed successfully."}, status=status.HTTP_200_OK)
