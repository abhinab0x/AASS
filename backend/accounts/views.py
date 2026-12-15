from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import LogoutSerializer

from .serializers import (
    RegisterSerializer,
    UserProfileSerializer,
    PhoneLoginSerializer,
)

from .throttles import (
    LoginRateThrottle,
    RegisterRateThrottle,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    throttle_classes = [RegisterRateThrottle]


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class PhoneLoginView(generics.GenericAPIView):
    serializer_class = PhoneLoginSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [LoginRateThrottle]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        return Response(
            serializer.validated_data,
            status=status.HTTP_200_OK
        )

    def get_authenticate_header(self, request):
        return 'Bearer'


class UsernameLoginView(TokenObtainPairView):
    throttle_classes = [LoginRateThrottle]



class LogoutView(generics.GenericAPIView):

    serializer_class = LogoutSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):

        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {
                'message': 'Successfully logged out.'
            },
            status=status.HTTP_200_OK
        )