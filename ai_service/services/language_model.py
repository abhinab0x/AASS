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

    messages.extend(memory.recent_messages())

    messages.append({
        "role": "user",
        "content": question
    })

    return messages


class QwenLanguageModel:

    def __init__(self):

        self.tokenizer = None
        self.model = None
        self.torch = None


    @property
    def is_loaded(self) -> bool:

        return (
            self.tokenizer is not None
            and self.model is not None
            and self.torch is not None
        )


    def load(self) -> None:

        # Avoid loading the model more than once

        if self.is_loaded:
            return

        # Import heavy dependencies only when needed

        try:

            import torch

            from transformers import (
                AutoTokenizer,
                AutoModelForCausalLM
            )

        except ImportError as error:

            raise RuntimeError(
                "AI model dependencies are not installed."
            ) from error


        # Prevent accidental loading on low-memory CPU

        if not torch.cuda.is_available():

            raise RuntimeError(
                "CUDA GPU is required for this model configuration."
            )


        # Load Qwen tokenizer

        tokenizer = AutoTokenizer.from_pretrained(
            QWEN_MODEL_ID
        )


        # Load Qwen model

        model = AutoModelForCausalLM.from_pretrained(
            QWEN_MODEL_ID,
            dtype=torch.float16,
            device_map={"": 0}
        )

        model.eval()

        self.torch = torch
        self.tokenizer = tokenizer
        self.model = model


    def generate(
        self,
        question: str,
        memory: ConversationMemory
    ) -> str:

        if not self.is_loaded:

            raise RuntimeError(
                "Qwen model has not been loaded."
            )


        # Prepare system prompt and conversation

        messages = build_messages(
            question,
            memory
        )

        prompt = self.tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True
        )


        # Convert text to model input

        inputs = self.tokenizer(
            [prompt],
            return_tensors="pt"
        ).to(self.model.device)


        # Generate AI response using improved settings

        with self.torch.inference_mode():

            outputs = self.model.generate(
                **inputs,
                max_new_tokens=256,
                do_sample=True,
                temperature=0.7,
                top_p=0.8,
                top_k=20,
                repetition_penalty=1.12,
                no_repeat_ngram_size=5
            )


        # Extract only newly generated tokens

        response_ids = outputs[0][
            inputs.input_ids.shape[-1]:
        ]


        # Decode generated response

        answer = self.tokenizer.decode(
            response_ids,
            skip_special_tokens=True
        ).strip()

        return answer