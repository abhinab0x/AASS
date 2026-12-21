import logging

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from services.memory import ConversationMemory
from services.language_model import QwenLanguageModel
from services.speech_to_text import NepaliSpeechRecognizer
from services.text_to_speech import KalaTextToSpeech
from utils.text_cleaner import clean_ai_answer


logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class AssistantReply:

    question: str
    answer: str
    source: Literal["identity", "ai"]
    audio: bytes | None = None
    audio_failed: bool = False


class AgroSenseAssistant:

    def __init__(
        self,
        speech_recognizer: NepaliSpeechRecognizer,
        language_model: QwenLanguageModel,
        text_to_speech: KalaTextToSpeech
    ):

        self.speech_recognizer = speech_recognizer
        self.language_model = language_model
        self.text_to_speech = text_to_speech

    def chat(
        self,
        question: str,
        memory: ConversationMemory,
        include_audio: bool = False
    ) -> AssistantReply:

        question = question.strip()

        if not question:

            raise ValueError(
                "Question cannot be empty."
            )

        # Handle introductions and identity questions
        answer = memory.handle_identity_question(
            question
        )

        if answer is not None:

            source = "identity"

        else:

            # Generate a general AI response
            answer = self.language_model.generate(
                question,
                memory
            )

            source = "ai"

        # Clean the generated response
        answer = clean_ai_answer(answer)

        if not answer:

            raise RuntimeError(
                "Assistant returned an empty answer."
            )

        # Save the conversation
        memory.add_exchange(
            question,
            answer
        )

        audio = None
        audio_failed = False

        # Generate speech if requested
        if include_audio:

            try:

                audio = self.text_to_speech.synthesize(
                    answer
                )

            except Exception as error:

                audio_failed = True

                logger.warning(
                    "Speech synthesis failed: %s",
                    type(error).__name__
                )

        # Return the final response
        return AssistantReply(
            question=question,
            answer=answer,
            source=source,
            audio=audio,
            audio_failed=audio_failed
        )

    def voice(
        self,
        audio_file: str | Path,
        memory: ConversationMemory
    ) -> AssistantReply:

        # Recognize the spoken question
        question = self.speech_recognizer.transcribe(
            audio_file
        )

        if not question.strip():

            raise ValueError(
                "No speech was recognized."
            )

        # Generate answer with Nepali audio
        return self.chat(
            question,
            memory,
            include_audio=True
        )