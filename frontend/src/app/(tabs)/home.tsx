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
  Sprout,
  Users,
} from 'lucide-react-native';

import SocialHeader from '@/components/layout/SocialHeader';
import { Palette } from '@/constants/design';
import { useAuthStore } from '@/stores/auth.store';

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);

  const displayName =
    user?.first_name?.trim() ||
    user?.username ||
    'Farmer';

  function handleSearch() {
    Alert.alert(
      'Search',
      'Community search is coming soon.'
    );
  }

  function handleMessages() {
    Alert.alert(
      'Messages',
      'Private messaging is coming soon.'
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={styles.container}
    >
      <StatusBar style="light" />

      <SocialHeader
        onSearch={handleSearch}
        onMessages={handleMessages}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeCard}>
          <View style={styles.welcomeIcon}>
            <Sprout
              size={30}
              color="#C9F0A6"
            />
          </View>

          <Text style={styles.eyebrow}>
            GROW TOGETHER
          </Text>

          <Text style={styles.welcomeTitle}>
            Namaste, {displayName}!
          </Text>

          <Text style={styles.welcomeText}>
            Connect with farmers, discover new ideas,
            and grow a better tomorrow.
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Your feed
          </Text>

          <Text style={styles.sectionSubtitle}>
            Stay connected with your farming community.
          </Text>
        </View>

        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Users
              size={34}
              color={Palette.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            Good things are growing
          </Text>

          <Text style={styles.emptyText}>
            Your agricultural community feed
            is coming soon. Discover farm updates,
            expert advice and stories from
            fellow farmers.
          </Text>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              COMING SOON
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#123D29',
  },

  scroll: {
    flex: 1,
    backgroundColor: Palette.background,
  },

  content: {
    padding: 16,
    paddingBottom: 24,
    gap: 20,
  },

  welcomeCard: {
    backgroundColor: '#123D29',
    borderRadius: 22,
    padding: 24,
    gap: 10,
  },

  welcomeIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },

  eyebrow: {
    color: '#C9F0A6',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },

  welcomeTitle: {
    color: Palette.white,
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.8,
  },

  welcomeText: {
    color: '#D4E5D8',
    fontSize: 14,
    lineHeight: 22,
  },

  sectionHeader: {
    gap: 5,
    paddingHorizontal: 2,
  },

  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.text,
    letterSpacing: -0.5,
  },

  sectionSubtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 20,
  },

  emptyCard: {
    backgroundColor: Palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 28,
    alignItems: 'center',
    gap: 14,
  },

  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },

  emptyText: {
    fontSize: 14,
    color: Palette.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
  },

  badge: {
    backgroundColor: Palette.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 4,
  },

  badgeText: {
    color: Palette.primaryDark,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
});