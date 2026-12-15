import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { router } from 'expo-router';

import {
  Phone,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react-native';

import AuthLayout from '@/features/auth/AuthLayout';
import FormInput from '@/components/ui/FormInput';
import Button from '@/components/ui/Button';
import { Palette } from '@/constants/design';
import { useAuthStore } from '@/stores/auth.store';

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const isLoading = useAuthStore((state) => state.isLoading);
  const apiError = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [errors, setErrors] = useState<{
    phone?: string;
    password?: string;
  }>({});

  async function handleLogin() {
    if (isLoading) return;

    clearError();

    const nextErrors: typeof errors = {};

    if (!/^9[678][0-9]{8}$/.test(phone)) {
      nextErrors.phone =
        'Enter a valid 10-digit Nepalese mobile number.';
    }

    if (!password) {
      nextErrors.password =
        'Please enter your password.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    await login({
      phone: `+977${phone}`,
      password,
    });
  }

  return (
    <AuthLayout
      title="Good to see you."
      subtitle="Reconnect with your farming community and grow something great today."
    >
      <View style={styles.heading}>
        <Text style={styles.title}>
          Welcome back
        </Text>

        <Text style={styles.subtitle}>
          Log in to your AgroSense account.
        </Text>
      </View>

      <FormInput
        label="Phone number"
        icon={Phone}
        prefix="+977"
        placeholder="98XXXXXXXX"
        keyboardType="phone-pad"
        autoComplete="tel-national"
        maxLength={10}
        value={phone}
        error={errors.phone}
        editable={!isLoading}
        onChangeText={(value) => {
          setPhone(value.replace(/\D/g, ''));

          setErrors((old) => ({
            ...old,
            phone: undefined,
          }));

          clearError();
        }}
      />

      <FormInput
        label="Password"
        icon={LockKeyhole}
        password
        placeholder="Enter your password"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        value={password}
        error={errors.password}
        editable={!isLoading}
        onChangeText={(value) => {
          setPassword(value);

          setErrors((old) => ({
            ...old,
            password: undefined,
          }));

          clearError();
        }}
      />

      {!!apiError && (
        <View style={styles.apiErrorBox}>
          <Text style={styles.apiErrorText}>
            {apiError}
          </Text>
        </View>
      )}

      <Button
        title="Log In"
        onPress={handleLogin}
        loading={isLoading}
        disabled={isLoading}
      />

      <View style={styles.dividerRow}>
        <View style={styles.line} />

        <Text style={styles.dividerText}>
          New here?
        </Text>

        <View style={styles.line} />
      </View>

      <Button
        title="Create New Account"
        variant="outline"
        disabled={isLoading}
        onPress={() =>
          router.push('/(auth)/register')
        }
      />

      <View style={styles.security}>
        <ShieldCheck
          size={18}
          color={Palette.primary}
        />

        <Text style={styles.securityText}>
          Your privacy matters to us.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={isLoading}
        onPress={() => router.replace('/')}
      >
        <Text style={styles.homeLink}>
          Back to welcome screen
        </Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: 6,
    marginBottom: 4,
  },

  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#123D29',
    letterSpacing: -0.8,
  },

  subtitle: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 21,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 2,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#DCE5DC',
  },

  dividerText: {
    fontSize: 13,
    color: Palette.textSecondary,
  },

  security: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 10,
  },

  securityText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },

  homeLink: {
    textAlign: 'center',
    fontSize: 13,
    color: Palette.primary,
  },

  apiErrorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 14,
  },

  apiErrorText: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 20,
  },
});