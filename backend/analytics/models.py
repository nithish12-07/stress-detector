"""Django ORM model for storing active ML model metadata."""

from django.db import models


class ModelInformation(models.Model):
    key = models.CharField(max_length=64, unique=True, default="active_model")
    selected_model = models.CharField(max_length=120)
    dataset_filename = models.CharField(max_length=255)
    accuracy = models.FloatField(null=True, blank=True)
    metadata = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "model_information"

    def __str__(self) -> str:
        return f"{self.key}: {self.selected_model}"
