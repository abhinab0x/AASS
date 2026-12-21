from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AssistantConversation
from .views import save_conversation_state


User = get_user_model()


class ConversationManagementTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.user = User.objects.create_user(
            username="conversation_farmer",
            email="conversation@example.com",
            phone="+9779841234567",
            password="LocalTestOnly@123"
        )

        cls.second_user = User.objects.create_user(
            username="other_farmer",
            email="other@example.com",
            phone="+9779841234568",
            password="LocalTestOnly@123"
        )

    def setUp(self):

        self.conversation_url = reverse(
            "assistant:conversation"
        )

        self.reset_url = reverse(
            "assistant:conversation_reset"
        )

    def authenticate(self, user):

        token = str(
            RefreshToken.for_user(user).access_token
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}"
        )

    def create_conversation(self, user, name):

        return AssistantConversation.objects.create(
            user=user,
            name=name,
            history=[
                {
                    "role": "user",
                    "content": "नमस्ते"
                },
                {
                    "role": "assistant",
                    "content": f"नमस्ते {name}!"
                }
            ]
        )

    def test_requires_authentication(self):

        response = self.client.get(
            self.conversation_url
        )

        self.assertEqual(response.status_code, 401)

        response = self.client.post(
            self.reset_url,
            {},
            format="json"
        )

        self.assertEqual(response.status_code, 401)

    def test_empty_conversation(self):

        self.authenticate(self.user)

        response = self.client.get(
            self.conversation_url
        )

        self.assertEqual(response.status_code, 200)

        self.assertIsNone(response.data["name"])

        self.assertEqual(
            response.data["history"],
            []
        )

        self.assertFalse(
            AssistantConversation.objects.filter(
                user=self.user
            ).exists()
        )

    def test_retrieve_conversation(self):

        self.authenticate(self.user)

        conversation = self.create_conversation(
            self.user,
            "सामीप्य"
        )

        response = self.client.get(
            self.conversation_url
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.data["name"],
            "सामीप्य"
        )

        self.assertEqual(
            response.data["history"],
            conversation.history
        )

    def test_reset_conversation(self):

        self.authenticate(self.user)

        conversation = self.create_conversation(
            self.user,
            "सामीप्य"
        )

        previous_revision = conversation.revision

        response = self.client.post(
            self.reset_url,
            {},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        conversation.refresh_from_db()

        self.assertIsNone(conversation.name)

        self.assertEqual(conversation.history, [])

        self.assertEqual(
            conversation.revision,
            previous_revision + 1
        )

    def test_reset_without_existing_conversation(self):

        self.authenticate(self.user)

        response = self.client.post(
            self.reset_url,
            {},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        conversation = AssistantConversation.objects.get(
            user=self.user
        )

        self.assertIsNone(conversation.name)
        self.assertEqual(conversation.history, [])
        self.assertEqual(conversation.revision, 1)

    def test_user_isolation(self):

        self.create_conversation(
            self.user,
            "सामीप्य"
        )

        second_conversation = self.create_conversation(
            self.second_user,
            "राम"
        )

        self.authenticate(self.user)

        response = self.client.get(
            self.conversation_url
        )

        self.assertEqual(
            response.data["name"],
            "सामीप्य"
        )

        response = self.client.post(
            self.reset_url,
            {"user_id": self.second_user.pk},
            format="json"
        )

        self.assertEqual(response.status_code, 200)

        second_conversation.refresh_from_db()

        self.assertEqual(
            second_conversation.name,
            "राम"
        )

        self.assertEqual(
            len(second_conversation.history),
            2
        )

    def test_reset_blocks_stale_update(self):

        self.authenticate(self.user)

        old_conversation = self.create_conversation(
            self.user,
            "सामीप्य"
        )

        old_state = {
            "name": old_conversation.name,
            "history": old_conversation.history
        }

        self.client.post(
            self.reset_url,
            {},
            format="json"
        )

        updated = save_conversation_state(
            old_conversation,
            old_state
        )

        self.assertEqual(updated, 0)

        old_conversation.refresh_from_db()

        self.assertIsNone(old_conversation.name)
        self.assertEqual(old_conversation.history, [])