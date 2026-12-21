from services.prompts import SYSTEM_PROMPT
from services.memory import ConversationMemory


QWEN_MODEL_ID = "Qwen/Qwen3-4B-Instruct-2507"


def build_messages(
    question: str,
    memory: ConversationMemory
) -> list[dict[str, str]]:

    question = question.strip()

    if not question:
        raise ValueError("Question cannot be empty.")

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    # Include recent conversation history
    messages.extend(memory.recent_messages())

    # Include the current user question
    messages.append({
        "role": "user",
        "content": question
    })

    return messages