import json
import httpx

from pathlib import Path

from django.conf import settings

from .serializers import (
    AIChatResponseSerializer,
    AIVoiceResponseSerializer
)


class AIServiceUnavailable(Exception):
    """Raised when the AI service is unavailable."""


class AIServiceInputError(Exception):
    """Raised when the AI service rejects an input."""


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

        serializer = AIChatResponseSerializer(
            data=data
        )

        if not serializer.is_valid():

            raise AIServiceUnavailable(
                "AI service returned an invalid chat response."
            )

        return serializer.validated_data

    def voice(
        self,
        audio_file,
        conversation: dict
    ) -> dict:

        url = f"{self.base_url}/voice"

        extension = Path(
            audio_file.name
        ).suffix.lower()

        audio_file.seek(0)

        # Prepare multipart audio upload
        files = {
            "audio": (
                f"recording{extension}",
                audio_file,
                getattr(
                    audio_file,
                    "content_type",
                    None
                ) or "application/octet-stream"
            )
        }

        form_data = {
            "conversation": json.dumps(
                conversation,
                ensure_ascii=False
            )
        }

        try:

            response = httpx.post(
                url,
                files=files,
                data=form_data,
                timeout=httpx.Timeout(
                    120.0,
                    connect=5.0
                ),
                follow_redirects=False
            )

            if response.status_code in (
                400, 413, 415, 422
            ):

                raise AIServiceInputError(
                    "Audio could not be processed."
                )

            response.raise_for_status()

            data = response.json()

        except (httpx.HTTPError, ValueError) as error:

            raise AIServiceUnavailable(
                "AI voice service is unavailable."
            ) from error

        serializer = AIVoiceResponseSerializer(
            data=data
        )

        if not serializer.is_valid():

            raise AIServiceUnavailable(
                "AI service returned an invalid voice response."
            )

        return serializer.validated_data