from django.urls import path
from .views import AssistantHealthView


app_name = "assistant"


urlpatterns = [
    path(
        "health/",
        AssistantHealthView.as_view(),
        name="health"
    ),
]