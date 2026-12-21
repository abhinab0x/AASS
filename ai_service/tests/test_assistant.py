import unittest

from unittest.mock import Mock

from services.assistant import AgroSenseAssistant
from services.memory import ConversationMemory


class TestAgroSenseAssistant(unittest.TestCase):

    def setUp(self):

        self.speech_recognizer = Mock()
        self.language_model = Mock()
        self.text_to_speech = Mock()

        self.memory = ConversationMemory()

        self.assistant = AgroSenseAssistant(
            self.speech_recognizer,
            self.language_model,
            self.text_to_speech
        )

        self.language_model.generate.return_value = (
            "**धान** खेतीका लागि खेत तयार गर्नुहोस्। 🌾"
        )

        self.text_to_speech.synthesize.return_value = (
            b"test-wav-bytes"
        )

    def test_identity_question(self):

        reply = self.assistant.chat(
            "मेरो नाम सामीप्य हो।",
            self.memory
        )

        self.assertEqual(
            reply.answer,
            "नमस्ते सामीप्य! म तपाईंलाई कसरी सहयोग गर्न सक्छु?"
        )

        self.assertEqual(reply.source, "identity")

        self.language_model.generate.assert_not_called()

    def test_general_question(self):

        reply = self.assistant.chat(
            "धान खेती कसरी गर्ने?",
            self.memory
        )

        self.assertEqual(
            reply.answer,
            "धान खेतीका लागि खेत तयार गर्नुहोस्।"
        )

        self.assertEqual(reply.source, "ai")

        self.assertEqual(
            len(self.memory.recent_messages()),
            2
        )

        self.assertIsNone(reply.audio)

        self.text_to_speech.synthesize.assert_not_called()

    def test_chat_with_audio(self):

        reply = self.assistant.chat(
            "धान खेती कसरी गर्ने?",
            self.memory,
            include_audio=True
        )

        self.assertEqual(
            reply.audio,
            b"test-wav-bytes"
        )

        self.text_to_speech.synthesize.assert_called_once_with(
            "धान खेतीका लागि खेत तयार गर्नुहोस्।"
        )

        self.assertFalse(reply.audio_failed)

    def test_voice_workflow(self):

        self.speech_recognizer.transcribe.return_value = (
            "धान खेती कसरी गर्ने?"
        )

        reply = self.assistant.voice(
            "recording.m4a",
            self.memory
        )

        self.assertEqual(
            reply.question,
            "धान खेती कसरी गर्ने?"
        )

        self.assertEqual(
            reply.answer,
            "धान खेतीका लागि खेत तयार गर्नुहोस्।"
        )

        self.assertEqual(
            reply.audio,
            b"test-wav-bytes"
        )

        self.speech_recognizer.transcribe.assert_called_once_with(
            "recording.m4a"
        )

        self.language_model.generate.assert_called_once()

        self.text_to_speech.synthesize.assert_called_once()

    def test_empty_question(self):

        with self.assertRaisesRegex(
            ValueError,
            "Question cannot be empty"
        ):

            self.assistant.chat(
                "   ",
                self.memory
            )

        self.language_model.generate.assert_not_called()

    def test_no_recognized_speech(self):

        self.speech_recognizer.transcribe.return_value = ""

        with self.assertRaisesRegex(
            ValueError,
            "No speech was recognized"
        ):

            self.assistant.voice(
                "recording.m4a",
                self.memory
            )

        self.language_model.generate.assert_not_called()

    def test_audio_failure_fallback(self):

        self.text_to_speech.synthesize.side_effect = (
            RuntimeError("Audio generation failed")
        )

        with self.assertLogs(
            "services.assistant",
            level="WARNING"
        ):

            reply = self.assistant.chat(
                "धान खेती कसरी गर्ने?",
                self.memory,
                include_audio=True
            )

        self.assertEqual(
            reply.answer,
            "धान खेतीका लागि खेत तयार गर्नुहोस्।"
        )

        self.assertIsNone(reply.audio)
        self.assertTrue(reply.audio_failed)

    def test_empty_ai_answer(self):

        self.language_model.generate.return_value = "   "

        with self.assertRaisesRegex(
            RuntimeError,
            "Assistant returned an empty answer"
        ):

            self.assistant.chat(
                "धान खेती कसरी गर्ने?",
                self.memory
            )

        self.assertEqual(
            self.memory.recent_messages(),
            []
        )


if __name__ == "__main__":
    unittest.main()