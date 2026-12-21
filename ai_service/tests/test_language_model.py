import unittest

from services.language_model import build_messages
from services.memory import ConversationMemory
from services.prompts import SYSTEM_PROMPT


class TestLanguageModel(unittest.TestCase):

    def setUp(self):
        self.memory = ConversationMemory()

    def test_system_prompt(self):

        messages = build_messages(
            "नमस्ते",
            self.memory
        )

        self.assertEqual(messages[0]["role"], "system")
        self.assertEqual(
            messages[0]["content"],
            SYSTEM_PROMPT
        )

    def test_current_question(self):

        messages = build_messages(
            "  धान खेती कसरी गर्ने?  ",
            self.memory
        )

        self.assertEqual(
            messages[-1],
            {
                "role": "user",
                "content": "धान खेती कसरी गर्ने?"
            }
        )

    def test_conversation_history(self):

        self.memory.add_exchange(
            "नमस्ते",
            "नमस्ते! म एग्रोसेन्स हुँ।"
        )

        messages = build_messages(
            "कृषिमा कसरी सहयोग गर्नुहुन्छ?",
            self.memory
        )

        self.assertEqual(len(messages), 4)

        self.assertEqual(
            [message["role"] for message in messages],
            ["system", "user", "assistant", "user"]
        )

    def test_empty_question(self):

        with self.assertRaises(ValueError):

            build_messages("   ", self.memory)

    def test_memory_unchanged(self):

        self.memory.add_exchange(
            "नमस्ते",
            "नमस्ते!"
        )

        original_history = self.memory.recent_messages()

        build_messages(
            "तपाईं को हुनुहुन्छ?",
            self.memory
        )

        self.assertEqual(
            self.memory.recent_messages(),
            original_history
        )


if __name__ == "__main__":
    unittest.main()