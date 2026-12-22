import unittest

from services.memory import ConversationMemory


class TestConversationMemory(unittest.TestCase):

    def setUp(self):

        self.memory = ConversationMemory()

    def test_remember_name(self):

        answer = self.memory.handle_identity_question(
            "मेरो नाम सामीप्य हो।"
        )

        self.assertEqual(
            answer,
            "नमस्ते सामीप्य! म तपाईंलाई कसरी सहयोग गर्न सक्छु?"
        )

        self.assertEqual(
            self.memory.handle_identity_question(
                "मेरो नाम के हो?"
            ),
            "तपाईंको नाम सामीप्य हो।"
        )

    def test_unknown_name(self):

        self.assertEqual(
            self.memory.handle_identity_question(
                "मेरो नाम के हो?"
            ),
            "तपाईंले आफ्नो नाम बताउनुभएको छैन।"
        )

    def test_assistant_identity(self):

        self.assertEqual(
            self.memory.handle_identity_question(
                "तपाईंको नाम के हो?"
            ),
            "मेरो नाम एग्रोसेन्स हो।"
        )

    def test_assistant_identity_whisper_spelling(self):

        self.assertEqual(
            self.memory.handle_identity_question(
                "तपाईँको नाम के हो"
            ),
            "मेरो नाम एग्रोसेन्स हो।"
        )

    def test_separate_users(self):

        second_memory = ConversationMemory()

        self.memory.handle_identity_question(
            "मेरो नाम सामीप्य हो।"
        )

        second_memory.handle_identity_question(
            "मेरो नाम राम हो।"
        )

        self.assertEqual(
            self.memory.name,
            "सामीप्य"
        )

        self.assertEqual(
            second_memory.name,
            "राम"
        )

        self.memory.add_exchange(
            "नमस्ते",
            "नमस्ते सामीप्य!"
        )

        self.assertEqual(
            second_memory.recent_messages(),
            []
        )

    def test_general_question(self):

        result = self.memory.handle_identity_question(
            "धान खेती कसरी गर्ने?"
        )

        self.assertIsNone(result)

    def test_recent_history_limit(self):

        for index in range(5):

            self.memory.add_exchange(
                f"Question {index}",
                f"Answer {index}"
            )

        history = self.memory.recent_messages()

        self.assertEqual(len(history), 6)

        self.assertEqual(
            history[0]["content"],
            "Question 2"
        )

        self.assertEqual(
            history[-1]["content"],
            "Answer 4"
        )

    def test_recent_messages_copy(self):

        self.memory.add_exchange(
            "नमस्ते",
            "नमस्ते!"
        )

        history = self.memory.recent_messages()

        history[0]["content"] = "Changed"

        self.assertEqual(
            self.memory.recent_messages()[0]["content"],
            "नमस्ते"
        )


if __name__ == "__main__":

    unittest.main()