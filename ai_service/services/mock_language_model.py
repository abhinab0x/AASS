from services.language_model import QwenLanguageModel
from services.memory import ConversationMemory


class DevelopmentLanguageModel(QwenLanguageModel):

    def generate(
        self,
        question: str,
        memory: ConversationMemory
    ) -> str:

        return (
            "यो परीक्षण उत्तर हो। "
            f"तपाईंको प्रश्न प्राप्त भयो: {question}"
        )