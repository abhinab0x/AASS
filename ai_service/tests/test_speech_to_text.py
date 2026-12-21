import sys
import unittest

from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch

from services.speech_to_text import NepaliSpeechRecognizer


class TestSpeechToText(unittest.TestCase):

    def setUp(self):

        self.whisper = NepaliSpeechRecognizer()

        self.temp_dir = TemporaryDirectory()
        self.addCleanup(self.temp_dir.cleanup)

        self.audio_path = (
            Path(self.temp_dir.name) / "recording.m4a"
        )

    def test_model_initially_unloaded(self):

        self.assertFalse(self.whisper.is_loaded)
        self.assertIsNone(self.whisper.transcriber)

    def test_transcribe_before_loading(self):

        with self.assertRaisesRegex(
            RuntimeError,
            "Nepali Whisper model has not been loaded"
        ):

            self.whisper.transcribe(self.audio_path)

    def test_gpu_required(self):

        fake_torch = SimpleNamespace(
            cuda=SimpleNamespace(
                is_available=lambda: False
            )
        )

        fake_transformers = SimpleNamespace(
            pipeline=Mock()
        )

        with patch.dict(
            sys.modules,
            {
                "torch": fake_torch,
                "transformers": fake_transformers
            }
        ):

            with self.assertRaisesRegex(
                RuntimeError,
                "CUDA GPU is required"
            ):

                self.whisper.load()

        fake_transformers.pipeline.assert_not_called()

        self.assertFalse(self.whisper.is_loaded)

    def test_missing_audio_file(self):

        self.whisper.transcriber = Mock()

        with self.assertRaises(FileNotFoundError):

            self.whisper.transcribe(self.audio_path)

        self.whisper.transcriber.assert_not_called()

    def test_empty_audio_file(self):

        self.whisper.transcriber = Mock()

        self.audio_path.touch()

        with self.assertRaisesRegex(
            ValueError,
            "Audio file is empty"
        ):

            self.whisper.transcribe(self.audio_path)

        self.whisper.transcriber.assert_not_called()

    def test_simulated_transcription(self):

        self.audio_path.write_bytes(b"test audio")

        self.whisper.transcriber = Mock(
            return_value={
                "text": "  धान खेती कसरी गर्ने?  "
            }
        )

        result = self.whisper.transcribe(
            self.audio_path
        )

        self.assertEqual(
            result,
            "धान खेती कसरी गर्ने?"
        )

        self.whisper.transcriber.assert_called_once_with(
            str(self.audio_path)
        )

        self.assertTrue(self.whisper.is_loaded)

    def test_empty_transcription(self):

        self.audio_path.write_bytes(b"test audio")

        self.whisper.transcriber = Mock(
            return_value={"text": "   "}
        )

        result = self.whisper.transcribe(
            self.audio_path
        )

        self.assertEqual(result, "")


if __name__ == "__main__":
    unittest.main()