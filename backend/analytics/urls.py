from django.urls import path
from analytics.views import AdminAnalyticsView, StudentAnalyticsView

urlpatterns = [
    path("student/", StudentAnalyticsView.as_view(), name="analytics-student"),
    path("admin/", AdminAnalyticsView.as_view(), name="analytics-admin"),
]
