
from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import Comment, Post, PostMedia


User = get_user_model()


# ==========================================
# PUBLIC POST AUTHOR SERIALIZER
# ==========================================

class PostAuthorSerializer(serializers.ModelSerializer):

    displayName = serializers.SerializerMethodField()
    avatarUrl = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    isVerified = serializers.SerializerMethodField()

    class Meta:
        model = User

        fields = [
            "id",
            "username",
            "displayName",
            "avatarUrl",
            "role",
            "location",
            "isVerified",
        ]

        read_only_fields = fields

    def get_displayName(self, obj):
        full_name = obj.get_full_name().strip()

        return full_name or obj.username

    def get_avatarUrl(self, obj):
        # Profile image support will be added later.
        return None

    def get_location(self, obj):
        # Public profile location is not implemented yet.
        return None

    def get_isVerified(self, obj):
        # Account verification requires a separate workflow.
        return False


# ==========================================
# POST MEDIA SERIALIZER
# ==========================================

class PostMediaSerializer(serializers.ModelSerializer):

    type = serializers.SerializerMethodField()
    url = serializers.SerializerMethodField()

    altText = serializers.CharField(
        source="alt_text",
        read_only=True,
    )

    class Meta:
        model = PostMedia

        fields = [
            "id",
            "type",
            "url",
            "altText",
            "width",
            "height",
        ]

        read_only_fields = fields

    def get_type(self, obj):
        return "image"

    def get_url(self, obj):
        if not obj.image:
            return ""

        url = obj.image.url

        request = self.context.get("request")

        if request is not None:
            return request.build_absolute_uri(url)

        return url

    def to_representation(self, instance):
        data = super().to_representation(instance)

        # Frontend dimensions are optional numbers,
        # rather than nullable numbers.
        if data.get("width") is None:
            data.pop("width", None)

        if data.get("height") is None:
            data.pop("height", None)

        return data


# ==========================================
# POST ENGAGEMENT SERIALIZER
# ==========================================

class PostEngagementSerializer(serializers.Serializer):

    likesCount = serializers.SerializerMethodField()
    commentsCount = serializers.SerializerMethodField()
    sharesCount = serializers.SerializerMethodField()
    isLiked = serializers.SerializerMethodField()
    isSaved = serializers.SerializerMethodField()

    def get_likesCount(self, obj):
        if hasattr(obj, "likes_count"):
            return obj.likes_count

        return obj.likes.count()

    def get_commentsCount(self, obj):
        if hasattr(obj, "comments_count"):
            return obj.comments_count

        return obj.comments.count()

    def get_sharesCount(self, obj):
        # Share tracking is not implemented yet.
        return 0

    def get_isLiked(self, obj):
        request = self.context.get("request")

        if request is None:
            return False

        user = getattr(request, "user", None)

        if user is None or not user.is_authenticated:
            return False

        if hasattr(obj, "is_liked"):
            return obj.is_liked

        return obj.likes.filter(user=user).exists()

    def get_isSaved(self, obj):
        request = self.context.get("request")

        if request is None:
            return False

        user = getattr(request, "user", None)

        if user is None or not user.is_authenticated:
            return False

        if hasattr(obj, "is_saved"):
            return obj.is_saved

        return obj.saved_entries.filter(user=user).exists()


# ==========================================
# POST SERIALIZER
# ==========================================

class PostSerializer(serializers.ModelSerializer):

    author = PostAuthorSerializer(
        read_only=True,
    )

    media = PostMediaSerializer(
        many=True,
        read_only=True,
    )

    engagement = PostEngagementSerializer(
        source="*",
        read_only=True,
    )

    content = serializers.CharField(
        max_length=5000,
        allow_blank=False,
        trim_whitespace=True,
    )

    createdAt = serializers.DateTimeField(
        source="created_at",
        read_only=True,
    )

    updatedAt = serializers.DateTimeField(
        source="updated_at",
        read_only=True,
    )

    class Meta:
        model = Post

        fields = [
            "id",
            "author",
            "content",
            "category",
            "visibility",
            "media",
            "engagement",
            "createdAt",
            "updatedAt",
        ]

        read_only_fields = [
            "id",
            "author",
            "media",
            "engagement",
            "createdAt",
            "updatedAt",
        ]

    def validate_content(self, value):
        content = value.strip()

        if not content:
            raise serializers.ValidationError(
                "Post content cannot be empty."
            )

        return content

    def validate(self, attrs):
        request = self.context.get("request")
        user = getattr(request, "user", None)

        if user is None or not user.is_authenticated:
            raise serializers.ValidationError(
                "Authentication is required."
            )

        existing_category = (
            self.instance.category
            if self.instance is not None
            else Post.Category.GENERAL
        )

        existing_visibility = (
            self.instance.visibility
            if self.instance is not None
            else Post.Visibility.PUBLIC
        )

        category = attrs.get(
            "category",
            existing_category,
        )

        visibility = attrs.get(
            "visibility",
            existing_visibility,
        )

        errors = {}

        # Community membership and access controls
        # will be implemented in a later phase.
        if visibility != Post.Visibility.PUBLIC:
            errors["visibility"] = (
                "Only public posts are currently supported."
            )

        # Restrict specialized post categories.
        if (
            category == Post.Category.EXPERT_ADVICE
            and user.role != User.Role.EXPERT
        ):
            errors["category"] = (
                "Only agricultural experts can publish "
                "expert advice posts."
            )

        if (
            category == Post.Category.MARKET_UPDATE
            and user.role != User.Role.SUPPLIER
        ):
            errors["category"] = (
                "Only suppliers can publish market update posts."
            )

        if errors:
            raise serializers.ValidationError(errors)

        return attrs

    def create(self, validated_data):
        request = self.context["request"]

        # The authenticated user always owns the new post.
        validated_data["author"] = request.user

        return super().create(validated_data)


# ==========================================
# COMMENT SERIALIZER
# ==========================================

class CommentSerializer(serializers.ModelSerializer):

    postId = serializers.IntegerField(
        source="post_id",
        read_only=True,
    )

    author = PostAuthorSerializer(
        read_only=True,
    )

    content = serializers.CharField(
        max_length=2000,
        allow_blank=False,
        trim_whitespace=True,
    )

    createdAt = serializers.DateTimeField(
        source="created_at",
        read_only=True,
    )

    likesCount = serializers.SerializerMethodField()
    isLiked = serializers.SerializerMethodField()

    class Meta:
        model = Comment

        fields = [
            "id",
            "postId",
            "author",
            "content",
            "createdAt",
            "likesCount",
            "isLiked",
        ]

        read_only_fields = [
            "id",
            "postId",
            "author",
            "createdAt",
            "likesCount",
            "isLiked",
        ]

    def validate_content(self, value):
        content = value.strip()

        if not content:
            raise serializers.ValidationError(
                "Comment cannot be empty."
            )

        return content

    def get_likesCount(self, obj):
        # Comment likes are not implemented yet.
        return 0

    def get_isLiked(self, obj):
        return False

    def create(self, validated_data):
        request = self.context.get("request")
        user = getattr(request, "user", None)

        if user is None or not user.is_authenticated:
            raise serializers.ValidationError(
                "Authentication is required."
            )

        validated_data["author"] = user

        return super().create(validated_data)
