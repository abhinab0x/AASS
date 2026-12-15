from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase


User = get_user_model()


class AuthenticationTests(APITestCase):

    def setUp(self):
        self.register_url = reverse('register')
        self.login_url = reverse('token_obtain_pair')
        self.refresh_url = reverse('token_refresh')
        self.profile_url = reverse('user_profile')

        self.user_data = {
            'username': 'test_farmer',
            'email': 'farmer@example.com',
            'phone': '9841234567',
            'password': 'AgroTest@7294!',
            'password2': 'AgroTest@7294!',
        }

    def create_test_user(self):
        return User.objects.create_user(
            username=self.user_data['username'],
            email=self.user_data['email'],
            phone='+9779841234567',
            password=self.user_data['password'],
        )

    def login(self):
        return self.client.post(
            self.login_url,
            {
                'username': self.user_data['username'],
                'password': self.user_data['password'],
            },
            format='json'
        )

    def test_successful_registration(self):
        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        user = User.objects.get(username='test_farmer')

        self.assertEqual(user.role, User.Role.FARMER)
        self.assertEqual(user.phone, '+9779841234567')
        self.assertTrue(
            user.check_password(self.user_data['password'])
        )

        self.assertNotIn('password', response.data)
        self.assertNotIn('password2', response.data)

    def test_duplicate_username(self):
        self.create_test_user()

        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_password_mismatch(self):
        self.user_data['password2'] = 'DifferentPassword@123'

        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        self.assertIn('password2', response.data)

    def test_invalid_phone(self):
        self.user_data['phone'] = '12345'

        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

        self.assertIn('phone', response.data)

    def test_weak_password(self):
        self.user_data['password'] = '123'
        self.user_data['password2'] = '123'

        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_registration_without_email(self):
        self.user_data.pop('email')

        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

    def test_role_escalation_prevention(self):
        self.user_data['role'] = 'expert'

        response = self.client.post(
            self.register_url,
            self.user_data,
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        user = User.objects.get(username='test_farmer')
        self.assertEqual(user.role, User.Role.FARMER)

    def test_successful_login(self):
        self.create_test_user()

        response = self.login()

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_invalid_login(self):
        self.create_test_user()

        response = self.client.post(
            self.login_url,
            {
                'username': 'test_farmer',
                'password': 'WrongPassword',
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_unauthenticated_profile(self):
        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_authenticated_profile(self):
        user = self.create_test_user()

        login_response = self.login()
        access_token = login_response.data['access']

        self.client.credentials(
            HTTP_AUTHORIZATION=f'Bearer {access_token}'
        )

        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(response.data['id'], user.id)
        self.assertEqual(
            response.data['username'],
            user.username
        )

        self.assertNotIn('password', response.data)

    def test_token_refresh(self):
        self.create_test_user()

        login_response = self.login()

        response = self.client.post(
            self.refresh_url,
            {
                'refresh': login_response.data['refresh']
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn('access', response.data)

    def test_wrong_token_type(self):
        self.create_test_user()

        login_response = self.login()

        response = self.client.post(
            self.refresh_url,
            {
                'refresh': login_response.data['access']
            },
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )