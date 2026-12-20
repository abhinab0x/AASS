from pathlib import Path
from uuid import uuid4

from django.conf import settings
from django.core.validators import MaxLengthValidator
from django.db import models


def post_image_upload_path(instance, filename):
    extension = Path(filename).suffix.lower()

    return (
        f"feed/posts/{instance.post_id}/"
        f"{uuid4().hex}{extension}"
    )


# ==========================================
# POST MODEL
# ==========================================

class Post(models.Model):

    class Category(models.TextChoices):
        GENERAL = "general", "General"
        FARM_UPDATE = "farm_update", "Farm update"
        QUESTION = "question", "Question"
        EXPERT_ADVICE = "expert_advice", "Expert advice"
        MARKET_UPDATE = "market_update", "Market update"

    class Visibility(models.TextChoices):
        PUBLIC = "public", "Public"
        COMMUNITY = "community", "Community"

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="feed_posts",
    )

    content = models.TextField(
        blank=True,
        validators=[
            MaxLengthValidator(5000),
        ],
    )

    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.GENERAL,
    )

    visibility = models.CharField(
        max_length=20,
        choices=Visibility.choices,
        default=Visibility.PUBLIC,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["-created_at", "-id"]

        indexes = [
            models.Index(
                fields=["-created_at", "-id"],
                name="feed_post_created_idx",
            ),
            models.Index(
                fields=["author", "-created_at"],
                name="feed_post_author_idx",
            ),
            models.Index(
                fields=["category", "-created_at"],
                name="feed_post_category_idx",
            ),
        ]

    def __str__(self):
        return f"Post {self.pk} by {self.author}"


# ==========================================
# POST MEDIA MODEL
# ==========================================

class PostMedia(models.Model):

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="media",
    )

    image = models.ImageField(
        upload_to=post_image_upload_path,
        width_field="width",
        height_field="height",
        max_length=255,
    )

    alt_text = models.CharField(
        max_length=255,
        blank=True,
    )

    width = models.PositiveIntegerField(
        null=True,
        blank=True,
        editable=False,
    )

    height = models.PositiveIntegerField(
        null=True,
        blank=True,
        editable=False,
    )

    position = models.PositiveSmallIntegerField(
        default=0,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["position", "id"]

    def __str__(self):
        return f"Media {self.pk} for post {self.post_id}"


# ==========================================
# POST LIKE MODEL
# ==========================================

class PostLike(models.Model):

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="likes",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="feed_likes",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["post", "user"],
                name="unique_feed_post_like",
            ),
        ]

    def __str__(self):
        return f"{self.user} liked post {self.post_id}"


# ==========================================
# COMMENT MODEL
# ==========================================

class Comment(models.Model):

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="comments",
    )

    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="feed_comments",
    )

    content = models.TextField(
        validators=[
            MaxLengthValidator(2000),
        ],
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["created_at", "id"]

        indexes = [
            models.Index(
                fields=["post", "created_at", "id"],
                name="feed_comment_post_idx",
            ),
        ]

    def __str__(self):
        return f"Comment {self.pk} by {self.author}"


# ==========================================
# SAVED POST MODEL
# ==========================================

class SavedPost(models.Model):

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="saved_entries",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="feed_saved_posts",
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-created_at", "-id"]

        constraints = [
            models.UniqueConstraint(
                fields=["post", "user"],
                name="unique_feed_saved_post",
            ),
        ]

    def __str__(self):
        return f"{self.user} saved post {self.post_id}"