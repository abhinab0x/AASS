import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Sprout,
  Search,
  MessageCircle,
  type LucideIcon,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';

type HeaderActionProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
};

type SocialHeaderProps = {
  onSearch: () => void;
  onMessages: () => void;
};

function HeaderAction({
  icon: Icon,
  label,
  onPress,
}: HeaderActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        pressed && styles.pressed,
      ]}
    >
      <Icon
        size={23}
        color={Palette.white}
        strokeWidth={2}
      />
    </Pressable>
  );
}

export default function SocialHeader({
  onSearch,
  onMessages,
}: SocialHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandContainer}>
        <Sprout
          size={32}
          color="#C9F0A6"
          strokeWidth={2.2}
        />

        <Text style={styles.brand}>
          agrosense
        </Text>
      </View>

      <View style={styles.actions}>
        <HeaderAction
          icon={Search}
          label="Search AgroSense"
          onPress={onSearch}
        />

        <HeaderAction
          icon={MessageCircle}
          label="Messages"
          onPress={onMessages}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#123D29',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 12,
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },

  brand: {
    color: Palette.white,
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -1.3,
    flexShrink: 1,
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  action: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
});