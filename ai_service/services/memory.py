import re
from dataclasses import dataclass, field


@dataclass
class ConversationMemory:

    name: str | None = None

    history: list[dict[str, str]] = field(
        default_factory=list
    )

    def handle_identity_question(
        self, question: str
    ) -> str | None:

        normalized = " ".join(
            question.strip().rstrip("।!? .").split()
        )

        # Remember the user's name
        if normalized in [
            "मेरो नाम के हो",
            "मेरो नाम के थियो"
        ]:
            if self.name:
                return f"तपाईंको नाम {self.name} हो।"

            return "तपाईंले आफ्नो नाम बताउनुभएको छैन।"

        # Assistant's own identity
        if normalized in [
            "तपाईंको नाम के हो",
            "तपाइँको नाम के हो",
            "तपाईँको नाम के हो",
            "तिम्रो नाम के हो"
        ]:
            return "मेरो नाम एग्रोसेन्स हो।"

        # Detect a simple user introduction
        match = re.fullmatch(
            r"मेरो नाम\s+([^।!?.,]{1,80}?)\s+हो",
            normalized
        )

        if match:
            self.name = match.group(1).strip()

            return (
                f"नमस्ते {self.name}! "
                "म तपाईंलाई कसरी सहयोग गर्न सक्छु?"
            )

        return None

    def add_exchange(
        self, question: str, answer: str
    ) -> None:

        self.history.append({
            "role": "user",
            "content": question
        })

        self.history.append({
            "role": "assistant",
            "content": answer
        })

        # Keep the latest six messages
        self.history = self.history[-6:]

    def recent_messages(self) -> list[dict[str, str]]:

        return [
            message.copy()
            for message in self.history
        ]