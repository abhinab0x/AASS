import os
import unittest

from unittest.mock import patch

from config import Settings, load_settings

from services.factory import create_assistant

from services.mock_language_model import DevelopmentLanguageModel

from services.mock_audio import (
    DevelopmentSpeechRecognizer,
    DevelopmentTextToSpeech
)


class TestConfiguration(unittest.TestCase):

    def test_default_mock_mode(self):

        with patch.dict(os.environ, {}, clear=True):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "mock")

    def test_real_mode(self):

        with patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "real"}
        ):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "real")

    def test_invalid_mode(self):

        with patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "invalid"}
        ):

            with self.assertRaises(ValueError):

                load_settings()


class TestAssistantFactory(unittest.TestCase):

    def test_mock_factory(self):

        settings = Settings(ai_mode="mock")

        assistant = create_assistant(settings)

        self.assertIsInstance(
            assistant.language_model,
            DevelopmentLanguageModel
        )

        self.assertIsInstance(
            assistant.speech_recognizer,
            DevelopmentSpeechRecognizer
        )

        self.assertIsInstance(
            assistant.text_to_speech,
            DevelopmentTextToSpeech
        )

        self.assertFalse(
            assistant.language_model.is_loaded
        )

        self.assertFalse(
            assistant.speech_recognizer.is_loaded
        )

        self.assertFalse(
            assistant.text_to_speech.is_initialized
        )

    @patch("services.factory.KalaTextToSpeech")
    @patch("services.factory.NepaliSpeechRecognizer")
    @patch("services.factory.QwenLanguageModel")
    def test_real_factory(
        self,
        qwen_class,
        whisper_class,
        kala_class
    ):

        settings = Settings(ai_mode="real")

        assistant = create_assistant(settings)

        qwen_class.return_value.load.assert_called_once()

        whisper_class.return_value.load.assert_called_once()

        kala_class.return_value.initialize.assert_called_once()

        kala_class.return_value.synthesize.assert_called_once_with(
            "नमस्ते।"
        )

        self.assertIs(
            assistant.language_model,
            qwen_class.return_value
        )

        self.assertIs(
            assistant.speech_recognizer,
            whisper_class.return_value
        )

        self.assertIs(
            assistant.text_to_speech,
            kala_class.return_value
        )

    @patch("services.factory.QwenLanguageModel")
    def test_real_mode_failure(self, qwen_class):

        qwen_class.return_value.load.side_effect = (
            RuntimeError("Model loading failed")
        )

        settings = Settings(ai_mode="real")

        with self.assertRaisesRegex(
            RuntimeError,
            "Model loading failed"
        ):

            create_assistant(settings)


if __name__ == "__main__":
    unittest.main()