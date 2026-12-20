from django.urls import path
from .views import PestDetectionView

urlpatterns = [
    path(
        "predict/",
        PestDetectionView.as_view(),
        name="pest_predict"
    ),
]