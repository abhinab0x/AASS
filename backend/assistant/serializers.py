from rest_framework import serializers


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