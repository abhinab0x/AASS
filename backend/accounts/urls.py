from django.urls import path

from .views import (
    RegisterView,
    UserProfileView,
    PhoneLoginView,
    LogoutView,
)


urlpatterns = [
    path(
        'register/',
        RegisterView.as_view(),
        name='register'
    ),

    path(
        'login/',
        PhoneLoginView.as_view(),
        name='phone_login'
    ),

    path(
        'me/',
        UserProfileView.as_view(),
        name='user_profile'
    ),

    path(
        'logout/',
        LogoutView.as_view(),
        name='logout'
    ),
]