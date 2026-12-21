KALA_SPEAKER = "kala"
KALA_SPEED = 0.95


class KalaTextToSpeech:

    def __init__(self):

        self.engine = None

    @property
    def is_initialized(self) -> bool:

        return self.engine is not None

    def initialize(self) -> None:

        # Prevent repeated initialization
        if self.is_initialized:
            return

        # Import Kala only when required
        try:
            import kala_tts

        except ImportError as error:

            raise RuntimeError(
                "Kala text-to-speech dependency is not installed."
            ) from error

        self.engine = kala_tts

    def synthesize(self, text: str) -> bytes:

        # Check whether Kala is initialized
        if not self.is_initialized:

            raise RuntimeError(
                "Kala text-to-speech has not been initialized."
            )

        text = text.strip()

        # Prevent empty speech generation
        if not text:

            raise ValueError(
                "Text cannot be empty."
            )

        # Generate Nepali speech
        wav_bytes = self.engine.synthesize(
            text,
            speaker=KALA_SPEAKER,
            speed=KALA_SPEED
        )

        # Validate generated audio
        if not isinstance(wav_bytes, (bytes, bytearray)):

            raise RuntimeError(
                "Kala returned an invalid audio response."
            )

        if not wav_bytes:

            raise RuntimeError(
                "Kala returned empty audio."
            )

        return bytes(wav_bytes)