import os
import unittest

from pathlib import Path
from unittest.mock import patch

from config import (
    BASE_DIR,
    Settings,
    load_settings,
    DEFAULT_CPU_WHISPER_PATH,
    DEFAULT_CPU_QWEN_PATH
)

from services.factory import create_assistant

from services.mock_language_model import (
    DevelopmentLanguageModel
)

from services.mock_audio import (
    DevelopmentSpeechRecognizer,
    DevelopmentTextToSpeech
)


class TestCPUConfiguration(unittest.TestCase):

    def test_default_configuration(self):

        with patch.dict(os.environ, {}, clear=True):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "mock")
        self.assertEqual(settings.ai_device, "cuda")

    def test_real_cpu_configuration(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_MODE": "real",
                "AGROSENSE_AI_DEVICE": "cpu"
            },
            clear=True
        ):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "real")
        self.assertEqual(settings.ai_device, "cpu")

    def test_real_gpu_configuration(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_MODE": "real",
                "AGROSENSE_AI_DEVICE": "cuda"
            },
            clear=True
        ):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "real")
        self.assertEqual(settings.ai_device, "cuda")

    def test_configuration_normalization(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_MODE": " REAL ",
                "AGROSENSE_AI_DEVICE": " CPU "
            },
            clear=True
        ):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "real")
        self.assertEqual(settings.ai_device, "cpu")

    def test_invalid_device(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_DEVICE": "invalid"
            },
            clear=True
        ):

            with self.assertRaisesRegex(
                ValueError,
                "AGROSENSE_AI_DEVICE"
            ):

                load_settings()

    def test_default_cpu_model_paths(self):

        with patch.dict(os.environ, {}, clear=True):

            settings = load_settings()

        self.assertEqual(
            settings.cpu_whisper_model_path,
            DEFAULT_CPU_WHISPER_PATH
        )

        self.assertEqual(
            settings.cpu_qwen_model_path,
            DEFAULT_CPU_QWEN_PATH
        )

        self.assertTrue(
            settings.cpu_whisper_model_path.is_absolute()
        )

        self.assertTrue(
            settings.cpu_qwen_model_path.is_absolute()
        )

    def test_custom_cpu_model_paths(self):

        whisper_path = (
            Path.home() / "custom_models" / "whisper"
        )

        qwen_path = (
            Path("custom_models") / "qwen.gguf"
        )

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_CPU_WHISPER_MODEL": str(
                    whisper_path
                ),
                "AGROSENSE_CPU_QWEN_MODEL": str(
                    qwen_path
                )
            },
            clear=True
        ):

            settings = load_settings()

        self.assertEqual(
            settings.cpu_whisper_model_path,
            whisper_path
        )

        self.assertEqual(
            settings.cpu_qwen_model_path,
            BASE_DIR / qwen_path
        )

    def test_empty_model_paths(self):

        variables = (
            "AGROSENSE_CPU_WHISPER_MODEL",
            "AGROSENSE_CPU_QWEN_MODEL"
        )

        for variable in variables:

            with self.subTest(variable=variable):

                with patch.dict(
                    os.environ,
                    {variable: "   "},
                    clear=True
                ):

                    with self.assertRaisesRegex(
                        ValueError,
                        variable
                    ):

                        load_settings()


class TestCPUFactoryConfiguration(unittest.TestCase):

    def test_mock_mode_with_cpu_device(self):

        settings = Settings(
            ai_mode="mock",
            ai_device="cpu"
        )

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

    @patch("services.factory.NepaliSpeechRecognizer")
    @patch("services.factory.QwenLanguageModel")
    @patch("services.factory.KalaTextToSpeech")
    @patch("services.factory.CPUWhisperRecognizer")
    @patch("services.factory.CPUQwenLanguageModel")
    def test_real_cpu_factory(
        self,
        cpu_qwen_class,
        cpu_whisper_class,
        kala_class,
        gpu_qwen_class,
        gpu_whisper_class
    ):

        settings = Settings(
            ai_mode="real",
            ai_device="cpu"
        )

        assistant = create_assistant(settings)

        # Verify CPU model selection
        cpu_qwen_class.assert_called_once_with(
            model_path=settings.cpu_qwen_model_path
        )

        cpu_whisper_class.assert_called_once_with(
            model_path=settings.cpu_whisper_model_path
        )

        # Verify model loading
        cpu_qwen_class.return_value.load.assert_called_once()

        cpu_whisper_class.return_value.load.assert_called_once()

        # Verify Kala initialization
        kala_class.return_value.initialize.assert_called_once()

        kala_class.return_value.synthesize.assert_called_once_with(
            "नमस्ते।"
        )

        # Ensure GPU models are not created
        gpu_qwen_class.assert_not_called()

        gpu_whisper_class.assert_not_called()

        # Verify assistant components
        self.assertIs(
            assistant.language_model,
            cpu_qwen_class.return_value
        )

        self.assertIs(
            assistant.speech_recognizer,
            cpu_whisper_class.return_value
        )

        self.assertIs(
            assistant.text_to_speech,
            kala_class.return_value
        )

    @patch("services.factory.QwenLanguageModel")
    @patch("services.factory.CPUWhisperRecognizer")
    @patch("services.factory.CPUQwenLanguageModel")
    def test_cpu_model_loading_failure(
        self,
        cpu_qwen_class,
        cpu_whisper_class,
        gpu_qwen_class
    ):

        cpu_qwen_class.return_value.load.side_effect = (
            RuntimeError("CPU model loading failed")
        )

        settings = Settings(
            ai_mode="real",
            ai_device="cpu"
        )

        with self.assertRaisesRegex(
            RuntimeError,
            "CPU model loading failed"
        ):

            create_assistant(settings)

        # Never fall back to GPU automatically
        gpu_qwen_class.assert_not_called()

        # Do not continue loading after failure
        cpu_whisper_class.return_value.load.assert_not_called()


if __name__ == "__main__":

    unittest.main()