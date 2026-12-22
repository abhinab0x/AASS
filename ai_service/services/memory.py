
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

        # Support common spoken Nepali variations
        filler = r"(?:\s+चाहि[ँं]?)?"

        name_prefix = (
            rf"(?:मेरो|मीरो|मिरो){filler}\s+नाम{filler}"
        )

        clarification = (
            "मैले तपाईंको नाम स्पष्ट बुझिनँ। "
            "कृपया नाम लेख्नुहोस् वा बिस्तारै फेरि भन्नुहोस्।"
        )

        # Recall the user's name
        if re.fullmatch(
            rf"{name_prefix}\s+के\s*(?:हो|थियो)",
            normalized
        ):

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

        # Detect a clear user introduction
        match = re.fullmatch(
            rf"{name_prefix}\s+([^।!?.,]{{1,80}}?)\s+हो",
            normalized
        )

        if match:

            name = match.group(1).strip()

            # Remove repeated trailing "हो"
            name = re.sub(
                r"(?:\s+हो)+$",
                "",
                name
            ).strip()

            if name in ("", "हो", "के", "थियो"):

                return clarification

            self.name = name

            return (
                f"नमस्ते {self.name}! "
                "म तपाईंलाई कसरी सहयोग गर्न सक्छु?"
            )

        # Handle unclear introductions where Whisper
        # joins the name and the final word "हो"
        if re.fullmatch(
            rf"{name_prefix}\s+[^।!?.,]{{1,80}}हो",
            normalized
        ):

            return clarification

        # All other questions are handled by the AI model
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
