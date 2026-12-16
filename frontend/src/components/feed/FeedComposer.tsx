import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ImagePlus,
  Camera,
  Sprout,
  CircleHelp,
  type LucideIcon,
} from 'lucide-react-native';

import UserAvatar from '@/components/feed/UserAvatar';
import { Palette } from '@/constants/design';

import type { UserRole } from '@/types/auth';

interface FeedComposerProps {
  name: string;
  role: UserRole;
  avatarUrl?: string | null;

  onCompose: () => void;
  onPhoto: () => void;
  onFarmUpdate: () => void;
  onQuestion: () => void;
}

interface ComposerActionProps {
  icon: LucideIcon;
  label: string;
  color: string;
  onPress: () => void;
}

function ComposerAction({
  icon: Icon,
  label,
  color,
  onPress,
}: ComposerActionProps) {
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
        size={20}
        color={color}
        strokeWidth={2}
      />

      <Text
        numberOfLines={1}
        style={styles.actionText}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function FeedComposer({
  name,
  role,
  avatarUrl,
  onCompose,
  onPhoto,
  onFarmUpdate,
  onQuestion,
}: FeedComposerProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <UserAvatar
          name={name}
          role={role}
          imageUrl={avatarUrl}
          size="md"
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create a new post"
          onPress={onCompose}
          style={({ pressed }) => [
            styles.input,
            pressed && styles.pressed,
          ]}
        >
          <Text
            numberOfLines={1}
            style={styles.placeholder}
          >
            What&apos;s growing today?
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a photo"
          onPress={onPhoto}
          style={({ pressed }) => [
            styles.photoButton,
            pressed && styles.pressed,
          ]}
        >
          <ImagePlus
            size={25}
            color={Palette.primary}
          />
        </Pressable>
      </View>

      <View style={styles.divider} />

      <View style={styles.actions}>
        <ComposerAction
          icon={Camera}
          label="Photo"
          color={Palette.primary}
          onPress={onPhoto}
        />

        <View style={styles.verticalDivider} />

        <ComposerAction
          icon={Sprout}
          label="Farm update"
          color={Palette.primary}
          onPress={onFarmUpdate}
        />

        <View style={styles.verticalDivider} />

        <ComposerAction
          icon={CircleHelp}
          label="Ask expert"
          color={Palette.warning}
          onPress={onQuestion}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.white,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 6,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  input: {
    flex: 1,
    minHeight: 44,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 14,
    justifyContent: 'center',
  },

  placeholder: {
    fontSize: 14,
    color: Palette.textSecondary,
  },

  photoButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginTop: 14,
    marginBottom: 4,
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  action: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 3,
    borderRadius: 8,
  },

  actionText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.textSecondary,
    flexShrink: 1,
  },

  verticalDivider: {
    width: 1,
    height: 22,
    backgroundColor: Palette.border,
  },

  pressed: {
    opacity: 0.65,
  },
});