import os
import unittest

from contextlib import contextmanager
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

from main import app

from services.assistant import AgroSenseAssistant
from services.factory import create_assistant


class TestRuntimeSwitching(unittest.TestCase):

    def setUp(self):

        # Simulate initialized real AI components
        self.speech_recognizer = Mock(is_loaded=True)

        self.language_model = Mock(is_loaded=True)

        self.text_to_speech = Mock(is_initialized=True)

        self.speech_recognizer.transcribe.return_value = (
            "धान खेती कसरी गर्ने?"
        )

        self.language_model.generate.return_value = (
            "धान खेतीका लागि खेत तयार गर्नुहोस्।"
        )

        self.text_to_speech.synthesize.return_value = (
            b"test-audio"
        )

        self.fake_assistant = AgroSenseAssistant(
            self.speech_recognizer,
            self.language_model,
            self.text_to_speech
        )

    @contextmanager
    def simulated_real_client(self):

        with patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "real"}
        ):

            with patch(
                "main.create_assistant",
                return_value=self.fake_assistant
            ):

                with TestClient(app) as client:

                    yield client

    def test_mock_mode_startup(self):

        with patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "mock"}
        ):

            with TestClient(app) as client:

                response = client.get("/health")

                self.assertEqual(
                    response.status_code,
                    200
                )

                self.assertEqual(
                    response.json()["mode"],
                    "mock"
                )

                self.assertFalse(
                    response.json()["models_loaded"]
                )

    def test_real_mode_health(self):

        with self.simulated_real_client() as client:

            response = client.get("/health")

            self.assertEqual(response.status_code, 200)

            self.assertEqual(
                response.json()["mode"],
                "real"
            )

            self.assertTrue(
                response.json()["models_loaded"]
            )

    def test_real_chat_response(self):

        with self.simulated_real_client() as client:

            response = client.post(
                "/chat",
                json={
                    "question": "धान खेती कसरी गर्ने?"
                }
            )

            self.assertEqual(response.status_code, 200)

            self.assertEqual(
                response.json()["mode"],
                "ai"
            )

            self.language_model.generate.assert_called_once()

    def test_real_voice_response(self):

        with self.simulated_real_client() as client:

            response = client.post(
                "/voice",
                files={
                    "audio": (
                        "recording.m4a",
                        b"test recording",
                        "audio/mp4"
                    )
                }
            )

            self.assertEqual(response.status_code, 200)

            result = response.json()

            self.assertEqual(result["mode"], "ai")

            self.assertEqual(
                result["transcription_mode"],
                "whisper"
            )

            self.assertEqual(
                result["audio_kind"],
                "speech"
            )

            self.speech_recognizer.transcribe.assert_called_once()

            self.text_to_speech.synthesize.assert_called_once()

    def test_single_startup_and_shutdown(self):

        with patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "mock"}
        ):

            with patch(
                "main.create_assistant",
                wraps=create_assistant
            ) as factory:

                with TestClient(app) as client:

                    client.get("/health")
                    client.get("/health")

                    factory.assert_called_once()

                self.assertIsNone(
                    app.state.assistant
                )

    def test_real_startup_failure(self):

        with patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "real"}
        ):

            with patch(
                "main.create_assistant",
                side_effect=RuntimeError(
                    "Model initialization failed"
                )
            ):

                with self.assertRaisesRegex(
                    RuntimeError,
                    "Model initialization failed"
                ):

                    with TestClient(app):

                        pass


if __name__ == "__main__":
    unittest.main()