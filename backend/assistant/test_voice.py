import base64
import json
import unittest
import httpx

from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.test import SimpleTestCase, override_settings

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AssistantConversation
from .serializers import MAX_AUDIO_SIZE

from .ai_client import (
    AIServiceClient,
    AIServiceUnavailable,
    AIServiceInputError
)


User = get_user_model()


def create_test_audio(
    filename="recording.wav",
    content=b"test-audio"
):

    return SimpleUploadedFile(
        filename,
        content,
        content_type="audio/wav"
    )


def create_voice_reply(conversation=None):

    conversation = conversation or {
        "name": None,
        "history": []
    }

    question = "धान खेती कसरी गर्ने?"
    answer = "यो परीक्षण उत्तर हो।"

    history = list(conversation["history"])

    history.extend([
        {
            "role": "user",
            "content": question
        },
        {
            "role": "assistant",
            "content": answer
        }
    ])

    return {
        "question": question,
        "answer": answer,
        "mode": "mock",
        "transcription_mode": "mock",
        "audio_base64": base64.b64encode(
            b"test-audio"
        ).decode("ascii"),
        "audio_mime_type": "audio/wav",
        "audio_kind": "test_tone",
        "audio_failed": False,
        "conversation": {
            "name": conversation["name"],
            "history": history[-6:]
        }
    }


class AssistantVoiceTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.user = User.objects.create_user(
            username="voice_farmer",
            email="voice@example.com",
            phone="+9779841234567",
            password="LocalTestOnly@123"
        )

        cls.second_user = User.objects.create_user(
            username="second_voice_farmer",
            email="secondvoice@example.com",
            phone="+9779841234568",
            password="LocalTestOnly@123"
        )

    def setUp(self):

        self.url = reverse("assistant:voice")

    def authenticate(self, user):

        token = str(
            RefreshToken.for_user(user).access_token
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}"
        )

    @patch("assistant.views.AIServiceClient.voice")
    def test_unauthenticated_voice(self, mock_voice):

        response = self.client.post(
            self.url,
            {"audio": create_test_audio()},
            format="multipart"
        )

        self.assertEqual(response.status_code, 401)

        mock_voice.assert_not_called()

    @patch("assistant.views.AIServiceClient.voice")
    def test_successful_voice(self, mock_voice):

        self.authenticate(self.user)

        previous_state = {
            "name": "सामीप्य",
            "history": [
                {
                    "role": "user",
                    "content": "मेरो नाम सामीप्य हो।"
                },
                {
                    "role": "assistant",
                    "content": "नमस्ते सामीप्य!"
                }
            ]
        }

        AssistantConversation.objects.create(
            user=self.user,
            name=previous_state["name"],
            history=previous_state["history"]
        )

        mock_voice.return_value = create_voice_reply(
            previous_state
        )

        response = self.client.post(
            self.url,
            {"audio": create_test_audio()},
            format="multipart"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data["question"],
            "धान खेती कसरी गर्ने?"
        )

        self.assertEqual(
            mock_voice.call_args.kwargs["conversation"],
            previous_state
        )

        self.assertEqual(
            response.data["audio_kind"],
            "test_tone"
        )

        conversation = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(conversation.name, "सामीप्य")

        self.assertEqual(
            len(conversation.history),
            4
        )

        self.assertEqual(conversation.revision, 1)

    @patch("assistant.views.AIServiceClient.voice")
    def test_user_isolation(self, mock_voice):

        AssistantConversation.objects.create(
            user=self.user,
            name="सामीप्य"
        )

        self.authenticate(self.second_user)

        mock_voice.return_value = create_voice_reply()

        response = self.client.post(
            self.url,
            {"audio": create_test_audio()},
            format="multipart"
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            mock_voice.call_args.kwargs["conversation"],
            {
                "name": None,
                "history": []
            }
        )

        original = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(original.name, "सामीप्य")
        self.assertEqual(original.history, [])

    @patch("assistant.views.AIServiceClient.voice")
    def test_invalid_audio(self, mock_voice):

        self.authenticate(self.user)

        invalid_files = [
            create_test_audio("document.txt"),
            create_test_audio("empty.wav", b"")
        ]

        for audio in invalid_files:

            with self.subTest(filename=audio.name):

                response = self.client.post(
                    self.url,
                    {"audio": audio},
                    format="multipart"
                )

                self.assertEqual(
                    response.status_code,
                    400
                )

        mock_voice.assert_not_called()

    @patch("assistant.views.AIServiceClient.voice")
    def test_audio_size_limit(self, mock_voice):

        self.authenticate(self.user)

        audio = create_test_audio(
            "large.wav",
            b"x" * (MAX_AUDIO_SIZE + 1)
        )

        response = self.client.post(
            self.url,
            {"audio": audio},
            format="multipart"
        )

        self.assertEqual(response.status_code, 400)

        mock_voice.assert_not_called()

    @patch("assistant.views.AIServiceClient.voice")
    def test_service_errors(self, mock_voice):

        self.authenticate(self.user)

        errors = [
            (AIServiceUnavailable("Unavailable"), 503),
            (AIServiceInputError("Invalid audio"), 422)
        ]

        for error, expected_status in errors:

            with self.subTest(status=expected_status):

                mock_voice.side_effect = error

                response = self.client.post(
                    self.url,
                    {"audio": create_test_audio()},
                    format="multipart"
                )

                self.assertEqual(
                    response.status_code,
                    expected_status
                )

        conversation = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(conversation.history, [])
        self.assertEqual(conversation.revision, 0)

    @patch("assistant.views.AIServiceClient.voice")
    def test_conversation_conflict(self, mock_voice):

        self.authenticate(self.user)

        def simulate_update(audio_file, conversation):

            AssistantConversation.objects.filter(
                user=self.user
            ).update(
                revision=1,
                name="नयाँ नाम"
            )

            return create_voice_reply(conversation)

        mock_voice.side_effect = simulate_update

        response = self.client.post(
            self.url,
            {"audio": create_test_audio()},
            format="multipart"
        )

        self.assertEqual(response.status_code, 409)

        conversation = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(
            conversation.name,
            "नयाँ नाम"
        )


@override_settings(
    AI_SERVICE_URL="http://127.0.0.1:8001"
)
class AIVoiceClientTests(SimpleTestCase):

    @patch("assistant.ai_client.httpx.post")
    def test_successful_voice_request(self, mock_post):

        mock_post.return_value = httpx.Response(
            200,
            json=create_voice_reply(),
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:8001/voice"
            )
        )

        conversation = {
            "name": None,
            "history": []
        }

        result = AIServiceClient().voice(
            audio_file=create_test_audio(),
            conversation=conversation
        )

        self.assertEqual(result["mode"], "mock")

        request_data = mock_post.call_args.kwargs

        self.assertEqual(
            request_data["files"]["audio"][0],
            "recording.wav"
        )

        self.assertEqual(
            json.loads(
                request_data["data"]["conversation"]
            ),
            conversation
        )

    @patch("assistant.ai_client.httpx.post")
    def test_invalid_voice_response(self, mock_post):

        mock_post.return_value = httpx.Response(
            200,
            json={"invalid": "response"},
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:8001/voice"
            )
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().voice(
                create_test_audio(),
                {"name": None, "history": []}
            )

    @patch("assistant.ai_client.httpx.post")
    def test_rejected_audio(self, mock_post):

        mock_post.return_value = httpx.Response(
            422,
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:8001/voice"
            )
        )

        with self.assertRaises(AIServiceInputError):

            AIServiceClient().voice(
                create_test_audio(),
                {"name": None, "history": []}
            )

    @patch("assistant.ai_client.httpx.post")
    def test_connection_failure(self, mock_post):

        mock_post.side_effect = httpx.ConnectError(
            "Connection refused"
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().voice(
                create_test_audio(),
                {"name": None, "history": []}
            )