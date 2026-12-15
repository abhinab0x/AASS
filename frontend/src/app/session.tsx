import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Sprout,
  ShieldCheck,
  WifiOff,
} from 'lucide-react-native';

import Button from '@/components/ui/Button';
import { useAuthStore } from '@/stores/auth.store';

export default function SessionScreen() {
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);

  const restoreSession = useAuthStore(
    (state) => state.restoreSession
  );

  const isUnavailable = status === 'unavailable';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.circleTop} />
      <View style={styles.circleBottom} />

      <View style={styles.content}>
        <View style={styles.logo}>
          <Sprout
            size={58}
            color="#C9F0A6"
            strokeWidth={1.8}
          />
        </View>

        <Text style={styles.brand}>agrosense</Text>

        <Text style={styles.tagline}>
          Connecting farmers. Growing together.
        </Text>

        <View style={styles.statusCard}>
          {isUnavailable ? (
            <>
              <WifiOff size={30} color="#FBBF24" />

              <Text style={styles.statusTitle}>
                Unable to connect
              </Text>

              <Text style={styles.statusDescription}>
                {error ??
                  'Your session could not be restored.'}
              </Text>

              <View style={styles.retryButton}>
                <Button
                  title="Try Again"
                  onPress={() => {
                    void restoreSession();
                  }}
                />
              </View>
            </>
          ) : (
            <>
              <ActivityIndicator
                size="large"
                color="#C9F0A6"
              />

              <Text style={styles.statusTitle}>
                Preparing your community
              </Text>

              <Text style={styles.statusDescription}>
                Restoring your secure session...
              </Text>
            </>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <ShieldCheck size={16} color="#A7C5B1" />

        <Text style={styles.footerText}>
          Securely connected to AgroSense
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#123D29',
    overflow: 'hidden',
  },

  circleTop: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: '#194A32',
    top: -150,
    right: -100,
  },

  circleBottom: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: '#16452E',
    bottom: -240,
    left: -150,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },

  logo: {
    width: 108,
    height: 108,
    borderRadius: 32,
    backgroundColor: '#23583B',
    borderWidth: 1,
    borderColor: '#38704D',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },

  brand: {
    color: '#FFFFFF',
    fontSize: 46,
    fontWeight: '800',
    letterSpacing: -2,
  },

  tagline: {
    color: '#B7D0BE',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },

  statusCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1B4A33',
    borderWidth: 1,
    borderColor: '#326046',
    borderRadius: 24,
    padding: 24,
    marginTop: 48,
    alignItems: 'center',
    gap: 14,
  },

  statusTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  statusDescription: {
    color: '#B7D0BE',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
  },

  retryButton: {
    width: '100%',
    marginTop: 8,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 24,
  },

  footerText: {
    color: '#A7C5B1',
    fontSize: 12,
  },
});