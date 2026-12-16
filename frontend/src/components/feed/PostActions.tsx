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
}

function ActionButton({
  icon: Icon,
  label,
  onPress,
  active = false,
  toggle = false,
}: ActionButtonProps) {
  const color = active
    ? Palette.primary
    : Palette.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={
        toggle ? { selected: active } : undefined
      }
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        active && styles.activeAction,
        pressed && styles.pressed,
      ]}
    >
      <Icon
        size={21}
        color={color}
        strokeWidth={active ? 2.5 : 1.9}
      />

      <Text
        numberOfLines={1}
        style={[
          styles.label,
          { color },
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
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    marginHorizontal: 16,
    paddingVertical: 5,
    gap: 4,
  },

  action: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    gap: 6,
    paddingHorizontal: 4,
  },

  activeAction: {
    backgroundColor: Palette.primaryLight,
  },

  pressed: {
    opacity: 0.65,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },

  activeLabel: {
    fontWeight: '700',
  },
});