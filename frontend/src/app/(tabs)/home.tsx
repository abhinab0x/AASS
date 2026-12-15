import {
  Alert,
  StyleSheet,
  Text,
  View,
} from 'react-native';


import { SafeAreaView } from 'react-native-safe-area-context';
import { protectedClient } from '@/services/api/protected-client';
import { getApiError } from '@/utils/api-error';
import {
  Sprout,
  ShieldCheck,
  CircleUserRound,
} from 'lucide-react-native';

import Button from '@/components/ui/Button';
import { useAuthStore } from '@/stores/auth.store';

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);

  const logout = useAuthStore((state) => state.logout);
  const loading = useAuthStore((state) => state.isLoading);

  

  async function handleLogout() {
    const success = await logout();
    const message = useAuthStore.getState().error;

    if (message) {
      Alert.alert(
        success ? 'Signed out' : 'Logout failed',
        message
      );
    }
  }
  async function testSession() {
  try {
    const response = await protectedClient.get(
      '/accounts/me/'
    );

    Alert.alert(
      'Session verified',
      `Authenticated as ${response.data.username}`
    );
  } catch (error) {
    Alert.alert(
      'Session check failed',
      getApiError(error)
    );
  }
}

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Sprout size={30} color="#C9F0A6" />
        <Text style={styles.brand}>agrosense</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.avatar}>
          <CircleUserRound size={54} color="#16803D" />
        </View>

        <Text style={styles.title}>
          Welcome, {user?.username}!
        </Text>

        <Text style={styles.subtitle}>
          Your farming community awaits.
        </Text>

        <View style={styles.sessionCard}>
          <ShieldCheck size={30} color="#16803D" />

          <Text style={styles.cardTitle}>
            You&apos;re securely signed in
          </Text>

          <Text style={styles.cardText}>
            Your session is saved on this device.
          </Text>

          <Text style={styles.phone}>
            {user?.phone}
          </Text>
        </View>

        <Text style={styles.subtitle}>
          Your farmer news feed is coming next.
        </Text>
      </View>

      <View style={styles.footer}>
        <Button
        title="Test Session"
        onPress={testSession}
        disabled={loading}
        />
        <Button
          title="Log Out"
          variant="outline"
          loading={loading}
          onPress={handleLogout}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAF6',
  },
  header: {
    backgroundColor: '#123D29',
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#123D29',
    textAlign: 'center',
  },
  subtitle: {
    color: '#6B7280',
    fontSize: 15,
    textAlign: 'center',
  },
  sessionCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DCE5DC',
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#123D29',
  },
  cardText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  phone: {
    color: '#16803D',
    fontSize: 15,
    fontWeight: '600',
  },
  footer: {
  padding: 24,
  gap: 12,
},
});