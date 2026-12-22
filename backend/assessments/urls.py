from django.urls import path
from assessments.views import (
    AssessmentDetailView,
    AssessmentHistoryView,
    AssessmentSchemaView,
    PredictAssessmentView,
)

urlpatterns = [
    path("schema/", AssessmentSchemaView.as_view(), name="assessment-schema"),
    path("predict/", PredictAssessmentView.as_view(), name="assessment-predict"),
    path("history/", AssessmentHistoryView.as_view(), name="assessment-history"),
    path("<str:assessment_id>/", AssessmentDetailView.as_view(), name="assessment-detail"),
]
