from pathlib import Path

from services.memory import ConversationMemory

from services.language_model import build_messages


class CPUQwenLanguageModel:

    def __init__(
        self,
        model_path: str | Path,
        cpu_threads: int = 2
    ):

        self.model_path = Path(model_path)

        self.cpu_threads = cpu_threads

        self.model = None

    @property
    def is_loaded(self) -> bool:

        return self.model is not None

    def load(self) -> None:

        # Prevent repeated model loading
        if self.is_loaded:

            return

        # Ensure the GGUF model exists locally
        if not self.model_path.is_file():

            raise FileNotFoundError(
                f"CPU Qwen model not found: "
                f"{self.model_path}"
            )

        # Import dependency only when needed
        try:

            from llama_cpp import Llama

        except ImportError as error:

            raise RuntimeError(
                "llama-cpp-python dependency is not installed."
            ) from error

        # Initialize quantized Qwen on CPU
        self.model = Llama(
            model_path=str(self.model_path),
            n_gpu_layers=0,
            n_ctx=4096,
            n_batch=128,
            n_threads=self.cpu_threads,
            n_threads_batch=self.cpu_threads,
            use_mmap=True,
            chat_format="chatml",
            verbose=False
        )

    def generate(
        self,
        question: str,
        memory: ConversationMemory
    ) -> str:

        # Ensure model has been loaded
        if not self.is_loaded:

            raise RuntimeError(
                "CPU Qwen model has not been loaded."
            )

        # Reuse existing prompts and conversation memory
        messages = build_messages(
            question,
            memory
        )

        # Generate a Nepali AI response
        response = self.model.create_chat_completion(
            messages=messages,
            max_tokens=256,
            temperature=0.7,
            top_p=0.8,
            top_k=20,
            min_p=0.0,
            repeat_penalty=1.12,
            stream=False
        )

        # Extract generated response
        try:

            answer = response["choices"][0]["message"]["content"]

        except (KeyError, IndexError, TypeError) as error:

            raise RuntimeError(
                "CPU Qwen returned an invalid response."
            ) from error

        # Validate generated answer
        if not isinstance(answer, str):

            raise RuntimeError(
                "CPU Qwen returned an invalid answer."
            )

        answer = answer.strip()

        if not answer:

            raise RuntimeError(
                "CPU Qwen returned an empty answer."
            )

        return answer