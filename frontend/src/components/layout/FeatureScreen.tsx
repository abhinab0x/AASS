import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { type LucideIcon } from 'lucide-react-native';

import { Palette } from '@/constants/design';

type FeatureScreenProps = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  heading: string;
  description: string;
};

export default function FeatureScreen({
  title,
  subtitle,
  icon: Icon,
  heading,
  description,
}: FeatureScreenProps) {
  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>

        <Text style={styles.subtitle}>
          {subtitle}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.iconContainer}>
            <Icon
              size={38}
              color={Palette.primary}
              strokeWidth={1.7}
            />
          </View>

          <Text style={styles.heading}>
            {heading}
          </Text>

          <Text style={styles.description}>
            {description}
          </Text>

          <View style={styles.badge}>
            <View style={styles.badgeDot} />

            <Text style={styles.badgeText}>
              Coming soon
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
    backgroundColor: '#F8FAF6',
  },

  header: {
    backgroundColor: Palette.white,
    paddingHorizontal: 22,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E7ECE7',
    gap: 5,
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: '#123D29',
  },

  subtitle: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 20,
  },

  content: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },

  card: {
    backgroundColor: Palette.white,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E7ECE7',
    gap: 16,
  },

  iconContainer: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#123D29',
    textAlign: 'center',
    letterSpacing: -0.5,
  },

  description: {
    fontSize: 14,
    lineHeight: 23,
    color: Palette.textSecondary,
    textAlign: 'center',
  },

  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
    gap: 7,
  },

  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.primary,
  },

  badgeText: {
    color: Palette.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});