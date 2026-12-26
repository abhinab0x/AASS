from django.urls import path
from .clip_views import PestDetectionView

urlpatterns = [
    path(
        "predict/",
        PestDetectionView.as_view(),
        name="pest_predict"
    ),
]