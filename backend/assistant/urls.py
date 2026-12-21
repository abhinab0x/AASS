from django.urls import path

from .views import (
    AssistantHealthView,
    AssistantChatView
)


app_name = "assistant"


urlpatterns = [
    path(
        "health/",
        AssistantHealthView.as_view(),
        name="health"
    ),

    path(
        "chat/",
        AssistantChatView.as_view(),
        name="chat"
    ),
]