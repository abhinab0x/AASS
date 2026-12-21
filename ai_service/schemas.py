from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


class ChatMessage(BaseModel):

    role: Literal["user", "assistant"]

    content: str = Field(
        min_length=1,
        max_length=5000
    )


class ConversationState(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    name: str | None = Field(
        default=None,
        max_length=80
    )

    history: list[ChatMessage] = Field(
        default_factory=list,
        max_length=6
    )


class ChatRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    conversation: ConversationState = Field(
        default_factory=ConversationState
    )


class ChatResponse(BaseModel):

    answer: str

    mode: Literal["mock", "ai", "identity"]

    conversation: ConversationState


class VoiceResponse(ChatResponse):

    question: str

    transcription_mode: Literal["mock", "whisper"]

    audio_base64: str | None = None

    audio_mime_type: str | None = None

    audio_kind: Literal["test_tone", "speech"] | None = None

    audio_failed: bool = False