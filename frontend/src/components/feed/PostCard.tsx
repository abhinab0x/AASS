import { useState } from 'react';

import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  BadgeCheck,
  Ellipsis,
  Globe,
  Users,
  Sprout,
  CircleHelp,
  GraduationCap,
  Store,
  MessageSquare,
  ImageOff,
  ThumbsUp,
  Bookmark,
  type LucideIcon,
} from 'lucide-react-native';

import UserAvatar from '@/components/feed/UserAvatar';
import PostActions from '@/components/feed/PostActions';

import { Palette } from '@/constants/design';
import { formatRelativeTime } from '@/utils/format-time';

import type {
  FeedPost,
  PostCategory,
  PostMedia,
} from '@/types/feed';

// ==========================================
// TYPES
// ==========================================

interface PostCardProps {
  post: FeedPost;
  onAuthorPress: (post: FeedPost) => void;
  onOptionsPress: (post: FeedPost) => void;
  onLike: (post: FeedPost) => void;
  onComment: (post: FeedPost) => void;
  onShare: (post: FeedPost) => void;
}

interface CategoryConfig {
  label: string;
  icon: LucideIcon;
  background: string;
  foreground: string;
}

// ==========================================
// CATEGORY CONFIGURATION
// ==========================================

const CATEGORY_CONFIG: Record<
  PostCategory,
  CategoryConfig
> = {
  general: {
    label: 'General',
    icon: MessageSquare,
    background: '#F3F4F6',
    foreground: '#4B5563',
  },

  farm_update: {
    label: 'Farm update',
    icon: Sprout,
    background: '#DCFCE7',
    foreground: '#166534',
  },

  question: {
    label: 'Question',
    icon: CircleHelp,
    background: '#FEF3C7',
    foreground: '#92400E',
  },

  expert_advice: {
    label: 'Expert advice',
    icon: GraduationCap,
    background: '#DBEAFE',
    foreground: '#1D4ED8',
  },

  market_update: {
    label: 'Market update',
    icon: Store,
    background: '#F3E8FF',
    foreground: '#7E22CE',
  },
};

// ==========================================
// POST IMAGE
// ==========================================

function PostImage({
  media,
}: {
  media: PostMedia;
}) {
  const [failed, setFailed] = useState(false);

  const aspectRatio =
    media.width &&
    media.height &&
    media.width > 0 &&
    media.height > 0
      ? Math.max(
          0.8,
          Math.min(
            2,
            media.width / media.height
          )
        )
      : 4 / 3;

  if (failed) {
    return (
      <View
        style={[
          styles.imageFallback,
          { aspectRatio },
        ]}
      >
        <ImageOff
          size={32}
          color={Palette.textMuted}
        />

        <Text style={styles.fallbackText}>
          Image unavailable
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: media.url }}
      accessibilityLabel={media.altText}
      style={[
        styles.postImage,
        { aspectRatio },
      ]}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
}

// ==========================================
// POST CARD
// ==========================================

export default function PostCard({
  post,
  onAuthorPress,
  onOptionsPress,
  onLike,
  onComment,
  onShare,
}: PostCardProps) {
  const [expanded, setExpanded] = useState(false);

  const category =
    CATEGORY_CONFIG[post.category] ??
    CATEGORY_CONFIG.general;

  const CategoryIcon = category.icon;

  const VisibilityIcon =
    post.visibility === 'public'
      ? Globe
      : Users;

  const isLongPost = post.content.length > 220;

  const visibleContent =
    isLongPost && !expanded
      ? `${post.content.slice(0, 220).trimEnd()}...`
      : post.content;

  const metadata = [
    post.author.location,
    formatRelativeTime(post.createdAt),
  ]
    .filter(Boolean)
    .join(' · ');

  const {
    likesCount,
    commentsCount,
    sharesCount,
    isLiked,
    isSaved,
  } = post.engagement;

  return (
    <View style={styles.card}>

      {/* POST HEADER */}

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            `View ${post.author.displayName}'s profile`
          }
          onPress={() => onAuthorPress(post)}
          style={styles.author}
        >
          <UserAvatar
            name={post.author.displayName}
            imageUrl={post.author.avatarUrl}
            role={post.author.role}
            size="md"
          />

          <View style={styles.authorDetails}>

            {/* AUTHOR NAME */}

            <View style={styles.nameRow}>
              <Text
                numberOfLines={1}
                style={styles.authorName}
              >
                {post.author.displayName}
              </Text>

              {post.author.isVerified && (
                <BadgeCheck
                  size={17}
                  color={Palette.primary}
                  accessibilityLabel="Verified account"
                />
              )}
            </View>

            {/* POST METADATA */}

            <View style={styles.metadataRow}>
              <Text
                numberOfLines={1}
                style={styles.metadata}
              >
                {metadata}
              </Text>

              <VisibilityIcon
                size={13}
                color={Palette.textSecondary}
                accessibilityLabel={
                  post.visibility === 'public'
                    ? 'Public post'
                    : 'Community post'
                }
              />
            </View>
          </View>
        </Pressable>

        {/* SAVED POST INDICATOR */}

        {isSaved && (
          <Bookmark
            size={19}
            color={Palette.primary}
            fill={Palette.primaryLight}
            accessibilityLabel="Saved post"
          />
        )}

        {/* POST OPTIONS */}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post options"
          onPress={() => onOptionsPress(post)}
          style={({ pressed }) => [
            styles.optionsButton,
            pressed && styles.pressed,
          ]}
        >
          <Ellipsis
            size={24}
            color={Palette.textSecondary}
          />
        </Pressable>
      </View>

      {/* POST CONTENT */}

      <View style={styles.body}>

        {/* CATEGORY BADGE */}

        {post.category !== 'general' && (
          <View
            style={[
              styles.categoryBadge,
              {
                backgroundColor:
                  category.background,
              },
            ]}
          >
            <CategoryIcon
              size={14}
              color={category.foreground}
            />

            <Text
              style={[
                styles.categoryText,
                {
                  color: category.foreground,
                },
              ]}
            >
              {category.label}
            </Text>
          </View>
        )}

        {/* POST TEXT */}

        {!!post.content && (
          <Text style={styles.content}>
            {visibleContent}
          </Text>
        )}

        {/* EXPAND / COLLAPSE */}

        {isLongPost && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => {
              setExpanded(
                (current) => !current
              );
            }}
          >
            <Text style={styles.readMore}>
              {expanded
                ? 'See less'
                : 'See more'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* POST MEDIA */}

      {post.media.length > 0 && (
        <View style={styles.mediaContainer}>
          {post.media.map((media) => (
            <PostImage
              key={`${media.id}-${media.url}`}
              media={media}
            />
          ))}
        </View>
      )}

      {/* ENGAGEMENT COUNTS */}

      <View style={styles.engagement}>
        <View style={styles.likesContainer}>
          {likesCount > 0 && (
            <View style={styles.reactionIcon}>
              <ThumbsUp
                size={12}
                color={Palette.white}
                strokeWidth={2.2}
              />
            </View>
          )}

          <Text style={styles.engagementText}>
            {likesCount} {likesCount === 1
              ? 'like'
              : 'likes'}
          </Text>
        </View>

        <View style={styles.engagementRight}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              `View ${commentsCount} comments`
            }
            onPress={() => onComment(post)}
          >
            <Text style={styles.engagementText}>
              {commentsCount} {commentsCount === 1
                ? 'comment'
                : 'comments'}
            </Text>
          </Pressable>

          <Text style={styles.engagementText}>
            {sharesCount} {sharesCount === 1
              ? 'share'
              : 'shares'}
          </Text>
        </View>
      </View>

      {/* POST ACTION BUTTONS */}

      <PostActions
        isLiked={isLiked}
        onLike={() => onLike(post)}
        onComment={() => onComment(post)}
        onShare={() => onShare(post)}
      />
    </View>
  );
}

// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.white,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 8,
  },

  author: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  authorDetails: {
    flex: 1,
    gap: 4,
  },

  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  authorName: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
    flexShrink: 1,
  },

  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  metadata: {
    fontSize: 12,
    color: Palette.textSecondary,
    flexShrink: 1,
  },

  optionsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    backgroundColor: Palette.background,
  },

  body: {
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 14,
    gap: 10,
  },

  categoryBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },

  content: {
    fontSize: 15,
    lineHeight: 23,
    color: Palette.text,
  },

  readMore: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.primary,
  },

  mediaContainer: {
    gap: 2,
    backgroundColor: Palette.background,
  },

  postImage: {
    width: '100%',
    backgroundColor: Palette.background,
  },

  imageFallback: {
    width: '100%',
    backgroundColor: Palette.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  fallbackText: {
    fontSize: 13,
    color: Palette.textSecondary,
  },

  engagement: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 8,
  },

  likesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  reactionIcon: {
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  engagementRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },

  engagementText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },
});