import httpx

from django.conf import settings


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

        # Validate the AI service response
        if (
            not isinstance(data, dict)
            or data.get("status") != "ok"
            or data.get("mode") not in ("mock", "real")
            or not isinstance(data.get("models_loaded"), bool)
        ):

            raise AIServiceUnavailable(
                "AI service returned an invalid health response."
            )

        return data