import httpx

from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.test import SimpleTestCase, override_settings

from rest_framework import status
from rest_framework.test import APITestCase

from rest_framework_simplejwt.tokens import RefreshToken

from .ai_client import (
    AIServiceClient,
    AIServiceUnavailable
)


User = get_user_model()


class AssistantHealthTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.user = User.objects.create_user(
            username="assistant_test_farmer",
            email="assistant@example.com",
            phone="+9779841234567",
            password="LocalTestOnly@123"
        )

    def setUp(self):

        self.url = reverse("assistant:health")

    def authenticate(self):

        refresh = RefreshToken.for_user(self.user)

        self.client.credentials(
            HTTP_AUTHORIZATION=(
                f"Bearer {str(refresh.access_token)}"
            )
        )

    @patch("assistant.views.AIServiceClient.get_health")
    def test_unauthenticated_access(self, mock_health):

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

        mock_health.assert_not_called()

    @patch("assistant.views.AIServiceClient.get_health")
    def test_authenticated_access(self, mock_health):

        mock_health.return_value = {
            "status": "ok",
            "mode": "mock",
            "models_loaded": False
        }

        self.authenticate()

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertTrue(
            response.data["ai_connected"]
        )

        self.assertEqual(
            response.data["ai_mode"],
            "mock"
        )

        self.assertFalse(
            response.data["models_loaded"]
        )

        mock_health.assert_called_once()

    @patch("assistant.views.AIServiceClient.get_health")
    def test_invalid_token(self, mock_health):

        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer invalid-token"
        )

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

        mock_health.assert_not_called()

    @patch("assistant.views.AIServiceClient.get_health")
    def test_ai_service_unavailable(self, mock_health):

        mock_health.side_effect = AIServiceUnavailable(
            "AI service is unavailable."
        )

        self.authenticate()

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_503_SERVICE_UNAVAILABLE
        )

        self.assertFalse(
            response.data["ai_connected"]
        )


@override_settings(
    AI_SERVICE_URL="http://127.0.0.1:8001"
)
class AIServiceClientTests(SimpleTestCase):

    @patch("assistant.ai_client.httpx.get")
    def test_successful_health_request(self, mock_get):

        mock_get.return_value = httpx.Response(
            200,
            json={
                "status": "ok",
                "mode": "mock",
                "models_loaded": False
            },
            request=httpx.Request(
                "GET",
                "http://127.0.0.1:8001/health"
            )
        )

        result = AIServiceClient().get_health()

        self.assertEqual(result["status"], "ok")

        mock_get.assert_called_once_with(
            "http://127.0.0.1:8001/health",
            timeout=5.0,
            follow_redirects=False
        )

    @patch("assistant.ai_client.httpx.get")
    def test_connection_failure(self, mock_get):

        mock_get.side_effect = httpx.ConnectError(
            "Connection refused"
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().get_health()

    @patch("assistant.ai_client.httpx.get")
    def test_invalid_health_response(self, mock_get):

        mock_get.return_value = httpx.Response(
            200,
            json={"unexpected": "response"},
            request=httpx.Request(
                "GET",
                "http://127.0.0.1:8001/health"
            )
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().get_health()

    @patch("assistant.ai_client.httpx.get")
    def test_http_error(self, mock_get):

        mock_get.return_value = httpx.Response(
            500,
            request=httpx.Request(
                "GET",
                "http://127.0.0.1:8001/health"
            )
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().get_health()