"""URL configuration for Student Stress Level Prediction System API."""

from django.http import JsonResponse
from django.urls import include, path


def api_root(_request):
    return JsonResponse(
        {
            "status": "ok",
            "service": "Student Stress Level Prediction System API",
            "frontend_url": "http://127.0.0.1:5173",
            "endpoints": {
                "health": "/api/health/",
                "model_info": "/api/model/info/",
                "assessment_schema": "/api/assessments/schema/",
                "auth_register": "/api/auth/register/",
                "auth_login": "/api/auth/login/",
                "auth_refresh": "/api/auth/refresh/",
                "auth_logout": "/api/auth/logout/",
                "auth_profile": "/api/auth/profile/",
                "assessment_predict": "/api/assessments/predict/",
                "assessment_history": "/api/assessments/history/",
                "analytics_student": "/api/analytics/student/",
                "analytics_admin": "/api/analytics/admin/",
            },
        }
    )


def health_check(_request):
    return JsonResponse({"status": "ok", "service": "Student Stress Level Prediction API"})


urlpatterns = [
    path("", api_root, name="api-root"),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/assessments/", include("assessments.urls")),
    path("api/analytics/", include("analytics.urls")),
    path("api/model/", include("analytics.model_urls")),
]
