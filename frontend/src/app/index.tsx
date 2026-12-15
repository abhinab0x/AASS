import {
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import Brand from '@/components/ui/Brand';
import Button from '@/components/ui/Button';

import { Palette, Space } from '@/constants/design';

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Brand />

        <Text style={styles.description}>
          Connect with farmers, share your experiences,
          discover smart farming tools and grow together.
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          title="Log In"
          onPress={() => router.push('/(auth)/login')}
        />

        <Button
          title="Create New Account"
          variant="outline"
          onPress={() =>
            router.push('/(auth)/register')
          }
        />

        <Text style={styles.footer}>
          Built for farmers. Powered by technology.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.white,
    paddingHorizontal: Space.xl,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Space.xl,
  },

  description: {
    fontSize: 16,
    lineHeight: 25,
    color: Palette.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },

  actions: {
    gap: Space.md,
    paddingBottom: Space.xl,
  },

  footer: {
    fontSize: 12,
    color: Palette.textMuted,
    textAlign: 'center',
    marginTop: Space.md,
  },
});