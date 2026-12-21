import httpx

from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.test import SimpleTestCase, override_settings

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AssistantConversation
from .ai_client import (
    AIServiceClient,
    AIServiceUnavailable
)


User = get_user_model()


def create_reply(
    question,
    answer,
    name=None,
    previous_history=None
):

    history = list(previous_history or [])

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
        "answer": answer,
        "mode": "mock",
        "conversation": {
            "name": name,
            "history": history[-6:]
        }
    }


class AssistantChatTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.user = User.objects.create_user(
            username="chat_farmer",
            email="chat@example.com",
            phone="+9779841234567",
            password="LocalTestOnly@123"
        )

        cls.second_user = User.objects.create_user(
            username="second_farmer",
            email="second@example.com",
            phone="+9779841234568",
            password="LocalTestOnly@123"
        )

    def setUp(self):

        self.url = reverse("assistant:chat")

    def authenticate(self, user):

        token = str(
            RefreshToken.for_user(user).access_token
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}"
        )

    @patch("assistant.views.AIServiceClient.chat")
    def test_unauthenticated_chat(self, mock_chat):

        response = self.client.post(
            self.url,
            {"question": "नमस्ते"},
            format="json"
        )

        self.assertEqual(response.status_code, 401)

        mock_chat.assert_not_called()

    @patch("assistant.views.AIServiceClient.chat")
    def test_empty_question(self, mock_chat):

        self.authenticate(self.user)

        response = self.client.post(
            self.url,
            {"question": "   "},
            format="json"
        )

        self.assertEqual(response.status_code, 400)

        mock_chat.assert_not_called()

    @patch("assistant.views.AIServiceClient.chat")
    def test_persistent_conversation(self, mock_chat):

        self.authenticate(self.user)

        first_question = "मेरो नाम सामीप्य हो।"
        second_question = "मेरो नाम के हो?"

        first_reply = create_reply(
            first_question,
            "नमस्ते सामीप्य!",
            name="सामीप्य"
        )

        second_reply = create_reply(
            second_question,
            "तपाईंको नाम सामीप्य हो।",
            name="सामीप्य",
            previous_history=first_reply["conversation"]["history"]
        )

        mock_chat.side_effect = [
            first_reply,
            second_reply
        ]

        response = self.client.post(
            self.url,
            {"question": first_question},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        response = self.client.post(
            self.url,
            {"question": second_question},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        mock_chat.assert_called_with(
            question=second_question,
            conversation=first_reply["conversation"]
        )

        conversation = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(conversation.name, "सामीप्य")

        self.assertEqual(
            len(conversation.history),
            4
        )

        self.assertEqual(conversation.revision, 2)

    @patch("assistant.views.AIServiceClient.chat")
    def test_user_isolation(self, mock_chat):

        AssistantConversation.objects.create(
            user=self.user,
            name="सामीप्य",
            history=[]
        )

        self.authenticate(self.second_user)

        question = "मेरो नाम के हो?"

        mock_chat.return_value = create_reply(
            question,
            "तपाईंले आफ्नो नाम बताउनुभएको छैन।"
        )

        response = self.client.post(
            self.url,
            {
                "question": question,
                "conversation": {
                    "name": "सामीप्य",
                    "history": []
                }
            },
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        mock_chat.assert_called_once_with(
            question=question,
            conversation={
                "name": None,
                "history": []
            }
        )

        original = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(original.name, "सामीप्य")
        self.assertEqual(original.history, [])

    @patch("assistant.views.AIServiceClient.chat")
    def test_service_unavailable(self, mock_chat):

        self.authenticate(self.user)

        original = AssistantConversation.objects.create(
            user=self.user,
            name="सामीप्य"
        )

        mock_chat.side_effect = AIServiceUnavailable(
            "Connection failed"
        )

        response = self.client.post(
            self.url,
            {"question": "धान खेती कसरी गर्ने?"},
            format="json"
        )

        self.assertEqual(response.status_code, 503)

        original.refresh_from_db()

        self.assertEqual(original.name, "सामीप्य")
        self.assertEqual(original.history, [])
        self.assertEqual(original.revision, 0)

    @patch("assistant.views.AIServiceClient.chat")
    def test_conversation_conflict(self, mock_chat):

        self.authenticate(self.user)

        def simulate_update(question, conversation):

            AssistantConversation.objects.filter(
                user=self.user
            ).update(
                revision=1,
                name="नयाँ नाम"
            )

            return create_reply(
                question,
                "परीक्षण उत्तर"
            )

        mock_chat.side_effect = simulate_update

        response = self.client.post(
            self.url,
            {"question": "नमस्ते"},
            format="json"
        )

        self.assertEqual(response.status_code, 409)

        conversation = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertEqual(
            conversation.name,
            "नयाँ नाम"
        )

        self.assertEqual(conversation.revision, 1)


@override_settings(
    AI_SERVICE_URL="http://127.0.0.1:8001"
)
class AIChatClientTests(SimpleTestCase):

    @patch("assistant.ai_client.httpx.post")
    def test_successful_chat_request(self, mock_post):

        question = "धान खेती कसरी गर्ने?"

        conversation = {
            "name": None,
            "history": []
        }

        mock_post.return_value = httpx.Response(
            200,
            json=create_reply(
                question,
                "परीक्षण उत्तर"
            ),
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:8001/chat"
            )
        )

        result = AIServiceClient().chat(
            question,
            conversation
        )

        self.assertEqual(
            result["answer"],
            "परीक्षण उत्तर"
        )

        self.assertEqual(
            mock_post.call_args.kwargs["json"],
            {
                "question": question,
                "conversation": conversation
            }
        )

    @patch("assistant.ai_client.httpx.post")
    def test_invalid_chat_response(self, mock_post):

        mock_post.return_value = httpx.Response(
            200,
            json={"unexpected": "response"},
            request=httpx.Request(
                "POST",
                "http://127.0.0.1:8001/chat"
            )
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().chat(
                "नमस्ते",
                {"name": None, "history": []}
            )

    @patch("assistant.ai_client.httpx.post")
    def test_chat_connection_failure(self, mock_post):

        mock_post.side_effect = httpx.ConnectError(
            "Connection refused"
        )

        with self.assertRaises(AIServiceUnavailable):

            AIServiceClient().chat(
                "नमस्ते",
                {"name": None, "history": []}
            )