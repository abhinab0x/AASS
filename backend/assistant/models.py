from django.conf import settings
from django.db import models


class AssistantConversation(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="assistant_conversation"
    )

    name = models.CharField(
        max_length=80,
        blank=True,
        null=True
    )

    history = models.JSONField(
        default=list,
        blank=True
    )

    revision = models.PositiveIntegerField(
        default=0
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):

        return f"Assistant conversation {self.pk}"