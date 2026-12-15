import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  UserRound,
  Phone,
  Mail,
  LockKeyhole,
  Sprout,
} from 'lucide-react-native';

import AuthLayout from '@/features/auth/AuthLayout';
import FormInput from '@/components/ui/FormInput';
import Button from '@/components/ui/Button';
import { Palette } from '@/constants/design';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { getApiError } from '@/utils/api-error';

type RegistrationForm = {
  username: string;
  phone: string;
  email: string;
  password: string;
  password2: string;
};

type FormErrors = Partial<
  Record<keyof RegistrationForm, string>
>;

export default function RegisterScreen() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);

    const login = useAuthStore((state) => state.login);
  const [form, setForm] = useState<RegistrationForm>({
    username: '',
    phone: '',
    email: '',
    password: '',
    password2: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});

  function updateField(
    field: keyof RegistrationForm,
    value: string
  ) {
    setForm((old) => ({
      ...old,
      [field]: value,
    }));

    setErrors((old) => ({
      ...old,
      [field]: undefined,
    }));
  }

  async function handleRegister() {
  if (isSubmitting) return;

  setApiError(null);

  const nextErrors: FormErrors = {};

  const username = form.username.trim();
  const phone = form.phone.trim();
  const email = form.email.trim();

  if (!/^[\w.@+-]{3,150}$/u.test(username)) {
    nextErrors.username =
      'Enter a valid username with at least 3 characters.';
  }

  if (!/^9[678][0-9]{8}$/.test(phone)) {
    nextErrors.phone =
      'Enter a valid 10-digit Nepalese mobile number.';
  }

  if (
    email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    nextErrors.email = 'Enter a valid email address.';
  }

  if (form.password.length < 8) {
    nextErrors.password =
      'Password must contain at least 8 characters.';
  }

  if (form.password !== form.password2) {
    nextErrors.password2 = 'Passwords do not match.';
  }

  setErrors(nextErrors);

  if (Object.keys(nextErrors).length > 0) {
    return;
  }

  setIsSubmitting(true);

  try {
    await authService.register({
      username,
      phone: `+977${phone}`,
      email,
      password: form.password,
      password2: form.password2,
    });

    const success = await login({
      phone: `+977${phone}`,
      password: form.password,
    });

    if (!success) {
    } else {
      Alert.alert(
        'Account created',
        'Your account is ready. Please log in to continue.',
        [
          {
            text: 'Log In',
            onPress: () => {
              router.replace('/(auth)/login');
            },
          },
        ],
        { cancelable: false }
      );
    }
  } catch (error) {
    setApiError(getApiError(error));
  } finally {
    setIsSubmitting(false);
  }
}

  return (
    <AuthLayout
      title="Grow with us."
      subtitle="Become part of a connected and smarter farming community."
    >
      <View style={styles.heading}>
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>
          Start your AgroSense journey today.
        </Text>
      </View>

      <View style={styles.badge}>
        <Sprout size={19} color={Palette.primary} />
        <Text style={styles.badgeText}>
          Join as a farmer
        </Text>
      </View>

      <FormInput
        label="Username"
        icon={UserRound}
        placeholder="Choose a username"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        maxLength={150}
        value={form.username}
        error={errors.username}
        onChangeText={(value) =>
          updateField('username', value)
        }
      />

      <FormInput
        label="Phone number"
        icon={Phone}
        prefix="+977"
        placeholder="98XXXXXXXX"
        keyboardType="phone-pad"
        autoComplete="tel-national"
        maxLength={10}
        value={form.phone}
        error={errors.phone}
        onChangeText={(value) =>
          updateField('phone', value.replace(/\D/g, ''))
        }
      />

      <FormInput
        label="Email address (optional)"
        icon={Mail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        value={form.email}
        error={errors.email}
        onChangeText={(value) =>
          updateField('email', value)
        }
      />

      <FormInput
        label="Password"
        icon={LockKeyhole}
        password
        placeholder="At least 8 characters"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        value={form.password}
        error={errors.password}
        onChangeText={(value) =>
          updateField('password', value)
        }
      />

      <FormInput
        label="Confirm password"
        icon={LockKeyhole}
        password
        placeholder="Re-enter your password"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        value={form.password2}
        error={errors.password2}
        onChangeText={(value) =>
          updateField('password2', value)
        }
      />

      {!!apiError && (
  <View style={styles.apiErrorBox}>
    <Text style={styles.apiErrorText}>
      {apiError}
    </Text>
  </View>
)}

<Button
  title="Create Account"
  loading={isSubmitting}
  disabled={isSubmitting}
  onPress={handleRegister}
/>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Already have an account?
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text style={styles.loginLink}>Log in</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#123D29',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.textSecondary,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E4F3E5',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.primaryDark,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  footerText: {
    color: Palette.textSecondary,
    fontSize: 14,
  },
  loginLink: {
    color: Palette.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  apiErrorBox: {
  backgroundColor: '#FEF2F2',
  borderWidth: 1,
  borderColor: '#FECACA',
  borderRadius: 12,
  padding: 14,
},
apiErrorText: {
  color: '#B91C1C',
  fontSize: 13,
  lineHeight: 20,
},
});