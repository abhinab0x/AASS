from config import Settings

from services.assistant import AgroSenseAssistant

from services.language_model import QwenLanguageModel

from services.speech_to_text import NepaliSpeechRecognizer

from services.text_to_speech import KalaTextToSpeech

from services.mock_language_model import DevelopmentLanguageModel

from services.mock_audio import (
    DevelopmentSpeechRecognizer,
    DevelopmentTextToSpeech
)


def create_assistant(
    settings: Settings
) -> AgroSenseAssistant:

    # Lightweight development mode
    if settings.ai_mode == "mock":

        return AgroSenseAssistant(
            speech_recognizer=DevelopmentSpeechRecognizer(),
            language_model=DevelopmentLanguageModel(),
            text_to_speech=DevelopmentTextToSpeech()
        )

    # Actual AI inference mode
    if settings.ai_mode == "real":

        speech_recognizer = NepaliSpeechRecognizer()

        language_model = QwenLanguageModel()

        text_to_speech = KalaTextToSpeech()

        # Load actual Qwen model
        language_model.load()

        # Load actual Whisper model
        speech_recognizer.load()

        # Initialize Kala
        text_to_speech.initialize()

        # Warm up the Kala voice engine
        text_to_speech.synthesize("नमस्ते।")

        return AgroSenseAssistant(
            speech_recognizer=speech_recognizer,
            language_model=language_model,
            text_to_speech=text_to_speech
        )

    raise ValueError("Unsupported AI mode.")