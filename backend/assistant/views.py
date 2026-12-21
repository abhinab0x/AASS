from django.db.models import F
from django.utils import timezone

from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser

from .models import AssistantConversation

from .serializers import (
    AssistantChatSerializer,
    AssistantVoiceSerializer
)

from .ai_client import (
    AIServiceClient,
    AIServiceUnavailable,
    AIServiceInputError
)


def get_conversation(user):

    conversation, _ = (
        AssistantConversation.objects.get_or_create(
            user=user
        )
    )

    return conversation


def get_conversation_state(conversation):

    return {
        "name": conversation.name,
        "history": conversation.history
    }


def save_conversation_state(
    conversation,
    updated_state
):

    return AssistantConversation.objects.filter(
        pk=conversation.pk,
        revision=conversation.revision
    ).update(
        name=updated_state["name"],
        history=updated_state["history"],
        revision=F("revision") + 1,
        updated_at=timezone.now()
    )


# Health endpoint
class AssistantHealthView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        try:

            health = AIServiceClient().get_health()

        except AIServiceUnavailable:

            return Response(
                {
                    "status": "unavailable",
                    "service": "AgroSense Assistant Gateway",
                    "ai_connected": False,
                    "detail": (
                        "AI service is unavailable. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response({
            "status": "ok",
            "service": "AgroSense Assistant Gateway",
            "ai_connected": True,
            "ai_mode": health["mode"],
            "models_loaded": health["models_loaded"]
        })


# Text chat endpoint
class AssistantChatView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = AssistantChatSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        question = serializer.validated_data["question"]

        conversation = get_conversation(request.user)

        conversation_state = get_conversation_state(
            conversation
        )

        try:

            reply = AIServiceClient().chat(
                question=question,
                conversation=conversation_state
            )

        except AIServiceUnavailable:

            return Response(
                {
                    "detail": (
                        "AI service is unavailable. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        updated = save_conversation_state(
            conversation,
            reply["conversation"]
        )

        if not updated:

            return Response(
                {
                    "detail": (
                        "Conversation has changed. "
                        "Please try again."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        return Response({
            "question": question,
            "answer": reply["answer"],
            "mode": reply["mode"],
            "conversation": reply["conversation"]
        })


# Voice assistant endpoint
class AssistantVoiceView(APIView):

    permission_classes = [IsAuthenticated]

    parser_classes = [MultiPartParser]

    def post(self, request):

        # Validate uploaded audio
        serializer = AssistantVoiceSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        audio_file = serializer.validated_data["audio"]

        # Retrieve the authenticated user's conversation
        conversation = get_conversation(request.user)

        conversation_state = get_conversation_state(
            conversation
        )

        # Send audio to FastAPI
        try:

            reply = AIServiceClient().voice(
                audio_file=audio_file,
                conversation=conversation_state
            )

        except AIServiceInputError:

            return Response(
                {
                    "detail": (
                        "Audio could not be processed. "
                        "Please record your question again."
                    )
                },
                status=status.HTTP_422_UNPROCESSABLE_ENTITY
            )

        except AIServiceUnavailable:

            return Response(
                {
                    "detail": (
                        "AI service is unavailable. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Save updated conversation
        updated = save_conversation_state(
            conversation,
            reply["conversation"]
        )

        if not updated:

            return Response(
                {
                    "detail": (
                        "Conversation has changed. "
                        "Please try again."
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        # Return answer, transcription and audio
        return Response(reply)

# Retrieve the current conversation
class AssistantConversationView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        conversation = AssistantConversation.objects.filter(
            user=request.user
        ).first()

        if conversation is None:

            return Response({
                "name": None,
                "history": []
            })

        return Response(
            get_conversation_state(conversation)
        )


# Reset the current conversation
class AssistantConversationResetView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        conversation = get_conversation(request.user)

        AssistantConversation.objects.filter(
            pk=conversation.pk
        ).update(
            name=None,
            history=[],
            revision=F("revision") + 1,
            updated_at=timezone.now()
        )

        return Response({
            "name": None,
            "history": []
        })