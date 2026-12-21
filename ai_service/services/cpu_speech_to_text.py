from pathlib import Path


class CPUWhisperRecognizer:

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

        # Ensure the converted model exists locally
        required_files = (
            "model.bin",
            "config.json",
            "tokenizer.json",
            "preprocessor_config.json"
        )

        for filename in required_files:

            file_path = self.model_path / filename

            if not file_path.is_file():

                raise FileNotFoundError(
                    f"CPU Whisper model file not found: "
                    f"{file_path}"
                )

        # Import dependencies only when needed
        try:

            from faster_whisper import WhisperModel

        except ImportError as error:

            raise RuntimeError(
                "Faster Whisper dependency is not installed."
            ) from error

        # Load the quantized model on CPU
        self.model = WhisperModel(
            str(self.model_path),
            device="cpu",
            compute_type="int8",
            cpu_threads=self.cpu_threads,
            num_workers=1,
            local_files_only=True
        )

    def transcribe(
        self,
        audio_file: str | Path
    ) -> str:

        # Ensure the model has been loaded
        if not self.is_loaded:

            raise RuntimeError(
                "CPU Whisper model has not been loaded."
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
        segments, _ = self.model.transcribe(
            str(audio_path),
            language="ne",
            task="transcribe",
            beam_size=3,
            condition_on_previous_text=False
        )

        # Combine recognized speech segments
        parts = []

        for segment in segments:

            text = segment.text.strip()

            if text:

                parts.append(text)

        return " ".join(parts)