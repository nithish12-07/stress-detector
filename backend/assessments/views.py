"""Assessment submission, schema retrieval, and history API views (SQLite + Django ORM)."""

from __future__ import annotations

import json

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.auth import IsAuthenticatedStudent
from assessments.ml_service import load_model_metadata, validate_and_predict
from assessments.models import Assessment


class AssessmentSchemaView(APIView):
    """Returns the exact feature schema derived from the trained CSV dataset."""

    permission_classes = [AllowAny]

    def get(self, _request):
        try:
            meta = load_model_metadata()
            return Response(
                {
                    "dataset": meta["dataset"],
                    "feature_order": meta["feature_order"],
                    "feature_schema": meta["feature_schema"],
                    "selected_model": meta["selected_model"],
                },
                status=status.HTTP_200_OK,
            )
        except FileNotFoundError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class PredictAssessmentView(APIView):
    permission_classes = [IsAuthenticatedStudent]

    def post(self, request):
        answers = (request.data or {}).get("answers")
        if not isinstance(answers, dict):
            return Response(
                {"error": "Request body must include an 'answers' object keyed by exact feature names."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = validate_and_predict(answers)
        except FileNotFoundError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except ValueError as exc:
            try:
                field_errors = json.loads(str(exc))
            except json.JSONDecodeError:
                field_errors = {"detail": str(exc)}
            return Response(
                {"error": "Invalid assessment inputs.", "fields": field_errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        assessment = Assessment.objects.create(
            student=request.user,
            answers=result["validated_answers"],
            predicted_category=result["predicted_category"],
            probabilities=result["probabilities"],
            model_used=result["model_used"],
            target_column=result["target_column"],
            wellness_suggestions=result["wellness_suggestions"],
            disclaimer=result["disclaimer"],
        )

        return Response(
            {
                "message": "Assessment completed successfully.",
                "assessment": assessment.to_dict(include_answers=True),
            },
            status=status.HTTP_201_CREATED,
        )


class AssessmentHistoryView(APIView):
    permission_classes = [IsAuthenticatedStudent]

    def get(self, request):
        queryset = Assessment.objects.filter(student=request.user).order_by("-assessment_date")[:100]
        items = [a.to_dict(include_answers=True) for a in queryset]
        return Response({"assessments": items, "count": len(items)}, status=status.HTTP_200_OK)


class AssessmentDetailView(APIView):
    permission_classes = [IsAuthenticatedStudent]

    def get(self, request, assessment_id: str):
        try:
            pk = int(assessment_id)
        except (ValueError, TypeError):
            return Response({"error": "Invalid assessment ID."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(pk=pk)
        except Assessment.DoesNotExist:
            return Response({"error": "Assessment not found."}, status=status.HTTP_404_NOT_FOUND)

        if assessment.student_id != request.user.id and not request.user.is_admin:
            return Response({"error": "Forbidden."}, status=status.HTTP_403_FORBIDDEN)

        return Response(
            {"assessment": assessment.to_dict(include_answers=True)},
            status=status.HTTP_200_OK,
        )
