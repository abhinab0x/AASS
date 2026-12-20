
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  ThumbsUp,
  MessageCircle,
  Share2,
  type LucideIcon,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';

interface PostActionsProps {
  isLiked: boolean;
  isReacting?: boolean;
  reactionDisabled?: boolean;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
}

interface ActionButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  active?: boolean;
  toggle?: boolean;
  disabled?: boolean;
  busy?: boolean;
}

function ActionButton({
  icon: Icon,
  label,
  onPress,
  active = false,
  toggle = false,
  disabled = false,
  busy = false,
}: ActionButtonProps) {
  const color = active
    ? Palette.primary
    : Palette.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{
        disabled,
        busy,
        ...(toggle ? { selected: active } : {}),
      }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        active && styles.activeButton,
        pressed && styles.pressed,
        disabled && !busy && styles.disabledButton,
      ]}
    >
      <Icon
        size={21}
        color={color}
        strokeWidth={active ? 2.5 : 1.8}
        fill={
          toggle && active
            ? Palette.primaryLight
            : 'none'
        }
      />

      <Text
        style={[
          styles.actionLabel,
          active && styles.activeLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function PostActions({
  isLiked,
  isReacting = false,
  reactionDisabled = false,
  onLike,
  onComment,
  onShare,
}: PostActionsProps) {
  return (
    <View style={styles.container}>
      <ActionButton
        icon={ThumbsUp}
        label={isLiked ? 'Liked' : 'Like'}
        active={isLiked}
        toggle
        busy={isReacting}
        disabled={reactionDisabled || isReacting}
        onPress={onLike}
      />

      <ActionButton
        icon={MessageCircle}
        label="Comment"
        onPress={onComment}
      />

      <ActionButton
        icon={Share2}
        label="Share"
        onPress={onShare}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    gap: 4,
  },

  actionButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    gap: 7,
  },

  activeButton: {
    backgroundColor: Palette.primaryLight,
  },

  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.textSecondary,
  },

  activeLabel: {
    color: Palette.primary,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.97 }],
  },

  disabledButton: {
    opacity: 0.5,
  },
});
