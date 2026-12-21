import base64

from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import (
    FastAPI,
    File,
    Form,
    UploadFile,
    HTTPException
)

from pydantic import ValidationError

from schemas import (
    ChatRequest,
    ChatResponse,
    ConversationState,
    ChatMessage,
    VoiceResponse
)

from services.assistant import AgroSenseAssistant
from services.memory import ConversationMemory
from services.mock_language_model import DevelopmentLanguageModel

from services.mock_audio import (
    DevelopmentSpeechRecognizer,
    DevelopmentTextToSpeech
)


app = FastAPI(
    title="AgroSense AI Service",
    version="0.3.0"
)


MAX_AUDIO_SIZE = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {
    ".wav",
    ".mp3",
    ".m4a",
    ".webm",
    ".ogg",
    ".aac",
    ".mp4",
    ".3gp",
    ".caf"
}


# Initialize development components
assistant = AgroSenseAssistant(
    speech_recognizer=DevelopmentSpeechRecognizer(),
    language_model=DevelopmentLanguageModel(),
    text_to_speech=DevelopmentTextToSpeech()
)


def create_memory(
    conversation: ConversationState
) -> ConversationMemory:

    return ConversationMemory(
        name=conversation.name,
        history=[
            message.model_dump()
            for message in conversation.history
        ]
    )


def create_conversation_state(
    memory: ConversationMemory
) -> ConversationState:

    return ConversationState(
        name=memory.name,
        history=[
            ChatMessage(**message)
            for message in memory.recent_messages()
        ]
    )


@app.get("/health")
def health_check():

    return {
        "status": "ok",
        "service": "AgroSense AI",
        "models_loaded": False,
        "mode": "mock"
    }


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    memory = create_memory(
        request.conversation
    )

    reply = assistant.chat(
        question=request.question,
        memory=memory
    )

    mode = (
        "identity"
        if reply.source == "identity"
        else "mock"
    )

    return ChatResponse(
        answer=reply.answer,
        mode=mode,
        conversation=create_conversation_state(memory)
    )


@app.post("/voice", response_model=VoiceResponse)
def voice(
    audio: UploadFile = File(...),
    conversation: str = Form("{}")
):

    try:

        # Validate uploaded file extension
        extension = Path(
            audio.filename or ""
        ).suffix.lower()

        if extension not in ALLOWED_EXTENSIONS:

            raise HTTPException(
                status_code=415,
                detail="Unsupported audio file extension."
            )

        # Read uploaded audio
        audio_content = audio.file.read(
            MAX_AUDIO_SIZE + 1
        )

        if not audio_content:

            raise HTTPException(
                status_code=400,
                detail="Audio file is empty."
            )

        if len(audio_content) > MAX_AUDIO_SIZE:

            raise HTTPException(
                status_code=413,
                detail="Audio must not exceed 5 MB."
            )

        # Validate conversation state
        try:

            state = ConversationState.model_validate_json(
                conversation
            )

        except ValidationError:

            raise HTTPException(
                status_code=422,
                detail="Invalid conversation data."
            )

        memory = create_memory(state)

        # Create temporary audio file
        with TemporaryDirectory() as temp_dir:

            audio_path = (
                Path(temp_dir) / f"question{extension}"
            )

            audio_path.write_bytes(audio_content)

            # Execute complete voice workflow
            reply = assistant.voice(
                audio_path,
                memory
            )

        # Convert response audio to Base64
        encoded_audio = None

        if reply.audio is not None:

            encoded_audio = base64.b64encode(
                reply.audio
            ).decode("ascii")

        return VoiceResponse(
            question=reply.question,
            answer=reply.answer,
            mode=(
                "identity"
                if reply.source == "identity"
                else "mock"
            ),
            transcription_mode="mock",
            conversation=create_conversation_state(memory),
            audio_base64=encoded_audio,
            audio_mime_type=(
                "audio/wav" if encoded_audio else None
            ),
            audio_kind=(
                "test_tone" if encoded_audio else None
            ),
            audio_failed=reply.audio_failed
        )

    finally:

        audio.file.close()