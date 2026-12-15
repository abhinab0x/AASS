from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase
from django.core.cache import cache


User = get_user_model()


class AuthenticationTests(APITestCase):

    def setUp(self):
        cache.clear()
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

    def test_phone_login_success(self):
        self.create_test_user()

        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9841234567',
                'password': self.user_data['password'],
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_phone_login_with_country_code(self):
        self.create_test_user()

        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '+9779841234567',
                'password': self.user_data['password'],
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)

    def test_phone_login_wrong_password(self):
        self.create_test_user()

        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9841234567',
                'password': 'WrongPassword123!',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 401)

    def test_phone_login_unknown_number(self):
        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9800000000',
                'password': 'UnknownPassword123!',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 401)

    def test_phone_login_invalid_number(self):
        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '12345',
                'password': 'TestPassword123!',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_phone_login_missing_phone(self):
        response = self.client.post(
            reverse('phone_login'),
            {
                'password': 'TestPassword123!',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_phone_login_missing_password(self):
        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9841234567',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_phone_login_inactive_user(self):
        user = self.create_test_user()
        user.is_active = False
        user.save(update_fields=['is_active'])

        response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9841234567',
                'password': self.user_data['password'],
            },
            format='json'
        )

        self.assertEqual(response.status_code, 401)

    def test_duplicate_phone_registration(self):
        self.create_test_user()

        data = self.user_data.copy()
        data['username'] = 'another_farmer'
        data['email'] = 'another@example.com'

        response = self.client.post(
            reverse('register'),
            data,
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone', response.data)

    def test_duplicate_phone_country_code(self):
        self.create_test_user()

        data = self.user_data.copy()
        data['username'] = 'second_farmer'
        data['email'] = 'second@example.com'
        data['phone'] = '+9779841234567'

        response = self.client.post(
            reverse('register'),
            data,
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('phone', response.data)

    def test_phone_login_access_profile(self):
        user = self.create_test_user()

        login_response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9841234567',
                'password': self.user_data['password'],
            },
            format='json'
        )

        self.assertEqual(login_response.status_code, 200)

        access_token = login_response.data['access']

        self.client.credentials(
            HTTP_AUTHORIZATION=f'Bearer {access_token}'
        )

        response = self.client.get(
            reverse('user_profile')
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], user.id)

    def test_phone_login_token_refresh(self):
        self.create_test_user()

        login_response = self.client.post(
            reverse('phone_login'),
            {
                'phone': '9841234567',
                'password': self.user_data['password'],
            },
            format='json'
        )

        self.assertEqual(login_response.status_code, 200)

        response = self.client.post(
            reverse('token_refresh'),
            {
                'refresh': login_response.data['refresh'],
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)

    def test_phone_login_rate_limit(self):
        self.create_test_user()

        data = {
            'phone': '9841234567',
            'password': 'WrongPassword123!',
        }

        for _ in range(5):
            response = self.client.post(
                reverse('phone_login'),
                data,
                format='json'
            )
            self.assertEqual(response.status_code, 401)

        response = self.client.post(
            reverse('phone_login'),
            data,
            format='json'
        )

        self.assertEqual(response.status_code, 429)

    def test_shared_login_rate_limit(self):
        data = {
            'phone': '9800000000',
            'password': 'WrongPassword123!',
        }

        for _ in range(5):
            response = self.client.post(
                reverse('phone_login'),
                data,
                format='json'
            )
            self.assertEqual(response.status_code, 401)

        response = self.client.post(
            reverse('token_obtain_pair'),
            {
                'username': 'unknown_user',
                'password': 'WrongPassword123!',
            },
            format='json'
        )

        self.assertEqual(response.status_code, 429)

    def test_registration_rate_limit(self):
        for _ in range(3):
            response = self.client.post(
                reverse('register'),
                {},
                format='json'
            )
            self.assertEqual(response.status_code, 400)

        response = self.client.post(
            reverse('register'),
            {},
            format='json'
        )

        self.assertEqual(response.status_code, 429)


    def test_successful_logout(self):
        self.create_test_user()

        login = self.login()

        self.assertEqual(login.status_code, 200)

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}"
        )

        response = self.client.post(
            reverse('logout'),
            {'refresh': login.data['refresh']},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

    def test_logout_without_authentication(self):
        response = self.client.post(
            reverse('logout'),
            {'refresh': 'invalid-token'},
            format='json'
        )

        self.assertEqual(response.status_code, 401)

    def test_logout_invalid_refresh_token(self):
        self.create_test_user()
        login = self.login()

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}"
        )

        response = self.client.post(
            reverse('logout'),
            {'refresh': 'invalid-token'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_blacklisted_token_cannot_refresh(self):
        self.create_test_user()
        login = self.login()

        refresh = login.data['refresh']

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login.data['access']}"
        )

        logout = self.client.post(
            reverse('logout'),
            {'refresh': refresh},
            format='json'
        )

        self.assertEqual(logout.status_code, 200)

        self.client.credentials()

        response = self.client.post(
            reverse('token_refresh'),
            {'refresh': refresh},
            format='json'
        )

        self.assertEqual(response.status_code, 401)

    def test_refresh_token_rotation(self):
        self.create_test_user()
        login = self.login()

        old_refresh = login.data['refresh']

        response = self.client.post(
            reverse('token_refresh'),
            {'refresh': old_refresh},
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('refresh', response.data)

        self.assertNotEqual(
            old_refresh,
            response.data['refresh']
        )

        response = self.client.post(
            reverse('token_refresh'),
            {'refresh': old_refresh},
            format='json'
        )

        self.assertEqual(response.status_code, 401)


    def test_cross_account_logout_prevention(self):
        self.create_test_user()

        first_login = self.login()
        self.assertEqual(first_login.status_code, 200)

        second_user = User.objects.create_user(
            username='second_farmer',
            phone='+9779801234567',
            password='AgroTest@7294!'
        )

        second_login = self.client.post(
            self.login_url,
            {
                'username': second_user.username,
                'password': 'AgroTest@7294!'
            },
            format='json'
        )

        self.assertEqual(second_login.status_code, 200)

        self.client.credentials(
            HTTP_AUTHORIZATION=(
                f"Bearer {first_login.data['access']}"
            )
        )

        response = self.client.post(
            reverse('logout'),
            {'refresh': second_login.data['refresh']},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

        self.client.credentials()

        response = self.client.post(
            self.refresh_url,
            {'refresh': second_login.data['refresh']},
            format='json'
        )

        self.assertEqual(response.status_code, 200)