import io
import math
import struct
import wave

from pathlib import Path

from services.speech_to_text import NepaliSpeechRecognizer
from services.text_to_speech import KalaTextToSpeech


class DevelopmentSpeechRecognizer(NepaliSpeechRecognizer):

    def transcribe(
        self,
        audio_file: str | Path
    ) -> str:

        # Fixed transcription for development testing
        return "धान खेती कसरी गर्ने?"


class DevelopmentTextToSpeech(KalaTextToSpeech):

    def synthesize(self, text: str) -> bytes:

        # Generate a short WAV test tone
        sample_rate = 16000
        duration = 0.5
        frequency = 440

        buffer = io.BytesIO()

        with wave.open(buffer, "wb") as wav:

            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(sample_rate)

            samples = b"".join(
                struct.pack(
                    "<h",
                    int(
                        2000 * math.sin(
                            2 * math.pi * frequency
                            * index / sample_rate
                        )
                    )
                )
                for index in range(
                    int(sample_rate * duration)
                )
            )

            wav.writeframes(samples)

        return buffer.getvalue()