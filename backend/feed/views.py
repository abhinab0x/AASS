
from django.db.models import Count, Exists, OuterRef

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from rest_framework_simplejwt.authentication import JWTAuthentication

from .models import Comment, Post, PostLike, SavedPost
from .permissions import IsPostAuthorOrReadOnly
from .serializers import CommentSerializer, PostSerializer


# ==========================================
# FEED PAGINATION
# ==========================================

class FeedPagination(PageNumberPagination):

    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 50


# ==========================================
# COMMENT PAGINATION
# ==========================================

class CommentPagination(PageNumberPagination):

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


# ==========================================
# POST VIEWSET
# ==========================================

class PostViewSet(viewsets.ModelViewSet):

    serializer_class = PostSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    pagination_class = FeedPagination

    http_method_names = [
        "get",
        "post",
        "patch",
        "delete",
        "head",
        "options",
    ]

    # ======================================
    # PERMISSIONS
    # ======================================

    def get_permissions(self):

        if self.action in [
            "update",
            "partial_update",
            "destroy",
        ]:
            return [
                IsAuthenticated(),
                IsPostAuthorOrReadOnly(),
            ]

        return [IsAuthenticated()]

    # ======================================
    # OPTIMIZED POST QUERYSET
    # ======================================

    def get_queryset(self):

        user = self.request.user

        queryset = (
            Post.objects
            .filter(
                visibility=Post.Visibility.PUBLIC,
            )
            .select_related("author")
            .prefetch_related("media")
        )

        queryset = queryset.annotate(
            likes_count=Count(
                "likes",
                distinct=True,
            ),
            comments_count=Count(
                "comments",
                distinct=True,
            ),
        )

        if user.is_authenticated:

            queryset = queryset.annotate(
                is_liked=Exists(
                    PostLike.objects.filter(
                        post_id=OuterRef("pk"),
                        user_id=user.pk,
                    )
                ),
                is_saved=Exists(
                    SavedPost.objects.filter(
                        post_id=OuterRef("pk"),
                        user_id=user.pk,
                    )
                ),
            )

        return queryset.order_by(
            "-created_at",
            "-id",
        )

    # ======================================
    # CREATE POST
    # ======================================

    def perform_create(self, serializer):

        serializer.save(
            author=self.request.user,
        )

    # ======================================
    # FRESH POST RESPONSE
    # ======================================

    def get_fresh_post_response(self, post_id):

        post = self.get_queryset().get(
            pk=post_id,
        )

        serializer = self.get_serializer(post)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    # ======================================
    # LIKE / UNLIKE POST
    # ======================================

    @action(
        detail=True,
        methods=["post", "delete"],
        url_path="like",
    )
    def like(self, request, pk=None):

        post = self.get_object()

        if request.method == "POST":

            PostLike.objects.get_or_create(
                post=post,
                user=request.user,
            )

        else:

            PostLike.objects.filter(
                post=post,
                user=request.user,
            ).delete()

        return self.get_fresh_post_response(
            post.pk,
        )

    # ======================================
    # SAVE / UNSAVE POST
    # ======================================

    @action(
        detail=True,
        methods=["post", "delete"],
        url_path="save",
    )
    def save(self, request, pk=None):

        post = self.get_object()

        if request.method == "POST":

            SavedPost.objects.get_or_create(
                post=post,
                user=request.user,
            )

        else:

            SavedPost.objects.filter(
                post=post,
                user=request.user,
            ).delete()

        return self.get_fresh_post_response(
            post.pk,
        )

    # ======================================
    # LIST / CREATE COMMENTS
    # ======================================

    @action(
        detail=True,
        methods=["get", "post"],
        url_path="comments",
    )
    def comments(self, request, pk=None):

        post = self.get_object()

        if request.method == "GET":

            queryset = (
                Comment.objects
                .filter(post=post)
                .select_related("author")
                .order_by(
                    "created_at",
                    "id",
                )
            )

            paginator = CommentPagination()

            page = paginator.paginate_queryset(
                queryset,
                request,
                view=self,
            )

            serializer = CommentSerializer(
                page,
                many=True,
                context=self.get_serializer_context(),
            )

            return paginator.get_paginated_response(
                serializer.data,
            )

        serializer = CommentSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )

        serializer.is_valid(
            raise_exception=True,
        )

        serializer.save(
            post=post,
            author=request.user,
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )

    # ======================================
    # MY POSTS
    # ======================================

    @action(
        detail=False,
        methods=["get"],
        url_path="mine",
    )
    def mine(self, request):

        queryset = self.get_queryset().filter(
            author=request.user,
        )

        page = self.paginate_queryset(queryset)

        if page is not None:

            serializer = self.get_serializer(
                page,
                many=True,
            )

            return self.get_paginated_response(
                serializer.data,
            )

        serializer = self.get_serializer(
            queryset,
            many=True,
        )

        return Response(serializer.data)

    # ======================================
    # SAVED POSTS
    # ======================================

    @action(
        detail=False,
        methods=["get"],
        url_path="saved",
    )
    def saved(self, request):

        saved_post_ids = (
            SavedPost.objects
            .filter(user=request.user)
            .values("post_id")
        )

        queryset = self.get_queryset().filter(
            pk__in=saved_post_ids,
        )

        page = self.paginate_queryset(queryset)

        if page is not None:

            serializer = self.get_serializer(
                page,
                many=True,
            )

            return self.get_paginated_response(
                serializer.data,
            )

        serializer = self.get_serializer(
            queryset,
            many=True,
        )

        return Response(serializer.data)
