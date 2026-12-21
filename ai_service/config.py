import os

from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class Settings:

    ai_mode: Literal["mock", "real"] = "mock"


def load_settings() -> Settings:

    mode = os.getenv(
        "AGROSENSE_AI_MODE",
        "mock"
    ).strip().lower()

    if mode not in ("mock", "real"):

        raise ValueError(
            "AGROSENSE_AI_MODE must be 'mock' or 'real'."
        )

    return Settings(ai_mode=mode)