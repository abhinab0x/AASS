
import os

from pathlib import Path
from dataclasses import dataclass, field
from typing import Literal


BASE_DIR = Path(__file__).resolve().parent

MODELS_DIR = BASE_DIR / "models"


DEFAULT_CPU_WHISPER_PATH = (
    MODELS_DIR / "whisper-nepali-ct2"
)

DEFAULT_CPU_QWEN_PATH = (
    MODELS_DIR / "qwen3-4b-instruct-2507-q4_k_m.gguf"
)


@dataclass(frozen=True)
class Settings:

    ai_mode: Literal["mock", "real"] = "mock"

    ai_device: Literal["cuda", "cpu"] = "cuda"

    cpu_whisper_model_path: Path = (
        DEFAULT_CPU_WHISPER_PATH
    )

    cpu_qwen_model_path: Path = (
        DEFAULT_CPU_QWEN_PATH
    )

    ai_provider: Literal["local", "groq"] = "local"

    groq_api_key: str = field(
        default="",
        repr=False
    )


def load_model_path(
    variable_name: str,
    default_path: Path
) -> Path:

    value = os.getenv(
        variable_name,
        str(default_path)
    ).strip()

    if not value:

        raise ValueError(
            f"{variable_name} cannot be empty."
        )

    path = Path(value).expanduser()

    if not path.is_absolute():

        path = BASE_DIR / path

    return path


def load_settings() -> Settings:

    mode = os.getenv(
        "AGROSENSE_AI_MODE",
        "mock"
    ).strip().lower()

    if mode not in ("mock", "real"):

        raise ValueError(
            "AGROSENSE_AI_MODE must be 'mock' or 'real'."
        )

    device = os.getenv(
        "AGROSENSE_AI_DEVICE",
        "cuda"
    ).strip().lower()

    if device not in ("cuda", "cpu"):

        raise ValueError(
            "AGROSENSE_AI_DEVICE must be 'cuda' or 'cpu'."
        )

    provider = os.getenv(
        "AGROSENSE_AI_PROVIDER",
        "local"
    ).strip().lower()

    if provider not in ("local", "groq"):

        raise ValueError(
            "AGROSENSE_AI_PROVIDER must be 'local' or 'groq'."
        )

    groq_api_key = os.getenv(
        "GROQ_API_KEY",
        ""
    ).strip()

    if (
        mode == "real"
        and provider == "groq"
        and not groq_api_key
    ):

        raise ValueError(
            "GROQ_API_KEY is required for Groq mode."
        )

    whisper_path = load_model_path(
        "AGROSENSE_CPU_WHISPER_MODEL",
        DEFAULT_CPU_WHISPER_PATH
    )

    qwen_path = load_model_path(
        "AGROSENSE_CPU_QWEN_MODEL",
        DEFAULT_CPU_QWEN_PATH
    )

    return Settings(
        ai_mode=mode,
        ai_device=device,
        cpu_whisper_model_path=whisper_path,
        cpu_qwen_model_path=qwen_path,
        ai_provider=provider,
        groq_api_key=groq_api_key
    )
