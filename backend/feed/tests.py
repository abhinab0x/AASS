
from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Comment, Post, PostLike, SavedPost


User = get_user_model()


class FeedAPITests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        cls.farmer = User.objects.create_user(
            username="feed_farmer",
            password="TestPassword@123",
            role=User.Role.FARMER,
        )

        cls.other_farmer = User.objects.create_user(
            username="other_farmer",
            password="TestPassword@123",
            role=User.Role.FARMER,
        )

        cls.expert = User.objects.create_user(
            username="feed_expert",
            password="TestPassword@123",
            role=User.Role.EXPERT,
        )

        cls.supplier = User.objects.create_user(
            username="feed_supplier",
            password="TestPassword@123",
            role=User.Role.SUPPLIER,
        )

        cls.post = Post.objects.create(
            author=cls.farmer,
            content="My first agricultural post.",
            category=Post.Category.GENERAL,
            visibility=Post.Visibility.PUBLIC,
        )

        cls.community_post = Post.objects.create(
            author=cls.other_farmer,
            content="Private community discussion.",
            visibility=Post.Visibility.COMMUNITY,
        )

    def setUp(self):

        self.client.force_authenticate(
            user=self.farmer,
        )

        self.feed_url = reverse("feed:post-list")

        self.detail_url = reverse(
            "feed:post-detail",
            args=[self.post.pk],
        )

        self.like_url = reverse(
            "feed:post-like",
            args=[self.post.pk],
        )

        self.save_url = reverse(
            "feed:post-save",
            args=[self.post.pk],
        )

        self.comments_url = reverse(
            "feed:post-comments",
            args=[self.post.pk],
        )

        self.mine_url = reverse("feed:post-mine")
        self.saved_url = reverse("feed:post-saved")

    # ======================================
    # AUTHENTICATION
    # ======================================

    def test_unauthenticated_feed_is_rejected(self):

        self.client.force_authenticate(user=None)

        response = self.client.get(self.feed_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_valid_jwt_authentication(self):

        self.client.force_authenticate(user=None)

        token = RefreshToken.for_user(
            self.farmer,
        ).access_token

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}",
        )

        response = self.client.get(self.feed_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_invalid_jwt_is_rejected(self):

        self.client.force_authenticate(user=None)

        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer invalid-token",
        )

        response = self.client.get(self.feed_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    # ======================================
    # FEED RETRIEVAL
    # ======================================

    def test_feed_returns_public_posts(self):

        response = self.client.get(self.feed_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["results"][0]["id"],
            self.post.pk,
        )

    def test_post_detail(self):

        response = self.client.get(self.detail_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["content"],
            self.post.content,
        )

    def test_community_post_is_not_accessible(self):

        for action in [
            "detail",
            "like",
            "save",
            "comments",
        ]:

            url = reverse(
                f"feed:post-{action}",
                args=[self.community_post.pk],
            )

            method = (
                self.client.get
                if action in ["detail", "comments"]
                else self.client.post
            )

            response = method(url)

            self.assertEqual(
                response.status_code,
                status.HTTP_404_NOT_FOUND,
            )

    def test_author_private_information_is_hidden(self):

        response = self.client.get(self.detail_url)

        author = response.data["author"]

        self.assertEqual(
            set(author.keys()),
            {
                "id",
                "username",
                "displayName",
                "avatarUrl",
                "role",
                "location",
                "isVerified",
            },
        )

    def test_feed_pagination(self):

        Post.objects.bulk_create([
            Post(
                author=self.farmer,
                content=f"Pagination post {number}",
            )
            for number in range(15)
        ])

        response = self.client.get(self.feed_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 16)

        self.assertEqual(
            len(response.data["results"]),
            10,
        )

        self.assertIsNotNone(response.data["next"])

        second_page = self.client.get(
            self.feed_url,
            {"page": 2},
        )

        self.assertEqual(
            len(second_page.data["results"]),
            6,
        )

        self.assertIsNone(second_page.data["next"])

    # ======================================
    # POST CREATION
    # ======================================

    def test_create_post(self):

        response = self.client.post(
            self.feed_url,
            {"content": "A new farm update."},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        post = Post.objects.get(
            pk=response.data["id"],
        )

        self.assertEqual(post.author, self.farmer)

        self.assertEqual(
            post.visibility,
            Post.Visibility.PUBLIC,
        )

    def test_create_post_cannot_spoof_author(self):

        response = self.client.post(
            self.feed_url,
            {
                "content": "Author security test.",
                "author": self.other_farmer.pk,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        post = Post.objects.get(
            pk=response.data["id"],
        )

        self.assertEqual(post.author, self.farmer)

    def test_empty_post_is_rejected(self):

        response = self.client.post(
            self.feed_url,
            {"content": "   "},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_long_post_is_rejected(self):

        response = self.client.post(
            self.feed_url,
            {"content": "a" * 5001},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_farmer_cannot_publish_specialized_posts(self):

        for category in [
            Post.Category.EXPERT_ADVICE,
            Post.Category.MARKET_UPDATE,
        ]:

            response = self.client.post(
                self.feed_url,
                {
                    "content": "Restricted category.",
                    "category": category,
                },
                format="json",
            )

            self.assertEqual(
                response.status_code,
                status.HTTP_400_BAD_REQUEST,
            )

    def test_expert_can_publish_expert_advice(self):

        self.client.force_authenticate(
            user=self.expert,
        )

        response = self.client.post(
            self.feed_url,
            {
                "content": "Improve soil organic matter.",
                "category": Post.Category.EXPERT_ADVICE,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_supplier_can_publish_market_update(self):

        self.client.force_authenticate(
            user=self.supplier,
        )

        response = self.client.post(
            self.feed_url,
            {
                "content": "New seeds are available.",
                "category": Post.Category.MARKET_UPDATE,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_community_post_creation_is_rejected(self):

        response = self.client.post(
            self.feed_url,
            {
                "content": "Community content.",
                "visibility": Post.Visibility.COMMUNITY,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # ======================================
    # POST EDITING AND DELETION
    # ======================================

    def test_author_can_edit_own_post(self):

        response = self.client.patch(
            self.detail_url,
            {"content": "Updated agricultural post."},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.post.refresh_from_db()

        self.assertEqual(
            self.post.content,
            "Updated agricultural post.",
        )

    def test_other_user_cannot_edit_post(self):

        self.client.force_authenticate(
            user=self.other_farmer,
        )

        response = self.client.patch(
            self.detail_url,
            {"content": "Unauthorized edit."},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.post.refresh_from_db()

        self.assertEqual(
            self.post.content,
            "My first agricultural post.",
        )

    def test_author_can_delete_own_post(self):

        response = self.client.delete(
            self.detail_url,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

        self.assertFalse(
            Post.objects.filter(
                pk=self.post.pk,
            ).exists()
        )

    def test_other_user_cannot_delete_post(self):

        self.client.force_authenticate(
            user=self.other_farmer,
        )

        response = self.client.delete(
            self.detail_url,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        self.assertTrue(
            Post.objects.filter(
                pk=self.post.pk,
            ).exists()
        )

    # ======================================
    # LIKES
    # ======================================

    def test_user_can_like_post(self):

        response = self.client.post(self.like_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertTrue(
            response.data["engagement"]["isLiked"],
        )

        self.assertEqual(
            response.data["engagement"]["likesCount"],
            1,
        )

        self.assertTrue(
            PostLike.objects.filter(
                post=self.post,
                user=self.farmer,
            ).exists()
        )

    def test_duplicate_like_is_prevented(self):

        self.client.post(self.like_url)

        response = self.client.post(self.like_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            PostLike.objects.filter(
                post=self.post,
                user=self.farmer,
            ).count(),
            1,
        )

    def test_user_can_unlike_post(self):

        self.client.post(self.like_url)

        response = self.client.delete(self.like_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertFalse(
            response.data["engagement"]["isLiked"],
        )

        self.assertEqual(
            response.data["engagement"]["likesCount"],
            0,
        )

        self.assertFalse(
            PostLike.objects.filter(
                post=self.post,
                user=self.farmer,
            ).exists()
        )

    def test_like_state_is_user_specific(self):

        self.client.post(self.like_url)

        self.client.force_authenticate(
            user=self.other_farmer,
        )

        response = self.client.get(self.detail_url)

        self.assertEqual(
            response.data["engagement"]["likesCount"],
            1,
        )

        self.assertFalse(
            response.data["engagement"]["isLiked"],
        )

    # ======================================
    # COMMENTS
    # ======================================

    def test_user_can_create_comment(self):

        self.client.force_authenticate(
            user=self.other_farmer,
        )

        response = self.client.post(
            self.comments_url,
            {"content": "Great farming update!"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        comment = Comment.objects.get(
            pk=response.data["id"],
        )

        self.assertEqual(
            comment.author,
            self.other_farmer,
        )

        self.assertEqual(comment.post, self.post)

        detail = self.client.get(self.detail_url)

        self.assertEqual(
            detail.data["engagement"]["commentsCount"],
            1,
        )

    def test_empty_comment_is_rejected(self):

        response = self.client.post(
            self.comments_url,
            {"content": "   "},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_long_comment_is_rejected(self):

        response = self.client.post(
            self.comments_url,
            {"content": "a" * 2001},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_list_comments(self):

        Comment.objects.create(
            post=self.post,
            author=self.other_farmer,
            content="First comment.",
        )

        response = self.client.get(
            self.comments_url,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

        self.assertEqual(
            response.data["results"][0]["content"],
            "First comment.",
        )

    # ======================================
    # SAVED POSTS AND MY POSTS
    # ======================================

    def test_user_can_save_post(self):

        response = self.client.post(self.save_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertTrue(
            response.data["engagement"]["isSaved"],
        )

        self.assertTrue(
            SavedPost.objects.filter(
                post=self.post,
                user=self.farmer,
            ).exists()
        )

    def test_duplicate_save_is_prevented(self):

        self.client.post(self.save_url)
        self.client.post(self.save_url)

        self.assertEqual(
            SavedPost.objects.filter(
                post=self.post,
                user=self.farmer,
            ).count(),
            1,
        )

    def test_user_can_unsave_post(self):

        self.client.post(self.save_url)

        response = self.client.delete(self.save_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertFalse(
            response.data["engagement"]["isSaved"],
        )

        self.assertFalse(
            SavedPost.objects.filter(
                post=self.post,
                user=self.farmer,
            ).exists()
        )

    def test_saved_and_my_posts_are_user_specific(self):

        SavedPost.objects.create(
            post=self.post,
            user=self.farmer,
        )

        response = self.client.get(self.saved_url)

        self.assertEqual(response.data["count"], 1)

        response = self.client.get(self.mine_url)

        self.assertEqual(response.data["count"], 1)

        self.client.force_authenticate(
            user=self.other_farmer,
        )

        response = self.client.get(self.saved_url)

        self.assertEqual(response.data["count"], 0)

        response = self.client.get(self.mine_url)

        self.assertEqual(response.data["count"], 0)
