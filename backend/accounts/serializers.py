from django.contrib.auth import get_user_model, authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.exceptions import TokenError

from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError

from .utils import normalize_phone


User = get_user_model()


class RegisterSerializer(serializers.ModelSerializer):

    email = serializers.EmailField(
        required=False,
        allow_blank=True
    )

    phone = serializers.CharField(
        required=True,
        max_length=20
    )

    password = serializers.CharField(
        write_only=True,
        required=True,
        trim_whitespace=False
    )

    password2 = serializers.CharField(
        write_only=True,
        required=True,
        trim_whitespace=False
    )

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'email',
            'phone',
            'role',
            'password',
            'password2',
        ]

        read_only_fields = ['id', 'role']

    def validate_phone(self, value):
        try:
            phone = normalize_phone(value)

        except ValueError as error:
            raise serializers.ValidationError(str(error))

        if User.objects.filter(phone=phone).exists():
            raise serializers.ValidationError(
                'An account with this phone number already exists.'
            )

        return phone

            

    def validate(self, attrs):

        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({
                'password2': 'Passwords do not match.'
            })

        user = User(
            username=attrs['username'],
            email=attrs.get('email', ''),
            phone=attrs['phone']
        )

        try:
            validate_password(attrs['password'], user=user)

        except ValidationError as error:
            raise serializers.ValidationError({
                'password': error.messages
            })

        return attrs

    def create(self, validated_data):

        validated_data.pop('password2')

        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            phone=validated_data['phone'],
            password=validated_data['password'],
            role=User.Role.FARMER,
        )

        return user


class UserProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'phone',
            'role',
            'date_joined',
        ]

        read_only_fields = fields



class PhoneLoginSerializer(serializers.Serializer):

    phone = serializers.CharField(max_length=20)

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, attrs):

        try:
            phone = normalize_phone(attrs['phone'])

        except ValueError as error:
            raise serializers.ValidationError({
                'phone': str(error)
            })

        password = attrs['password']

        username = (
            User.objects.filter(phone=phone)
            .values_list('username', flat=True)
            .first()
        )

        user = authenticate(
            request=self.context.get('request'),
            username=username or '',
            password=password
        )

        if username is None or user is None or not user.is_active:
            raise AuthenticationFailed(
                'Invalid phone number or password.'
            )

        refresh = RefreshToken.for_user(user)

        return {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
        }


class LogoutSerializer(serializers.Serializer):

    refresh = serializers.CharField(write_only=True)

    def validate_refresh(self, value):
        try:
            token = RefreshToken(value)
        except TokenError:
            raise serializers.ValidationError(
                'Invalid or expired refresh token.'
            )

        user = self.context['request'].user

        if str(token.get('user_id')) != str(user.pk):
            raise serializers.ValidationError(
                'Invalid refresh token.'
            )

        return value

    def save(self, **kwargs):
        try:
            token = RefreshToken(
                self.validated_data['refresh']
            )
            token.blacklist()

        except TokenError:
            raise serializers.ValidationError({
                'refresh': 'Invalid or expired refresh token.'
            })