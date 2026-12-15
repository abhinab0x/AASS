import re

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework import serializers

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

        value = value.strip()

        if value.startswith('+977'):
            value = value[4:]

        if not re.fullmatch(r'9[678][0-9]{8}', value):
            raise serializers.ValidationError(
                'Enter a valid Nepalese mobile number.'
            )

        return '+977' + value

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