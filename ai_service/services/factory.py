
from config import Settings

from services.assistant import AgroSenseAssistant

from services.language_model import QwenLanguageModel

from services.speech_to_text import NepaliSpeechRecognizer

from services.cpu_language_model import CPUQwenLanguageModel

from services.cpu_speech_to_text import CPUWhisperRecognizer

from services.groq_models import (
    GroqLanguageModel,
    GroqSpeechRecognizer
)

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

        # Lightweight hosted inference
        if settings.ai_provider == "groq":

            speech_recognizer = GroqSpeechRecognizer(
                api_key=settings.groq_api_key
            )

            language_model = GroqLanguageModel(
                api_key=settings.groq_api_key
            )

        # Existing local inference
        elif settings.ai_provider == "local":

            if settings.ai_device == "cpu":

                speech_recognizer = CPUWhisperRecognizer(
                    model_path=settings.cpu_whisper_model_path
                )

                language_model = CPUQwenLanguageModel(
                    model_path=settings.cpu_qwen_model_path
                )

            elif settings.ai_device == "cuda":

                speech_recognizer = NepaliSpeechRecognizer()

                language_model = QwenLanguageModel()

            else:

                raise ValueError(
                    "Unsupported AI device."
                )

        else:

            raise ValueError(
                "Unsupported AI provider."
            )

        # Kala is shared by all real inference modes
        text_to_speech = KalaTextToSpeech()

        language_model.load()

        speech_recognizer.load()

        text_to_speech.initialize()

        # Warm up Kala
        text_to_speech.synthesize("नमस्ते।")

        return AgroSenseAssistant(
            speech_recognizer=speech_recognizer,
            language_model=language_model,
            text_to_speech=text_to_speech
        )

    raise ValueError(
        "Unsupported AI mode."
    )
