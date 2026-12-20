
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
  PostMedia,
  PostCategory,
} from '@/types/feed';

interface CategoryConfig {
  label: string;
  icon: LucideIcon;
  color: string;
  background: string;
}

const CATEGORY_CONFIG: Record<
  PostCategory,
  CategoryConfig
> = {
  general: {
    label: 'General',
    icon: MessageSquare,
    color: '#4B5563',
    background: '#F3F4F6',
  },

  farm_update: {
    label: 'Farm update',
    icon: Sprout,
    color: '#166534',
    background: '#DCFCE7',
  },

  question: {
    label: 'Question',
    icon: CircleHelp,
    color: '#92400E',
    background: '#FEF3C7',
  },

  expert_advice: {
    label: 'Expert advice',
    icon: GraduationCap,
    color: '#1D4ED8',
    background: '#DBEAFE',
  },

  market_update: {
    label: 'Market update',
    icon: Store,
    color: '#7E22CE',
    background: '#F3E8FF',
  },
};

interface PostCardProps {
  post: FeedPost;
  isReacting?: boolean;
  reactionDisabled?: boolean;
  onAuthorPress: (post: FeedPost) => void;
  onOptionsPress: (post: FeedPost) => void;
  onLike: (post: FeedPost) => void;
  onComment: (post: FeedPost) => void;
  onShare: (post: FeedPost) => void;
}

const CONTENT_PREVIEW_LENGTH = 220;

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
      ? Math.min(
          2,
          Math.max(
            0.8,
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

        <Text style={styles.imageFallbackText}>
          Image unavailable
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: media.url }}
      style={[
        styles.postImage,
        { aspectRatio },
      ]}
      resizeMode="cover"
      accessibilityLabel={
        media.altText || 'Post image'
      }
      onError={() => setFailed(true)}
    />
  );
}

export default function PostCard({
  post,
  isReacting = false,
  reactionDisabled = false,
  onAuthorPress,
  onOptionsPress,
  onLike,
  onComment,
  onShare,
}: PostCardProps) {
  const [expanded, setExpanded] =
    useState(false);

  const category =
    CATEGORY_CONFIG[post.category] ||
    CATEGORY_CONFIG.general;

  const CategoryIcon = category.icon;

  const VisibilityIcon =
    post.visibility === 'public'
      ? Globe
      : Users;

  const relativeTime = formatRelativeTime(
    post.createdAt
  );

  const metadata = [
    post.author.location,
    relativeTime,
  ]
    .filter(Boolean)
    .join(' · ');

  const isLongPost =
    post.content.length >
    CONTENT_PREVIEW_LENGTH;

  const displayedContent =
    isLongPost && !expanded
      ? `${post.content
          .slice(0, CONTENT_PREVIEW_LENGTH)
          .trimEnd()}...`
      : post.content;

  const {
    likesCount,
    commentsCount,
    sharesCount,
    isLiked,
    isSaved,
  } = post.engagement;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            `View ${post.author.displayName}'s profile`
          }
          onPress={() => onAuthorPress(post)}
          style={({ pressed }) => [
            styles.authorButton,
            pressed && styles.pressed,
          ]}
        >
          <UserAvatar
            name={post.author.displayName}
            imageUrl={post.author.avatarUrl}
            role={post.author.role}
            size="md"
          />

          <View style={styles.authorDetails}>
            <View style={styles.nameRow}>
              <Text
                style={styles.authorName}
                numberOfLines={1}
              >
                {post.author.displayName}
              </Text>

              {post.author.isVerified ? (
                <BadgeCheck
                  size={17}
                  color={Palette.primary}
                  fill={Palette.primaryLight}
                />
              ) : null}
            </View>

            <View style={styles.metadataRow}>
              <Text
                style={styles.metadata}
                numberOfLines={1}
              >
                {metadata}
              </Text>

              <VisibilityIcon
                size={13}
                color={Palette.textSecondary}
              />
            </View>
          </View>
        </Pressable>

        {isSaved ? (
          <Bookmark
            size={19}
            color={Palette.primary}
            fill={Palette.primaryLight}
          />
        ) : null}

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

      <View style={styles.body}>
        {post.category !== 'general' ? (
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
              color={category.color}
            />

            <Text
              style={[
                styles.categoryText,
                { color: category.color },
              ]}
            >
              {category.label}
            </Text>
          </View>
        ) : null}

        <Text style={styles.content}>
          {displayedContent}
        </Text>

        {isLongPost ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              setExpanded((value) => !value)
            }
          >
            <Text style={styles.seeMore}>
              {expanded
                ? 'See less'
                : 'See more'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {post.media.length > 0 ? (
        <View style={styles.mediaContainer}>
          {post.media.map((media) => (
            <PostImage
              key={`${media.id}-${media.url}`}
              media={media}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.engagementRow}>
        <View
          style={styles.likesContainer}
          accessibilityLiveRegion="polite"
        >
          {likesCount > 0 ? (
            <View style={styles.likeIcon}>
              <ThumbsUp
                size={12}
                color={Palette.white}
                fill={Palette.white}
              />
            </View>
          ) : null}

          <Text
            style={[
              styles.engagementText,
              isLiked && styles.likedText,
            ]}
          >
            {likesCount}{' '}
            {likesCount === 1
              ? 'like'
              : 'likes'}
          </Text>
        </View>

        <View style={styles.otherEngagement}>
          <Pressable
            accessibilityRole="button"
            onPress={() => onComment(post)}
            hitSlop={8}
          >
            <Text style={styles.engagementText}>
              {commentsCount}{' '}
              {commentsCount === 1
                ? 'comment'
                : 'comments'}
            </Text>
          </Pressable>

          {sharesCount > 0 ? (
            <Text style={styles.engagementText}>
              {sharesCount}{' '}
              {sharesCount === 1
                ? 'share'
                : 'shares'}
            </Text>
          ) : null}
        </View>
      </View>

      <PostActions
        isLiked={isLiked}
        isReacting={isReacting}
        reactionDisabled={reactionDisabled}
        onLike={() => onLike(post)}
        onComment={() => onComment(post)}
        onShare={() => onShare(post)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.white,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 10,
  },

  authorButton: {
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
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },

  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  metadata: {
    flexShrink: 1,
    fontSize: 12,
    color: Palette.textSecondary,
  },

  optionsButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.65,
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
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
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

  seeMore: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.primary,
  },

  mediaContainer: {
    gap: 3,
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

  imageFallbackText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },

  engagementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },

  likesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  likeIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  engagementText: {
    fontSize: 12,
    color: Palette.textSecondary,
  },

  likedText: {
    color: Palette.primary,
    fontWeight: '600',
  },

  otherEngagement: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
});
