import re


def clean_ai_answer(text: str) -> str:
    """Prepare AI-generated text for display and speech."""

    # Remove Markdown formatting
    text = text.replace("**", "")
    text = text.replace("__", "")
    text = text.replace("`", "")

    # Remove heading markers, bullets and numbering
    text = re.sub(
        r"(?m)^[ \t]*(?:#{1,6}|[-*•→]|[0-9०-९]+[.)])[ \t]+",
        "",
        text
    )

    # Remove common emojis
    text = re.sub(
        r"[\U0001F1E6-\U0001F1FF\U0001F300-\U0001FAFF]",
        "",
        text
    )

    # Remove unnecessary whitespace
    text = " ".join(text.split())

    return text.strip()