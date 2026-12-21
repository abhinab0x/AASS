import httpx

from django.conf import settings

from .serializers import AIChatResponseSerializer


class AIServiceUnavailable(Exception):
    """Raised when the AI service is unavailable."""


class AIServiceClient:

    def __init__(self):

        self.base_url = settings.AI_SERVICE_URL

    def get_health(self) -> dict:

        url = f"{self.base_url}/health"

        try:

            response = httpx.get(
                url,
                timeout=5.0,
                follow_redirects=False
            )

            response.raise_for_status()

            data = response.json()

        except (httpx.HTTPError, ValueError) as error:

            raise AIServiceUnavailable(
                "AI service is unavailable."
            ) from error

        # Validate the health response
        if (
            not isinstance(data, dict)
            or data.get("status") != "ok"
            or data.get("mode") not in ("mock", "real")
            or not isinstance(
                data.get("models_loaded"),
                bool
            )
        ):

            raise AIServiceUnavailable(
                "AI service returned an invalid health response."
            )

        return data

    def chat(
        self,
        question: str,
        conversation: dict
    ) -> dict:

        url = f"{self.base_url}/chat"

        payload = {
            "question": question,
            "conversation": conversation
        }

        try:

            response = httpx.post(
                url,
                json=payload,
                timeout=httpx.Timeout(
                    120.0,
                    connect=5.0
                ),
                follow_redirects=False
            )

            response.raise_for_status()

            data = response.json()

        except (httpx.HTTPError, ValueError) as error:

            raise AIServiceUnavailable(
                "AI chat service is unavailable."
            ) from error

        # Validate the AI response
        serializer = AIChatResponseSerializer(
            data=data
        )

        if not serializer.is_valid():

            raise AIServiceUnavailable(
                "AI service returned an invalid chat response."
            )

        return serializer.validated_data