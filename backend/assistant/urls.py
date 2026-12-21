from django.urls import path

from .views import (
    AssistantHealthView,
    AssistantChatView,
    AssistantVoiceView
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

    path(
        "voice/",
        AssistantVoiceView.as_view(),
        name="voice"
    ),
]