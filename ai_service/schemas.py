from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class ChatRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=1000)


class ChatResponse(BaseModel):
    answer: str
    mode: Literal["mock", "ai"]