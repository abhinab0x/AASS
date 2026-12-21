import sys
import unittest

from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch

from services.cpu_speech_to_text import (
    CPUWhisperRecognizer
)


class TestCPUWhisperRecognizer(unittest.TestCase):

    def setUp(self):

        # Create a temporary directory for testing
        self.temp_dir = TemporaryDirectory()

        self.addCleanup(self.temp_dir.cleanup)

        self.model_path = (
            Path(self.temp_dir.name) / "whisper"
        )

        self.model_path.mkdir()

        # Create simulated model files
        required_files = (
            "model.bin",
            "config.json",
            "tokenizer.json",
            "preprocessor_config.json"
        )

        for filename in required_files:

            file_path = self.model_path / filename

            file_path.write_bytes(b"test")

        self.recognizer = CPUWhisperRecognizer(
            model_path=self.model_path
        )

        # Create a simulated audio file
        self.audio_path = (
            Path(self.temp_dir.name) / "question.wav"
        )

        self.audio_path.write_bytes(b"test audio")

    def test_load_cpu_model(self):

        fake_model = Mock()

        whisper_class = Mock(
            return_value=fake_model
        )

        fake_module = SimpleNamespace(
            WhisperModel=whisper_class
        )

        self.assertFalse(
            self.recognizer.is_loaded
        )

        with patch.dict(
            sys.modules,
            {"faster_whisper": fake_module}
        ):

            self.recognizer.load()

            # Repeated loading must not reload the model
            self.recognizer.load()

        whisper_class.assert_called_once_with(
            str(self.model_path),
            device="cpu",
            compute_type="int8",
            cpu_threads=2,
            num_workers=1,
            local_files_only=True
        )

        self.assertTrue(
            self.recognizer.is_loaded
        )

        self.assertIs(
            self.recognizer.model,
            fake_model
        )

    def test_missing_model_file(self):

        missing_file = (
            self.model_path / "model.bin"
        )

        missing_file.unlink()

        with self.assertRaises(FileNotFoundError):

            self.recognizer.load()

        self.assertFalse(
            self.recognizer.is_loaded
        )

    def test_transcribe_before_loading(self):

        with self.assertRaisesRegex(
            RuntimeError,
            "CPU Whisper model has not been loaded"
        ):

            self.recognizer.transcribe(
                self.audio_path
            )

    def test_missing_audio_file(self):

        self.recognizer.model = Mock()

        missing_audio = (
            Path(self.temp_dir.name) / "missing.wav"
        )

        with self.assertRaises(FileNotFoundError):

            self.recognizer.transcribe(
                missing_audio
            )

        self.recognizer.model.transcribe.assert_not_called()

    def test_empty_audio_file(self):

        self.recognizer.model = Mock()

        self.audio_path.write_bytes(b"")

        with self.assertRaisesRegex(
            ValueError,
            "Audio file is empty"
        ):

            self.recognizer.transcribe(
                self.audio_path
            )

        self.recognizer.model.transcribe.assert_not_called()

    def test_successful_nepali_transcription(self):

        self.recognizer.model = Mock()

        segments = iter([
            SimpleNamespace(text=" धान खेती "),
            SimpleNamespace(text=" "),
            SimpleNamespace(text="कसरी गर्ने? ")
        ])

        self.recognizer.model.transcribe.return_value = (
            segments,
            None
        )

        result = self.recognizer.transcribe(
            self.audio_path
        )

        self.assertEqual(
            result,
            "धान खेती कसरी गर्ने?"
        )

        self.recognizer.model.transcribe.assert_called_once_with(
            str(self.audio_path),
            language="ne",
            task="transcribe",
            beam_size=3,
            condition_on_previous_text=False
        )

    def test_no_speech_recognized(self):

        self.recognizer.model = Mock()

        self.recognizer.model.transcribe.return_value = (
            iter([]),
            None
        )

        result = self.recognizer.transcribe(
            self.audio_path
        )

        self.assertEqual(
            result,
            ""
        )


if __name__ == "__main__":

    unittest.main()