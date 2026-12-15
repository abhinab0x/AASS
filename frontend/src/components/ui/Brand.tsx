import { StyleSheet, Text, View } from 'react-native';
import { Sprout } from 'lucide-react-native';

import { Palette, Radius, Space } from '@/constants/design';

export default function Brand() {
  return (
    <View style={styles.container}>
      <View style={styles.logo}>
        <Sprout
          size={42}
          color={Palette.white}
          strokeWidth={2.2}
        />
      </View>

      <Text style={styles.title}>AgroSense</Text>

      <Text style={styles.tagline}>
        Connecting farmers. Growing together.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Space.md,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: Radius.xl,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: Palette.primary,
    letterSpacing: -1.5,
  },
  tagline: {
    fontSize: 14,
    color: Palette.textSecondary,
    textAlign: 'center',
  },
});