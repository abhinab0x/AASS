
import { useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Sprout,
  GraduationCap,
  Store,
  BadgeCheck,
  type LucideIcon,
} from 'lucide-react-native';

import UserAvatar from '@/components/feed/UserAvatar';

import { Palette } from '@/constants/design';
import { formatRelativeTime } from '@/utils/format-time';

import type { FeedComment } from '@/types/feed';
import type { UserRole } from '@/types/auth';

interface RoleConfig {
  label: string;
  icon: LucideIcon;
  color: string;
  background: string;
}

const ROLE_CONFIG: Record<
  UserRole,
  RoleConfig
> = {
  farmer: {
    label: 'Farmer',
    icon: Sprout,
    color: '#166534',
    background: '#DCFCE7',
  },

  expert: {
    label: 'Expert',
    icon: GraduationCap,
    color: '#1D4ED8',
    background: '#DBEAFE',
  },

  supplier: {
    label: 'Supplier',
    icon: Store,
    color: '#92400E',
    background: '#FEF3C7',
  },
};

const COMMENT_PREVIEW_LENGTH = 300;

interface CommentCardProps {
  comment: FeedComment;

  currentUserId?: number;

  onAuthorPress?: (
    comment: FeedComment
  ) => void;
}

export default function CommentCard({
  comment,
  currentUserId,
  onAuthorPress,
}: CommentCardProps) {
  const [expanded, setExpanded] =
    useState(false);

  const { author } = comment;

  const role =
    ROLE_CONFIG[author.role] ||
    ROLE_CONFIG.farmer;

  const RoleIcon = role.icon;

  const isOwnComment =
    currentUserId !== undefined &&
    author.id === currentUserId;

  const isLongComment =
    comment.content.length >
    COMMENT_PREVIEW_LENGTH;

  const displayedContent =
    isLongComment && !expanded
      ? `${comment.content
          .slice(0, COMMENT_PREVIEW_LENGTH)
          .trimEnd()}...`
      : comment.content;

  const relativeTime = formatRelativeTime(
    comment.createdAt
  );

  const avatar = (
    <UserAvatar
      name={author.displayName}
      imageUrl={author.avatarUrl}
      role={author.role}
      size="sm"
    />
  );

  const authorName = (
    <View style={styles.nameRow}>
      <Text style={styles.authorName}>
        {author.displayName}
      </Text>

      {author.isVerified ? (
        <BadgeCheck
          size={15}
          color={Palette.primary}
          fill={Palette.primaryLight}
        />
      ) : null}

      {isOwnComment ? (
        <Text style={styles.ownLabel}>
          · You
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.avatarContainer}>
        {onAuthorPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              `View ${author.displayName}'s profile`
            }
            onPress={() =>
              onAuthorPress(comment)
            }
            style={({ pressed }) => [
              styles.avatarButton,
              pressed && styles.pressed,
            ]}
          >
            {avatar}
          </Pressable>
        ) : (
          <View style={styles.avatarButton}>
            {avatar}
          </View>
        )}
      </View>

      <View style={styles.commentBody}>
        <View
          style={[
            styles.bubble,
            isOwnComment && styles.ownBubble,
          ]}
        >
          {onAuthorPress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                `View ${author.displayName}'s profile`
              }
              onPress={() =>
                onAuthorPress(comment)
              }
              style={({ pressed }) => [
                styles.authorButton,
                pressed && styles.pressed,
              ]}
            >
              {authorName}
            </Pressable>
          ) : (
            authorName
          )}

          <View
            style={[
              styles.roleBadge,
              {
                backgroundColor:
                  role.background,
              },
            ]}
          >
            <RoleIcon
              size={12}
              color={role.color}
              strokeWidth={2}
            />

            <Text
              style={[
                styles.roleText,
                { color: role.color },
              ]}
            >
              {role.label}
            </Text>
          </View>

          <Text
            selectable
            style={styles.content}
          >
            {displayedContent}
          </Text>

          {isLongComment ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                expanded,
              }}
              onPress={() =>
                setExpanded((value) => !value)
              }
              style={({ pressed }) => [
                styles.expandButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.expandText}>
                {expanded
                  ? 'See less'
                  : 'See more'}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.metadataRow}>
          <Text style={styles.timestamp}>
            {relativeTime}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },

  avatarContainer: {
    paddingTop: 2,
  },

  avatarButton: {
    width: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },

  commentBody: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: '#F0F2F5',
    borderRadius: 18,
    borderTopLeftRadius: 5,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 7,
  },

  ownBubble: {
    backgroundColor: '#F0FDF4',
  },

  authorButton: {
    alignSelf: 'flex-start',
    minHeight: 24,
    justifyContent: 'center',
  },

  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },

  authorName: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },

  ownLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.primary,
  },

  roleBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
    gap: 4,
  },

  roleText: {
    fontSize: 10,
    fontWeight: '700',
  },

  content: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.text,
  },

  expandButton: {
    alignSelf: 'flex-start',
    minHeight: 30,
    justifyContent: 'center',
  },

  expandText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.primary,
  },

  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 12,
  },

  timestamp: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textSecondary,
  },

  pressed: {
    opacity: 0.65,
  },
});
