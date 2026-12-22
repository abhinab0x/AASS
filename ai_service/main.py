
import base64

from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Lock

from fastapi import (
    FastAPI,
    File,
    Form,
    UploadFile,
    HTTPException,
    Request
)

from fastapi.responses import JSONResponse

from pydantic import ValidationError

from config import load_settings

from schemas import (
    ChatRequest,
    ChatResponse,
    ConversationState,
    ChatMessage,
    VoiceResponse
)

from services.factory import create_assistant
from services.memory import ConversationMemory

from services.groq_models import (
    GroqServiceError,
    GROQ_AUDIO_EXTENSIONS
)


# ==========================================
# APPLICATION STARTUP AND SHUTDOWN
# ==========================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    settings = load_settings()

    app.state.settings = settings

    app.state.assistant = create_assistant(settings)

    app.state.inference_lock = Lock()

    print(
        f"AgroSense started in {settings.ai_mode} mode."
    )

    if settings.ai_mode == "real":

        print(
            f"AI provider: {settings.ai_provider}"
        )

    try:
        yield

    finally:

        app.state.assistant = None

        print("AgroSense AI Service stopped.")


app = FastAPI(
    title="AgroSense AI Service",
    version="0.4.0",
    lifespan=lifespan
)


# ==========================================
# GROQ API FAILURE HANDLING
# ==========================================

@app.exception_handler(GroqServiceError)
async def groq_error_handler(
    request: Request,
    error: GroqServiceError
):

    return JSONResponse(
        status_code=503,
        content={
            "detail": (
                "AI provider is temporarily unavailable."
            )
        }
    )


# ==========================================
# AUDIO CONFIGURATION
# ==========================================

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


# ==========================================
# CONVERSATION MEMORY
# ==========================================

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


# ==========================================
# HEALTH ENDPOINT
# ==========================================

@app.get("/health")
def health_check(request: Request):

    settings = request.app.state.settings

    assistant = request.app.state.assistant

    models_loaded = (
        settings.ai_mode == "real"
        and assistant.language_model.is_loaded
        and assistant.speech_recognizer.is_loaded
        and assistant.text_to_speech.is_initialized
    )

    return {
        "status": "ok",
        "service": "AgroSense AI",
        "models_loaded": bool(models_loaded),
        "mode": settings.ai_mode,
        "provider": (
            settings.ai_provider
            if settings.ai_mode == "real"
            else "mock"
        )
    }


# ==========================================
# TEXT CHAT ENDPOINT
# ==========================================

@app.post("/chat", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    request: Request
):

    assistant = request.app.state.assistant

    settings = request.app.state.settings

    memory = create_memory(
        payload.conversation
    )

    # Prevent simultaneous model inference
    with request.app.state.inference_lock:

        reply = assistant.chat(
            question=payload.question,
            memory=memory
        )

    if reply.source == "identity":

        mode = "identity"

    elif settings.ai_mode == "real":

        mode = "ai"

    else:

        mode = "mock"

    return ChatResponse(
        answer=reply.answer,
        mode=mode,
        conversation=create_conversation_state(
            memory
        )
    )


# ==========================================
# VOICE CHAT ENDPOINT
# ==========================================

@app.post("/voice", response_model=VoiceResponse)
def voice(
    request: Request,
    audio: UploadFile = File(...),
    conversation: str = Form("{}")
):

    assistant = request.app.state.assistant

    settings = request.app.state.settings

    try:

        # Determine file extension
        extension = Path(
            audio.filename or ""
        ).suffix.lower()

        # Select supported audio formats
        supported_extensions = ALLOWED_EXTENSIONS

        if (
            settings.ai_mode == "real"
            and settings.ai_provider == "groq"
        ):

            supported_extensions = (
                GROQ_AUDIO_EXTENSIONS
            )

        # Validate file extension
        if extension not in supported_extensions:

            raise HTTPException(
                status_code=415,
                detail="Unsupported audio file extension."
            )

        # Read and validate uploaded audio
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

        # Store uploaded audio temporarily
        with TemporaryDirectory() as temp_dir:

            audio_path = (
                Path(temp_dir) / f"question{extension}"
            )

            audio_path.write_bytes(audio_content)

            try:

                with request.app.state.inference_lock:

                    reply = assistant.voice(
                        audio_path,
                        memory
                    )

            except ValueError:

                raise HTTPException(
                    status_code=422,
                    detail="No usable speech was recognized."
                )

        # Encode generated WAV audio
        encoded_audio = None

        if reply.audio is not None:

            encoded_audio = base64.b64encode(
                reply.audio
            ).decode("ascii")

        is_real = settings.ai_mode == "real"

        # Determine response mode
        if reply.source == "identity":

            response_mode = "identity"

        else:

            response_mode = "ai" if is_real else "mock"

        # Determine audio kind
        audio_kind = None

        if encoded_audio:

            audio_kind = (
                "speech" if is_real else "test_tone"
            )

        # Return complete voice response
        return VoiceResponse(
            question=reply.question,
            answer=reply.answer,
            mode=response_mode,
            transcription_mode=(
                "whisper" if is_real else "mock"
            ),
            conversation=create_conversation_state(
                memory
            ),
            audio_base64=encoded_audio,
            audio_mime_type=(
                "audio/wav" if encoded_audio else None
            ),
            audio_kind=audio_kind,
            audio_failed=reply.audio_failed
        )

    finally:

        audio.file.close()
