"""URL configuration for Student Stress Level Prediction System API and SPA frontend."""

from django.conf import settings
from django.http import FileResponse, JsonResponse
from django.urls import include, path, re_path


def api_info(_request):
    return JsonResponse(
        {
            "status": "ok",
            "service": "Student Stress Level Prediction System API",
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


def serve_spa(_request, resource_path=""):
    index_file = settings.FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(open(index_file, "rb"), content_type="text/html; charset=utf-8")
    return api_info(_request)


urlpatterns = [
    path("api/", api_info, name="api-root"),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("accounts.urls")),
    path("api/assessments/", include("assessments.urls")),
    path("api/analytics/", include("analytics.urls")),
    path("api/model/", include("analytics.model_urls")),
    re_path(r"^(?!api/).*$", serve_spa, name="spa-catchall"),
]
