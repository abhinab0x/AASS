from pathlib import Path


WHISPER_MODEL_ID = "Dragneel/whisper-medium-nepali-openslr"


class NepaliSpeechRecognizer:

    def __init__(self):

        self.transcriber = None

    @property
    def is_loaded(self) -> bool:

        return self.transcriber is not None

    def load(self) -> None:

        # Prevent repeated model loading
        if self.is_loaded:
            return

        # Import heavy dependencies only when needed
        try:
            import torch
            from transformers import pipeline

        except ImportError as error:

            raise RuntimeError(
                "Speech recognition dependencies are not installed."
            ) from error

        # Prevent accidental CPU model loading
        if not torch.cuda.is_available():

            raise RuntimeError(
                "CUDA GPU is required for this model configuration."
            )

        # Load fine-tuned Nepali Whisper
        self.transcriber = pipeline(
            "automatic-speech-recognition",
            model=WHISPER_MODEL_ID,
            device=0
        )

    def transcribe(
        self,
        audio_file: str | Path
    ) -> str:

        # Ensure model is ready
        if not self.is_loaded:

            raise RuntimeError(
                "Nepali Whisper model has not been loaded."
            )

        audio_path = Path(audio_file)

        # Validate audio file
        if not audio_path.is_file():

            raise FileNotFoundError(
                "Audio file was not found."
            )

        if audio_path.stat().st_size == 0:

            raise ValueError(
                "Audio file is empty."
            )

        # Recognize Nepali speech
        result = self.transcriber(
            str(audio_path)
        )

        return result["text"].strip()