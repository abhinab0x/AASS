
from pathlib import Path

import httpx

from services.memory import ConversationMemory
from services.language_model import build_messages


GROQ_API_URL = "https://api.groq.com/openai/v1"

GROQ_LANGUAGE_MODEL = "openai/gpt-oss-120b"

GROQ_WHISPER_MODEL = "whisper-large-v3"

GROQ_AUDIO_EXTENSIONS = {
    ".wav",
    ".mp3",
    ".m4a",
    ".webm",
    ".ogg",
    ".mp4",
    ".mpeg",
    ".mpga",
    ".flac"
}


class GroqServiceError(RuntimeError):
    """Raised when the Groq API cannot provide a valid response."""


class GroqAdapter:

    def __init__(self, api_key: str):

        self._api_key = api_key.strip()
        self._is_loaded = False

    @property
    def is_loaded(self) -> bool:

        return self._is_loaded

    def load(self) -> None:

        if not self._api_key:

            raise RuntimeError(
                "GROQ_API_KEY is not configured."
            )

        # Models are hosted remotely.
        # No local AI model loading is required.
        self._is_loaded = True

    def _post(self, endpoint: str, **kwargs):

        if not self.is_loaded:

            raise RuntimeError(
                "Groq adapter has not been initialized."
            )

        try:

            response = httpx.post(
                f"{GROQ_API_URL}{endpoint}",
                headers={
                    "Authorization": f"Bearer {self._api_key}"
                },
                timeout=httpx.Timeout(
                    45.0,
                    connect=5.0
                ),
                **kwargs
            )

        except httpx.HTTPError:

            raise GroqServiceError(
                "Could not connect to the Groq API."
            ) from None

        if response.status_code != 200:

            raise GroqServiceError(
                f"Groq API request failed "
                f"(HTTP {response.status_code})."
            )

        try:

            return response.json()

        except ValueError:

            raise GroqServiceError(
                "Groq returned an invalid response."
            ) from None


class GroqLanguageModel(GroqAdapter):

    def generate(
        self,
        question: str,
        memory: ConversationMemory
    ) -> str:

        messages = build_messages(
            question,
            memory
        )

        messages[0]["content"] += (
            "\nUse familiar Nepali agricultural vocabulary. "
            "Avoid unsupported quantities, fertilizer rates "
            "and fixed watering schedules. "
            "Ask for clarification when necessary."
        )

        result = self._post(
            "/chat/completions",
            json={
                "model": GROQ_LANGUAGE_MODEL,
                "messages": messages,
                "temperature": 0.3,
                "reasoning_effort": "low",
                "max_completion_tokens": 2048
            }
        )

        try:

            choice = result["choices"][0]

            answer = choice["message"]["content"]

            finish_reason = choice["finish_reason"]

        except (KeyError, IndexError, TypeError):

            raise GroqServiceError(
                "Groq returned an invalid chat response."
            ) from None

        if (
            not isinstance(answer, str)
            or not answer.strip()
        ):

            raise GroqServiceError(
                "Groq returned an empty answer."
            )

        if finish_reason != "stop":

            raise GroqServiceError(
                "Groq returned an incomplete answer."
            )

        answer = answer.strip()

        if len(answer) > 5000:

            raise GroqServiceError(
                "Groq returned an excessively long answer."
            )

        return answer


class GroqSpeechRecognizer(GroqAdapter):

    def transcribe(
        self,
        audio_file: str | Path
    ) -> str:

        audio_path = Path(audio_file)

        if not audio_path.is_file():

            raise FileNotFoundError(
                "Audio file was not found."
            )

        if audio_path.stat().st_size == 0:

            raise ValueError(
                "Audio file is empty."
            )

        if audio_path.suffix.lower() not in GROQ_AUDIO_EXTENSIONS:

            raise ValueError(
                "Unsupported audio format for Groq."
            )

        with audio_path.open("rb") as audio:

            result = self._post(
                "/audio/transcriptions",
                files={
                    "file": (
                        audio_path.name,
                        audio
                    )
                },
                data={
                    "model": GROQ_WHISPER_MODEL,
                    "language": "ne",
                    "response_format": "json",
                    "temperature": "0"
                }
            )

        if not isinstance(result, dict):

            raise GroqServiceError(
                "Groq returned an invalid transcription response."
            )

        text = result.get("text")

        if not isinstance(text, str):

            raise GroqServiceError(
                "Invalid transcription returned."
            )

        return text.strip()
