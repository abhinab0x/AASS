
import os
import io
import wave
import base64
import unittest
import httpx

from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from fastapi.testclient import TestClient

from config import load_settings
from main import app

from services.memory import ConversationMemory

from services.groq_models import (
    GroqLanguageModel,
    GroqSpeechRecognizer,
    GroqServiceError,
    GROQ_LANGUAGE_MODEL,
    GROQ_WHISPER_MODEL
)


TEST_KEY = "test-groq-key"

TEST_QUESTION = "गोलभेँडा खेती कसरी गर्ने?"

TEST_ANSWER = "गोलभेँडा खेतीका लागि माटो तयार गर्नुहोस्।"


def chat_response(
    answer=TEST_ANSWER,
    finish_reason="stop"
):

    return httpx.Response(
        200,
        json={
            "choices": [
                {
                    "message": {
                        "content": answer
                    },
                    "finish_reason": finish_reason
                }
            ]
        }
    )


def create_test_audio():

    buffer = io.BytesIO()

    with wave.open(buffer, "wb") as audio:

        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(16000)
        audio.writeframes(b"\x00\x00" * 1600)

    return buffer.getvalue()


# ==========================================
# GROQ CONFIGURATION TESTS
# ==========================================

class TestGroqConfiguration(unittest.TestCase):

    def test_groq_configuration(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_MODE": "real",
                "AGROSENSE_AI_PROVIDER": "groq",
                "GROQ_API_KEY": TEST_KEY
            },
            clear=True
        ):

            settings = load_settings()

        self.assertEqual(settings.ai_mode, "real")
        self.assertEqual(settings.ai_provider, "groq")

    def test_missing_api_key(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_MODE": "real",
                "AGROSENSE_AI_PROVIDER": "groq"
            },
            clear=True
        ):

            with self.assertRaisesRegex(
                ValueError,
                "GROQ_API_KEY"
            ):

                load_settings()

    def test_invalid_provider(self):

        with patch.dict(
            os.environ,
            {
                "AGROSENSE_AI_PROVIDER": "invalid"
            },
            clear=True
        ):

            with self.assertRaises(ValueError):

                load_settings()


# ==========================================
# GROQ MODEL ADAPTER TESTS
# ==========================================

class TestGroqAdapters(unittest.TestCase):

    def setUp(self):

        self.language_model = GroqLanguageModel(
            TEST_KEY
        )

        self.language_model.load()

        self.speech_recognizer = GroqSpeechRecognizer(
            TEST_KEY
        )

        self.speech_recognizer.load()

    def test_initialize_without_key(self):

        model = GroqLanguageModel("")

        with self.assertRaises(RuntimeError):

            model.load()

    @patch("services.groq_models.httpx.post")
    def test_language_model_with_memory(self, post):

        post.return_value = chat_response()

        memory = ConversationMemory()

        memory.add_exchange(
            "नमस्ते",
            "नमस्ते!"
        )

        answer = self.language_model.generate(
            TEST_QUESTION,
            memory
        )

        self.assertEqual(answer, TEST_ANSWER)

        payload = post.call_args.kwargs["json"]

        self.assertEqual(
            payload["model"],
            GROQ_LANGUAGE_MODEL
        )

        self.assertEqual(
            payload["messages"][1]["content"],
            "नमस्ते"
        )

        self.assertEqual(
            payload["messages"][-1]["content"],
            TEST_QUESTION
        )

    @patch("services.groq_models.httpx.post")
    def test_invalid_chat_answers(self, post):

        responses = [
            chat_response(""),
            chat_response(None),
            chat_response(
                TEST_ANSWER,
                finish_reason="length"
            )
        ]

        for response in responses:

            with self.subTest(response=response):

                post.return_value = response

                with self.assertRaises(
                    GroqServiceError
                ):

                    self.language_model.generate(
                        TEST_QUESTION,
                        ConversationMemory()
                    )

    @patch("services.groq_models.httpx.post")
    def test_network_failure(self, post):

        post.side_effect = httpx.ConnectError(
            "Connection failed."
        )

        with self.assertRaises(GroqServiceError):

            self.language_model.generate(
                TEST_QUESTION,
                ConversationMemory()
            )

    @patch("services.groq_models.httpx.post")
    def test_rate_limit(self, post):

        post.return_value = httpx.Response(
            429,
            json={
                "error": {
                    "message": TEST_KEY
                }
            }
        )

        with self.assertRaisesRegex(
            GroqServiceError,
            "429"
        ) as context:

            self.language_model.generate(
                TEST_QUESTION,
                ConversationMemory()
            )

        self.assertNotIn(
            TEST_KEY,
            str(context.exception)
        )

    @patch("services.groq_models.httpx.post")
    def test_invalid_json(self, post):

        post.return_value = httpx.Response(
            200,
            content=b"invalid JSON"
        )

        with self.assertRaises(GroqServiceError):

            self.language_model.generate(
                TEST_QUESTION,
                ConversationMemory()
            )

    @patch("services.groq_models.httpx.post")
    def test_whisper_transcription(self, post):

        post.return_value = httpx.Response(
            200,
            json={"text": TEST_QUESTION}
        )

        with TemporaryDirectory() as folder:

            audio_path = Path(folder) / "test.wav"

            audio_path.write_bytes(
                create_test_audio()
            )

            result = self.speech_recognizer.transcribe(
                audio_path
            )

        self.assertEqual(result, TEST_QUESTION)

        data = post.call_args.kwargs["data"]

        self.assertEqual(data["language"], "ne")

        self.assertEqual(
            data["model"],
            GROQ_WHISPER_MODEL
        )

    @patch("services.groq_models.httpx.post")
    def test_empty_audio(self, post):

        with TemporaryDirectory() as folder:

            audio_path = Path(folder) / "empty.wav"

            audio_path.write_bytes(b"")

            with self.assertRaises(ValueError):

                self.speech_recognizer.transcribe(
                    audio_path
                )

        post.assert_not_called()


# ==========================================
# REAL PROVIDER API INTEGRATION TESTS
# ==========================================

class TestGroqRuntime(unittest.TestCase):

    def setUp(self):

        self.enterContext(
            patch.dict(
                os.environ,
                {
                    "AGROSENSE_AI_MODE": "real",
                    "AGROSENSE_AI_PROVIDER": "groq",
                    "GROQ_API_KEY": TEST_KEY
                },
                clear=True
            )
        )

        self.post = self.enterContext(
            patch("services.groq_models.httpx.post")
        )

        self.kala = self.enterContext(
            patch("services.factory.KalaTextToSpeech")
        )

        self.cpu_qwen = self.enterContext(
            patch("services.factory.CPUQwenLanguageModel")
        )

        self.cpu_whisper = self.enterContext(
            patch("services.factory.CPUWhisperRecognizer")
        )

        self.gpu_qwen = self.enterContext(
            patch("services.factory.QwenLanguageModel")
        )

        self.gpu_whisper = self.enterContext(
            patch("services.factory.NepaliSpeechRecognizer")
        )

        self.audio = create_test_audio()

        self.kala.return_value.is_initialized = True

        self.kala.return_value.synthesize.return_value = (
            self.audio
        )

        self.client = self.enterContext(
            TestClient(app)
        )

    def test_health_groq_provider(self):

        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)

        result = response.json()

        self.assertEqual(result["mode"], "real")
        self.assertEqual(result["provider"], "groq")
        self.assertTrue(result["models_loaded"])

        self.cpu_qwen.assert_not_called()
        self.cpu_whisper.assert_not_called()
        self.gpu_qwen.assert_not_called()
        self.gpu_whisper.assert_not_called()

        self.post.assert_not_called()

    def test_real_chat(self):

        self.post.return_value = chat_response()

        response = self.client.post(
            "/chat",
            json={
                "question": TEST_QUESTION
            }
        )

        self.assertEqual(response.status_code, 200)

        result = response.json()

        self.assertEqual(result["mode"], "ai")
        self.assertEqual(result["answer"], TEST_ANSWER)

        self.assertEqual(
            len(result["conversation"]["history"]),
            2
        )

    def test_real_voice_pipeline(self):

        self.post.side_effect = [
            httpx.Response(
                200,
                json={"text": TEST_QUESTION}
            ),
            chat_response()
        ]

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.wav",
                    self.audio,
                    "audio/wav"
                )
            }
        )

        self.assertEqual(response.status_code, 200)

        result = response.json()

        self.assertEqual(result["mode"], "ai")
        self.assertEqual(result["question"], TEST_QUESTION)
        self.assertEqual(result["answer"], TEST_ANSWER)

        self.assertEqual(
            result["transcription_mode"],
            "whisper"
        )

        self.assertEqual(result["audio_kind"], "speech")

        self.assertFalse(result["audio_failed"])

        self.assertEqual(
            base64.b64decode(result["audio_base64"]),
            self.audio
        )

    def test_chat_rate_limit_returns_503(self):

        self.post.return_value = httpx.Response(429)

        response = self.client.post(
            "/chat",
            json={"question": TEST_QUESTION}
        )

        self.assertEqual(response.status_code, 503)

    def test_voice_provider_failure_returns_503(self):

        self.post.return_value = httpx.Response(503)

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.wav",
                    self.audio,
                    "audio/wav"
                )
            }
        )

        self.assertEqual(response.status_code, 503)

    def test_unsupported_groq_audio(self):

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.caf",
                    self.audio,
                    "audio/x-caf"
                )
            }
        )

        self.assertEqual(response.status_code, 415)

        self.post.assert_not_called()

    def test_no_speech_recognized(self):

        self.post.return_value = httpx.Response(
            200,
            json={"text": ""}
        )

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.wav",
                    self.audio,
                    "audio/wav"
                )
            }
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
