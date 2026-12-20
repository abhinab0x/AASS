from django.contrib import admin
from django.db.models import Count

from .models import (
    Post,
    PostMedia,
    PostLike,
    Comment,
    SavedPost,
)


# ==========================================
# POST MEDIA INLINE
# ==========================================

class PostMediaInline(admin.TabularInline):
    model = PostMedia
    extra = 0

    fields = (
        "image",
        "alt_text",
        "position",
        "width",
        "height",
    )

    readonly_fields = (
        "width",
        "height",
    )


# ==========================================
# POST ADMIN
# ==========================================

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "author",
        "content_preview",
        "category",
        "visibility",
        "likes_count",
        "comments_count",
        "created_at",
    )

    list_filter = (
        "category",
        "visibility",
        "created_at",
    )

    search_fields = (
        "content",
        "author__username",
        "author__first_name",
        "author__last_name",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    raw_id_fields = (
        "author",
    )

    ordering = (
        "-created_at",
        "-id",
    )

    list_per_page = 25

    date_hierarchy = "created_at"

    inlines = [
        PostMediaInline,
    ]

    fieldsets = (
        (
            "Post information",
            {
                "fields": (
                    "author",
                    "content",
                    "category",
                    "visibility",
                ),
            },
        ),
        (
            "Timestamps",
            {
                "fields": (
                    "created_at",
                    "updated_at",
                ),
            },
        ),
    )

    def get_queryset(self, request):
        queryset = super().get_queryset(request)

        return queryset.select_related(
            "author"
        ).annotate(
            total_likes=Count(
                "likes",
                distinct=True,
            ),
            total_comments=Count(
                "comments",
                distinct=True,
            ),
        )

    @admin.display(description="Content")
    def content_preview(self, obj):
        if not obj.content:
            return "[Media post]"

        if len(obj.content) > 70:
            return f"{obj.content[:70]}..."

        return obj.content

    @admin.display(
        description="Likes",
        ordering="total_likes",
    )
    def likes_count(self, obj):
        return obj.total_likes

    @admin.display(
        description="Comments",
        ordering="total_comments",
    )
    def comments_count(self, obj):
        return obj.total_comments


# ==========================================
# POST MEDIA ADMIN
# ==========================================

@admin.register(PostMedia)
class PostMediaAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "post",
        "position",
        "width",
        "height",
        "created_at",
    )

    search_fields = (
        "alt_text",
        "post__content",
        "post__author__username",
    )

    readonly_fields = (
        "width",
        "height",
        "created_at",
    )

    raw_id_fields = (
        "post",
    )

    list_select_related = (
        "post",
        "post__author",
    )

    list_per_page = 25


# ==========================================
# POST LIKE ADMIN
# ==========================================

@admin.register(PostLike)
class PostLikeAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "user",
        "post",
        "created_at",
    )

    search_fields = (
        "user__username",
        "post__content",
    )

    readonly_fields = (
        "created_at",
    )

    raw_id_fields = (
        "user",
        "post",
    )

    list_select_related = (
        "user",
        "post",
        "post__author",
    )

    ordering = (
        "-created_at",
    )

    list_per_page = 25


# ==========================================
# COMMENT ADMIN
# ==========================================

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "author",
        "post",
        "content_preview",
        "created_at",
    )

    search_fields = (
        "content",
        "author__username",
        "post__content",
    )

    list_filter = (
        "created_at",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )

    raw_id_fields = (
        "author",
        "post",
    )

    list_select_related = (
        "author",
        "post",
        "post__author",
    )

    ordering = (
        "-created_at",
    )

    list_per_page = 25

    @admin.display(description="Comment")
    def content_preview(self, obj):
        if len(obj.content) > 70:
            return f"{obj.content[:70]}..."

        return obj.content


# ==========================================
# SAVED POST ADMIN
# ==========================================

@admin.register(SavedPost)
class SavedPostAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "user",
        "post",
        "created_at",
    )

    search_fields = (
        "user__username",
        "post__content",
    )

    readonly_fields = (
        "created_at",
    )

    raw_id_fields = (
        "user",
        "post",
    )

    list_select_related = (
        "user",
        "post",
        "post__author",
    )

    list_per_page = 25