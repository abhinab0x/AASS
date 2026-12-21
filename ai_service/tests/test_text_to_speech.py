import sys
import unittest

from types import SimpleNamespace
from unittest.mock import Mock, patch

from services.text_to_speech import KalaTextToSpeech


class TestTextToSpeech(unittest.TestCase):

    def setUp(self):

        self.tts = KalaTextToSpeech()

    def test_initially_uninitialized(self):

        self.assertFalse(self.tts.is_initialized)
        self.assertIsNone(self.tts.engine)

    def test_synthesize_before_initialization(self):

        with self.assertRaisesRegex(
            RuntimeError,
            "Kala text-to-speech has not been initialized"
        ):

            self.tts.synthesize("नमस्ते")

    def test_initialize(self):

        fake_kala = SimpleNamespace(
            synthesize=Mock()
        )

        with patch.dict(
            sys.modules,
            {"kala_tts": fake_kala}
        ):

            self.tts.initialize()

        self.assertTrue(self.tts.is_initialized)
        self.assertIs(self.tts.engine, fake_kala)

    def test_empty_text(self):

        self.tts.engine = Mock()

        with self.assertRaisesRegex(
            ValueError,
            "Text cannot be empty"
        ):

            self.tts.synthesize("   ")

        self.tts.engine.synthesize.assert_not_called()

    def test_simulated_synthesis(self):

        fake_audio = b"test-wav-bytes"

        self.tts.engine = Mock()

        self.tts.engine.synthesize.return_value = fake_audio

        result = self.tts.synthesize(
            "  नमस्ते किसान साथी!  "
        )

        self.assertEqual(result, fake_audio)

        self.tts.engine.synthesize.assert_called_once_with(
            "नमस्ते किसान साथी!",
            speaker="kala",
            speed=0.95
        )

    def test_invalid_audio_response(self):

        self.tts.engine = Mock()

        self.tts.engine.synthesize.return_value = (
            "invalid audio"
        )

        with self.assertRaisesRegex(
            RuntimeError,
            "Kala returned an invalid audio response"
        ):

            self.tts.synthesize("नमस्ते")

    def test_empty_audio_response(self):

        self.tts.engine = Mock()

        self.tts.engine.synthesize.return_value = b""

        with self.assertRaisesRegex(
            RuntimeError,
            "Kala returned empty audio"
        ):

            self.tts.synthesize("नमस्ते")


if __name__ == "__main__":
    unittest.main()