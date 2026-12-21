from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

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