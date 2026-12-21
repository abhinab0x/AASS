
from django.contrib import admin
from django.urls import path, include

from rest_framework_simplejwt.views import TokenRefreshView

from accounts.views import UsernameLoginView


urlpatterns = [

    # Django administration
    path(
        "admin/",
        admin.site.urls,
    ),

    # Account management
    path(
        "api/accounts/",
        include("accounts.urls"),
    ),

    # Social feed
    path(
        "api/feed/",
        include("feed.urls"),
    ),
        # AI assistant
    path(
        "api/assistant/",
        include("assistant.urls"),
    ),

    # JWT authentication
    path(
        "api/token/",
        UsernameLoginView.as_view(),
        name="token_obtain_pair",
    ),

    # JWT refresh
    path(
        "api/token/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh",
    ),
]
