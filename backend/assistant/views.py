from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from django.db.models import F
from django.utils import timezone

from .models import AssistantConversation
from .serializers import AssistantChatSerializer
from .ai_client import (
    AIServiceClient,
    AIServiceUnavailable
)


class AssistantHealthView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        client = AIServiceClient()

        try:

            health = client.get_health()

        except AIServiceUnavailable:

            return Response(
                {
                    "status": "unavailable",
                    "service": "AgroSense Assistant Gateway",
                    "ai_connected": False,
                    "detail": "AI service is unavailable. Please try again later."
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


class AssistantChatView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        # Validate the user's question
        serializer = AssistantChatSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        question = serializer.validated_data["question"]

        # Retrieve the authenticated user's conversation
        conversation, _ = (
            AssistantConversation.objects.get_or_create(
                user=request.user
            )
        )

        conversation_state = {
            "name": conversation.name,
            "history": conversation.history
        }

        # Forward question and context to FastAPI
        try:

            reply = AIServiceClient().chat(
                question=question,
                conversation=conversation_state
            )

        except AIServiceUnavailable:

            return Response(
                {
                    "detail": "AI service is unavailable. Please try again later."
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        updated_state = reply["conversation"]

        # Save memory without overwriting a newer conversation
        updated = AssistantConversation.objects.filter(
            pk=conversation.pk,
            revision=conversation.revision
        ).update(
            name=updated_state["name"],
            history=updated_state["history"],
            revision=F("revision") + 1,
            updated_at=timezone.now()
        )

        if not updated:

            return Response(
                {
                    "detail": "Conversation has changed. Please try again."
                },
                status=status.HTTP_409_CONFLICT
            )

        return Response({
            "question": question,
            "answer": reply["answer"],
            "mode": reply["mode"],
            "conversation": updated_state
        })