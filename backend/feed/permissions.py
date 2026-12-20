
from rest_framework.permissions import BasePermission, SAFE_METHODS


# ==========================================
# POST OWNERSHIP PERMISSION
# ==========================================

class IsPostAuthorOrReadOnly(BasePermission):
    """
    Authenticated users can read accessible posts.

    Only the original author can update or delete
    their own post.
    """

    message = "You can only modify or delete your own posts."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
        )

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        return obj.author_id == request.user.pk


# ==========================================
# COMMENT OWNERSHIP PERMISSION
# ==========================================

class IsCommentAuthorOrReadOnly(BasePermission):
    """
    Authenticated users can read accessible comments.

    Only the original comment author can update
    or delete their comment.
    """

    message = "You can only modify or delete your own comments."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
        )

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        return obj.author_id == request.user.pk
