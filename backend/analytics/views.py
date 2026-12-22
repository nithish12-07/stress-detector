"""Student, Admin, and ML model information analytics views (SQLite + Django ORM)."""

from __future__ import annotations

from collections import Counter, defaultdict

from django.db.models import Count
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.auth import IsAdminRole, IsAuthenticatedStudent
from accounts.models import Student
from analytics.models import ModelInformation
from assessments.ml_service import load_model_metadata
from assessments.models import Assessment


class StudentAnalyticsView(APIView):
    permission_classes = [IsAuthenticatedStudent]

    def get(self, request):
        assessments = list(
            Assessment.objects.filter(student=request.user).order_by("-assessment_date")
        )
        total = len(assessments)
        counts = Counter(str(a.predicted_category) for a in assessments)
        distribution = [
            {"category": cat, "count": cnt}
            for cat, cnt in sorted(counts.items(), key=lambda item: item[0])
        ]

        latest = None
        if assessments:
            a = assessments[0]
            latest = {
                "id": str(a.id),
                "predicted_category": str(a.predicted_category),
                "probabilities": a.probabilities or {},
                "model_used": a.model_used,
                "assessment_date": a.assessment_date.isoformat() if a.assessment_date else "",
            }

        recent_history = [
            {
                "id": str(a.id),
                "predicted_category": str(a.predicted_category),
                "assessment_date": a.assessment_date.isoformat() if a.assessment_date else "",
                "model_used": a.model_used,
            }
            for a in assessments[:10]
        ]

        return Response(
            {
                "total_assessments": total,
                "latest_assessment": latest,
                "category_distribution": distribution,
                "recent_history": recent_history,
            },
            status=status.HTTP_200_OK,
        )


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, _request):
        total_students = Student.objects.filter(role="student").count()
        total_assessments = Assessment.objects.count()

        all_assessments = Assessment.objects.only("predicted_category", "assessment_date").order_by(
            "-assessment_date"
        )

        category_counts: Counter = Counter()
        activity_by_day: dict[str, int] = defaultdict(int)
        for a in all_assessments:
            category_counts[str(a.predicted_category)] += 1
            if a.assessment_date:
                activity_by_day[a.assessment_date.strftime("%Y-%m-%d")] += 1

        distribution = [
            {"category": cat, "count": cnt}
            for cat, cnt in sorted(category_counts.items(), key=lambda item: item[0])
        ]
        activity_series = [
            {"date": day, "count": cnt}
            for day, cnt in sorted(activity_by_day.items())[-30:]
        ]

        student_qs = (
            Student.objects.filter(role="student")
            .annotate(assessment_count=Count("assessments"))
            .order_by("-created_at")[:100]
        )
        student_records = [
            {
                "id": str(s.id),
                "full_name": s.full_name,
                "email": s.email,
                "department": s.department,
                "year_of_study": s.year_of_study,
                "created_at": s.created_at.isoformat() if s.created_at else "",
                "assessment_count": s.assessment_count,
            }
            for s in student_qs
        ]

        model_info = None
        try:
            model_info = load_model_metadata()
        except FileNotFoundError:
            pass

        return Response(
            {
                "total_students": total_students,
                "total_assessments": total_assessments,
                "category_distribution": distribution,
                "assessment_activity": activity_series,
                "student_records": student_records,
                "model_info": model_info,
            },
            status=status.HTTP_200_OK,
        )


class ModelInfoView(APIView):
    permission_classes = [AllowAny]

    def get(self, _request):
        try:
            meta = load_model_metadata()
        except FileNotFoundError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        ModelInformation.objects.update_or_create(
            key="active_model",
            defaults={
                "selected_model": meta["selected_model"],
                "dataset_filename": meta["dataset"]["filename"],
                "accuracy": meta["selected_model_metrics"].get("accuracy"),
                "metadata": meta,
            },
        )

        return Response(
            {
                "model_info": meta,
                "database_status": {"connected": True, "engine": "SQLite (Django ORM)"},
            },
            status=status.HTTP_200_OK,
        )
