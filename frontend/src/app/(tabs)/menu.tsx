import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CircleUserRound,
  ShieldCheck,
  LayoutGrid,
} from 'lucide-react-native';

import Button from '@/components/ui/Button';
import { Palette } from '@/constants/design';
import { useAuthStore } from '@/stores/auth.store';
import { protectedClient } from '@/services/api/protected-client';
import { getApiError } from '@/utils/api-error';

export default function MenuScreen() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const loading = useAuthStore((state) => state.isLoading);

  const displayName =
    user?.first_name?.trim() ||
    user?.username ||
    'Farmer';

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

  function confirmLogout() {
    Alert.alert(
      'Log out?',
      'Are you sure you want to sign out of AgroSense?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            void handleLogout();
          },
        },
      ]
    );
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
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={styles.container}
    >
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Text style={styles.title}>Menu</Text>

        <Text style={styles.subtitle}>
          Your complete digital farming toolkit.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <CircleUserRound
              size={40}
              color={Palette.primary}
            />
          </View>

          <View style={styles.profileDetails}>
            <Text style={styles.name}>
              {displayName}
            </Text>

            <Text style={styles.phone}>
              {user?.phone}
            </Text>

            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>
                {user?.role || 'farmer'}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Farming tools
        </Text>

        <View style={styles.featureCard}>
          <View style={styles.featureIcon}>
            <LayoutGrid
              size={28}
              color={Palette.primary}
            />
          </View>

          <Text style={styles.featureTitle}>
            Everything you need to grow
          </Text>

          <Text style={styles.featureText}>
            AI farming assistant, IoT monitoring,
            weather forecasts and crop health tools
            are coming soon.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          Account &amp; security
        </Text>

        <View style={styles.accountCard}>
          <View style={styles.securityRow}>
            <ShieldCheck
              size={25}
              color={Palette.primary}
            />

            <View style={styles.securityDetails}>
              <Text style={styles.securityTitle}>
                Secure session
              </Text>

              <Text style={styles.securityText}>
                Your account is authenticated.
              </Text>
            </View>
          </View>

          {__DEV__ && (
            <Button
              title="Test Session"
              variant="outline"
              disabled={loading}
              onPress={testSession}
            />
          )}

          <Button
            title="Log Out"
            variant="outline"
            loading={loading}
            disabled={loading}
            onPress={confirmLogout}
          />
        </View>

        <Text style={styles.footer}>
          AgroSense · Growing together
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background,
  },

  header: {
    backgroundColor: Palette.white,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    gap: 5,
  },

  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#123D29',
    letterSpacing: -0.8,
  },

  subtitle: {
    fontSize: 14,
    color: Palette.textSecondary,
  },

  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 18,
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: Palette.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Palette.border,
  },

  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileDetails: {
    flex: 1,
    gap: 5,
  },

  name: {
    fontSize: 21,
    fontWeight: '800',
    color: Palette.text,
  },

  phone: {
    fontSize: 13,
    color: Palette.textSecondary,
  },

  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Palette.primaryLight,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },

  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.primaryDark,
    textTransform: 'capitalize',
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.text,
    marginTop: 2,
  },

  featureCard: {
    backgroundColor: Palette.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },

  featureIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  featureTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
    textAlign: 'center',
  },

  featureText: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.textSecondary,
    textAlign: 'center',
  },

  accountCard: {
    backgroundColor: Palette.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 18,
    gap: 14,
  },

  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },

  securityDetails: {
    flex: 1,
    gap: 4,
  },

  securityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },

  securityText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },

  footer: {
    textAlign: 'center',
    color: Palette.textMuted,
    fontSize: 12,
    paddingVertical: 8,
  },
});