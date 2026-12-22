from django.urls import path
from analytics.views import ModelInfoView

urlpatterns = [
    path("info/", ModelInfoView.as_view(), name="model-info"),
]
