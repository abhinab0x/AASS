import os
from unittest.mock import patch

import base64
import io
import unittest
import wave


from fastapi.testclient import TestClient

from main import app, MAX_AUDIO_SIZE


class TestAssistantAPI(unittest.TestCase):

    def setUp(self):

        self.enterContext(
        patch.dict(
            os.environ,
            {"AGROSENSE_AI_MODE": "mock"}
        )
    )

        self.client = self.enterContext(
        TestClient(app)
    )

    def create_test_audio(self):

        buffer = io.BytesIO()

        with wave.open(buffer, "wb") as audio:

            audio.setnchannels(1)
            audio.setsampwidth(2)
            audio.setframerate(16000)
            audio.writeframes(b"\x00\x00" * 1600)

        return buffer.getvalue()

    def test_health_endpoint(self):

        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["models_loaded"])

    def test_chat_memory(self):

        response = self.client.post(
            "/chat",
            json={
                "question": "मेरो नाम सामीप्य हो।"
            }
        )

        self.assertEqual(response.status_code, 200)

        conversation = response.json()["conversation"]

        response = self.client.post(
            "/chat",
            json={
                "question": "मेरो नाम के हो?",
                "conversation": conversation
            }
        )

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            response.json()["answer"],
            "तपाईंको नाम सामीप्य हो।"
        )

        self.assertEqual(
            len(response.json()["conversation"]["history"]),
            4
        )

    def test_independent_conversation(self):

        self.client.post(
            "/chat",
            json={
                "question": "मेरो नाम सामीप्य हो।"
            }
        )

        response = self.client.post(
            "/chat",
            json={
                "question": "मेरो नाम के हो?"
            }
        )

        self.assertEqual(
            response.json()["answer"],
            "तपाईंले आफ्नो नाम बताउनुभएको छैन।"
        )

    def test_general_chat(self):

        response = self.client.post(
            "/chat",
            json={
                "question": "धान खेती कसरी गर्ने?"
            }
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["mode"], "mock")

    def test_empty_question(self):

        response = self.client.post(
            "/chat",
            json={"question": ""}
        )

        self.assertEqual(response.status_code, 422)

    def test_voice_endpoint(self):

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.wav",
                    self.create_test_audio(),
                    "audio/wav"
                )
            },
            data={"conversation": "{}"}
        )

        self.assertEqual(response.status_code, 200)

        result = response.json()

        self.assertEqual(
            result["question"],
            "धान खेती कसरी गर्ने?"
        )

        self.assertEqual(
            result["transcription_mode"],
            "mock"
        )

        self.assertEqual(
            result["audio_mime_type"],
            "audio/wav"
        )

        self.assertEqual(
            result["audio_kind"],
            "test_tone"
        )

        self.assertFalse(result["audio_failed"])

        # Decode and verify the returned WAV audio
        decoded_audio = base64.b64decode(
            result["audio_base64"],
            validate=True
        )

        with wave.open(
            io.BytesIO(decoded_audio),
            "rb"
        ) as audio:

            self.assertGreater(
                audio.getnframes(),
                0
            )

    def test_unsupported_file(self):

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.txt",
                    b"invalid file",
                    "text/plain"
                )
            }
        )

        self.assertEqual(response.status_code, 415)

    def test_empty_audio_file(self):

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "empty.wav",
                    b"",
                    "audio/wav"
                )
            }
        )

        self.assertEqual(response.status_code, 400)

    def test_large_audio_file(self):

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "large.wav",
                    b"x" * (MAX_AUDIO_SIZE + 1),
                    "audio/wav"
                )
            }
        )

        self.assertEqual(response.status_code, 413)

    def test_invalid_conversation(self):

        response = self.client.post(
            "/voice",
            files={
                "audio": (
                    "test.wav",
                    self.create_test_audio(),
                    "audio/wav"
                )
            },
            data={
                "conversation": "invalid-json"
            }
        )

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()