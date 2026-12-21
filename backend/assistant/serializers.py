from pathlib import Path

from rest_framework import serializers


MAX_AUDIO_SIZE = 5 * 1024 * 1024

ALLOWED_AUDIO_EXTENSIONS = {
    ".wav",
    ".mp3",
    ".m4a",
    ".webm",
    ".ogg",
    ".aac",
    ".mp4",
    ".3gp",
    ".caf"
}


class AssistantChatSerializer(serializers.Serializer):

    question = serializers.CharField(
        max_length=1000,
        allow_blank=False,
        trim_whitespace=True
    )


class ConversationMessageSerializer(serializers.Serializer):

    role = serializers.ChoiceField(
        choices=["user", "assistant"]
    )

    content = serializers.CharField(
        max_length=5000
    )


class ConversationStateSerializer(serializers.Serializer):

    name = serializers.CharField(
        max_length=80,
        allow_null=True,
        allow_blank=True
    )

    history = ConversationMessageSerializer(
        many=True,
        max_length=6
    )


class AIChatResponseSerializer(serializers.Serializer):

    answer = serializers.CharField(
        max_length=5000
    )

    mode = serializers.ChoiceField(
        choices=["mock", "ai", "identity"]
    )

    conversation = ConversationStateSerializer()


class AssistantVoiceSerializer(serializers.Serializer):

    audio = serializers.FileField(
        allow_empty_file=False
    )

    def validate_audio(self, audio):

        extension = Path(
            audio.name
        ).suffix.lower()

        if extension not in ALLOWED_AUDIO_EXTENSIONS:

            raise serializers.ValidationError(
                "Unsupported audio file extension."
            )

        if audio.size > MAX_AUDIO_SIZE:

            raise serializers.ValidationError(
                "Audio must not exceed 5 MB."
            )

        return audio


class AIVoiceResponseSerializer(AIChatResponseSerializer):

    question = serializers.CharField(
        max_length=5000
    )

    transcription_mode = serializers.ChoiceField(
        choices=["mock", "whisper"]
    )

    audio_base64 = serializers.CharField(
        allow_null=True,
        max_length=12 * 1024 * 1024,
        trim_whitespace=False
    )

    audio_mime_type = serializers.ChoiceField(
        choices=["audio/wav"],
        allow_null=True
    )

    audio_kind = serializers.ChoiceField(
        choices=["test_tone", "speech"],
        allow_null=True
    )

    audio_failed = serializers.BooleanField()