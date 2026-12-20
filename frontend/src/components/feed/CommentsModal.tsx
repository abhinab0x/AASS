
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  ArrowLeft,
  RefreshCw,
  MessageCircle,
  WifiOff,
  CheckCircle2,
  AlertCircle,
  ThumbsUp,
  Globe,
  Users,
  Sprout,
  GraduationCap,
  Store,
  CircleHelp,
  BadgeCheck,
} from 'lucide-react-native';

import UserAvatar from '@/components/feed/UserAvatar';
import CommentCard from '@/components/feed/CommentCard';
import CommentComposer from '@/components/feed/CommentComposer';

import { Palette } from '@/constants/design';

import {
  usePostComments,
} from '@/features/feed/usePostComments';

import {
  useCreateComment,
} from '@/features/feed/useCreateComment';

import {
  useAuthStore,
} from '@/stores/auth.store';

import {
  formatRelativeTime,
} from '@/utils/format-time';

import type {
  FeedPost,
  FeedComment,
} from '@/types/feed';

const FOREST = '#123D29';

const POST_PREVIEW_LENGTH = 350;

interface CommentsModalProps {
  visible: boolean;
  post: FeedPost | null;
  onClose: () => void;
}

interface CommentsContentProps {
  post: FeedPost;
  onClose: () => void;
}

export default function CommentsModal({
  visible,
  post,
  onClose,
}: CommentsModalProps) {
  if (!visible || !post) {
    return null;
  }

  return (
    <CommentsContent
      key={post.id}
      post={post}
      onClose={onClose}
    />
  );
}

function CommentsContent({
  post,
  onClose,
}: CommentsContentProps) {
  const user = useAuthStore(
    (state) => state.user
  );

  const {
    comments,
    totalCount,
    isEnabled,
    isPending,
    isError,
    isFetching,
    isRefreshing,
    isRefetchError,
    isFetchNextPageError,
    isFetchingNextPage,
    hasNextPage,
    error: commentsError,
    refresh,
    loadMore,
  } = usePostComments(post.id);

  const {
    submitComment,
    isSubmitting,
    error: submissionError,
    reset: resetSubmission,
    maxLength,
  } = useCreateComment(post.id);

  const [hasDraft, setHasDraft] =
    useState(false);

  const [expanded, setExpanded] =
    useState(false);

  const [publishing, setPublishing] =
    useState(false);

  const closeLock = useRef(false);

  const publishLock = useRef(false);

  const busy =
    isSubmitting || publishing;

  const displayName =
    [
      user?.first_name,
      user?.last_name,
    ]
      .filter(Boolean)
      .join(' ')
      .trim() ||
    user?.username ||
    'Farmer';

  const isLongPost =
    post.content.length >
    POST_PREVIEW_LENGTH;

  const displayedContent =
    isLongPost && !expanded
      ? `${post.content
          .slice(0, POST_PREVIEW_LENGTH)
          .trimEnd()}...`
      : post.content;

  const commentCount =
    isPending || !isEnabled ||
    (isError && comments.length === 0)
      ? post.engagement.commentsCount
      : totalCount;

  const VisibilityIcon =
    post.visibility === 'public'
      ? Globe
      : Users;

  const handleClose = useCallback(() => {
    if (
      busy ||
      publishLock.current ||
      closeLock.current
    ) {
      return;
    }

    Keyboard.dismiss();

    if (!hasDraft) {
      onClose();
      return;
    }

    closeLock.current = true;

    Alert.alert(
      'Discard comment?',
      'Your unpublished comment will be lost.',
      [
        {
          text: 'Keep writing',
          style: 'cancel',
          onPress: () => {
            closeLock.current = false;
          },
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            closeLock.current = false;
            onClose();
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          closeLock.current = false;
        },
      }
    );
  }, [
    busy,
    hasDraft,
    onClose,
  ]);

  const handleSubmit = useCallback(
    async (content: string) => {
      if (publishLock.current) {
        throw new Error(
          'A comment is already being published.'
        );
      }

      publishLock.current = true;

      setPublishing(true);

      try {
        const comment =
          await submitComment(content);

        return comment;
      } finally {
        publishLock.current = false;

        setPublishing(false);
      }
    },
    [submitComment]
  );

  const handleAuthorPress = useCallback(
    (comment: FeedComment) => {
      const { author } = comment;

      const role =
        author.role.charAt(0).toUpperCase() +
        author.role.slice(1);

      Alert.alert(
        author.displayName,
        [
          `Role: ${role}`,
          author.location,
          `@${author.username}`,
        ]
          .filter(Boolean)
          .join('\n')
      );
    },
    []
  );

  const renderComment =
    useCallback<ListRenderItem<FeedComment>>(
      ({ item }) => (
        <CommentCard
          comment={item}
          currentUserId={user?.id}
          onAuthorPress={handleAuthorPress}
        />
      ),
      [
        user?.id,
        handleAuthorPress,
      ]
    );

  function renderCategory() {
    switch (post.category) {
      case 'farm_update':
        return (
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: '#DCFCE7' },
            ]}
          >
            <Sprout
              size={13}
              color="#166534"
            />

            <Text
              style={[
                styles.categoryText,
                { color: '#166534' },
              ]}
            >
              Farm update
            </Text>
          </View>
        );

      case 'question':
        return (
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: '#FEF3C7' },
            ]}
          >
            <CircleHelp
              size={13}
              color="#92400E"
            />

            <Text
              style={[
                styles.categoryText,
                { color: '#92400E' },
              ]}
            >
              Question
            </Text>
          </View>
        );

      case 'expert_advice':
        return (
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: '#DBEAFE' },
            ]}
          >
            <GraduationCap
              size={13}
              color="#1D4ED8"
            />

            <Text
              style={[
                styles.categoryText,
                { color: '#1D4ED8' },
              ]}
            >
              Expert advice
            </Text>
          </View>
        );

      case 'market_update':
        return (
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: '#F3E8FF' },
            ]}
          >
            <Store
              size={13}
              color="#7E22CE"
            />

            <Text
              style={[
                styles.categoryText,
                { color: '#7E22CE' },
              ]}
            >
              Market update
            </Text>
          </View>
        );

      default:
        return null;
    }
  }

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={styles.safeArea}
        edges={[
          'top',
          'bottom',
          'left',
          'right',
        ]}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close comments"
            accessibilityState={{
              disabled: busy,
            }}
            disabled={busy}
            onPress={handleClose}
            style={({ pressed }) => [
              styles.headerButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <ArrowLeft
              size={25}
              color={Palette.white}
            />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>
              Comments
            </Text>

            <Text style={styles.headerSubtitle}>
              Grow together, share knowledge
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh comments"
            disabled={
              isFetching ||
              busy ||
              !isEnabled
            }
            onPress={() => {
              void refresh();
            }}
            style={({ pressed }) => [
              styles.headerButton,
              pressed && styles.pressed,
            ]}
          >
            {isFetching &&
            !isFetchingNextPage ? (
              <ActivityIndicator
                size="small"
                color={Palette.white}
              />
            ) : (
              <RefreshCw
                size={21}
                color={Palette.white}
              />
            )}
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.body}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : undefined
          }
        >
          <FlatList
            style={styles.list}
            contentContainerStyle={
              styles.listContent
            }
            data={comments}
            keyExtractor={(item) =>
              String(item.id)
            }
            renderItem={renderComment}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={7}
            refreshing={isRefreshing}
            onRefresh={() => {
              if (!busy) {
                void refresh();
              }
            }}
            onEndReached={() => {
              if (
                !busy &&
                !isFetchNextPageError
              ) {
                void loadMore();
              }
            }}
            onEndReachedThreshold={0.4}
            ListHeaderComponent={
              <View>
                <View style={styles.postPreview}>
                  <View style={styles.authorRow}>
                    <UserAvatar
                      name={
                        post.author.displayName
                      }
                      imageUrl={
                        post.author.avatarUrl
                      }
                      role={post.author.role}
                      size="md"
                    />

                    <View
                      style={styles.authorDetails}
                    >
                      <View
                        style={styles.authorNameRow}
                      >
                        <Text
                          style={styles.authorName}
                        >
                          {post.author.displayName}
                        </Text>

                        {post.author.isVerified ? (
                          <BadgeCheck
                            size={17}
                            color={Palette.primary}
                            fill={
                              Palette.primaryLight
                            }
                          />
                        ) : null}
                      </View>

                      <View
                        style={styles.metadataRow}
                      >
                        <Text
                          style={styles.metadata}
                        >
                          {formatRelativeTime(
                            post.createdAt
                          )}
                        </Text>

                        <Text
                          style={styles.metadata}
                        >
                          ·
                        </Text>

                        <VisibilityIcon
                          size={13}
                          color={
                            Palette.textSecondary
                          }
                        />

                        <Text
                          style={styles.metadata}
                        >
                          {post.visibility ===
                          'public'
                            ? 'Public'
                            : 'Community'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {renderCategory()}

                  <Text
                    style={styles.postContent}
                  >
                    {displayedContent}
                  </Text>

                  {isLongPost ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{
                        expanded,
                      }}
                      onPress={() =>
                        setExpanded(
                          (value) => !value
                        )
                      }
                      style={styles.expandButton}
                    >
                      <Text
                        style={styles.expandText}
                      >
                        {expanded
                          ? 'See less'
                          : 'See more'}
                      </Text>
                    </Pressable>
                  ) : null}

                  <View
                    style={styles.engagementRow}
                  >
                    <View
                      style={styles.likeContainer}
                    >
                      <View style={styles.likeIcon}>
                        <ThumbsUp
                          size={12}
                          color={Palette.white}
                          fill={Palette.white}
                        />
                      </View>

                      <Text
                        style={styles.engagementText}
                      >
                        {post.engagement.likesCount}
                        {' '}
                        {post.engagement.likesCount === 1
                          ? 'like'
                          : 'likes'}
                      </Text>
                    </View>

                    <Text
                      style={styles.engagementText}
                      accessibilityLiveRegion="polite"
                    >
                      {commentCount}
                      {' '}
                      {commentCount === 1
                        ? 'comment'
                        : 'comments'}
                    </Text>
                  </View>
                </View>

                <View style={styles.separator}/>

                <View
                  style={styles.discussionHeader}
                >
                  <View
                    style={styles.discussionTitleRow}
                  >
                    <MessageCircle
                      size={19}
                      color={Palette.primary}
                    />

                    <Text
                      style={styles.discussionTitle}
                    >
                      Community discussion
                    </Text>
                  </View>

                  <Text
                    style={styles.discussionOrder}
                  >
                    Oldest first
                  </Text>
                </View>

                {isRefetchError &&
                comments.length > 0 ? (
                  <View style={styles.warningBanner}>
                    <AlertCircle
                      size={18}
                      color="#92400E"
                    />

                    <Text
                      style={styles.warningText}
                    >
                      Showing previously loaded
                      comments. Pull down to refresh.
                    </Text>
                  </View>
                ) : null}
              </View>
            }
            ListEmptyComponent={
              !isEnabled ? (
                <View style={styles.emptyState}>
                  <WifiOff
                    size={34}
                    color={Palette.textSecondary}
                  />

                  <Text style={styles.emptyTitle}>
                    Discussion unavailable
                  </Text>

                  <Text style={styles.emptyText}>
                    An authenticated session is
                    required to view comments.
                  </Text>
                </View>
              ) : isPending ? (
                <View
                  accessibilityLabel="Loading comments"
                  accessibilityState={{
                    busy: true,
                  }}
                  style={styles.skeletonContainer}
                >
                  {[1, 2, 3].map((item) => (
                    <View
                      key={item}
                      style={styles.skeletonRow}
                    >
                      <View
                        style={styles.skeletonAvatar}
                      />

                      <View
                        style={styles.skeletonBubble}
                      >
                        <View
                          style={styles.skeletonName}
                        />

                        <View
                          style={styles.skeletonLine}
                        />

                        <View
                          style={styles.skeletonShortLine}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              ) : isError ? (
                <View style={styles.emptyState}>
                  <View style={styles.errorIcon}>
                    <WifiOff
                      size={34}
                      color={Palette.textSecondary}
                    />
                  </View>

                  <Text style={styles.emptyTitle}>
                    Unable to load comments
                  </Text>

                  <Text style={styles.emptyText}>
                    {commentsError ||
                      'Please try again.'}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      void refresh();
                    }}
                    style={({ pressed }) => [
                      styles.retryButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <RefreshCw
                      size={17}
                      color={Palette.white}
                    />

                    <Text style={styles.retryText}>
                      Try again
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIcon}>
                    <MessageCircle
                      size={35}
                      color={Palette.primary}
                    />
                  </View>

                  <Text style={styles.emptyTitle}>
                    Start the conversation
                  </Text>

                  <Text style={styles.emptyText}>
                    Be the first to share your
                    thoughts. Great things grow
                    together.
                  </Text>
                </View>
              )
            }
            ListFooterComponent={
              isFetchingNextPage ? (
                <View style={styles.footer}>
                  <ActivityIndicator
                    size="small"
                    color={Palette.primary}
                  />

                  <Text style={styles.footerText}>
                    Loading more comments...
                  </Text>
                </View>
              ) : isFetchNextPageError ? (
                <View style={styles.footer}>
                  <Text style={styles.footerText}>
                    Unable to load more comments.
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => {
                      void loadMore();
                    }}
                    style={styles.retryButton}
                  >
                    <RefreshCw
                      size={16}
                      color={Palette.white}
                    />

                    <Text style={styles.retryText}>
                      Retry
                    </Text>
                  </Pressable>
                </View>
              ) : comments.length > 0 &&
                !hasNextPage ? (
                <View style={styles.footer}>
                  <CheckCircle2
                    size={23}
                    color={Palette.primary}
                  />

                  <Text style={styles.footerText}>
                    You&apos;re all caught up!
                  </Text>
                </View>
              ) : undefined
            }
          />

          <CommentComposer
            name={displayName}
            role={user?.role || 'farmer'}
            maxLength={maxLength}
            isSubmitting={busy}
            disabled={
              !isEnabled ||
              (isError && comments.length === 0)
            }
            error={submissionError}
            onSubmit={handleSubmit}
            onClearError={resetSubmission}
            onDraftChange={setHasDraft}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: FOREST,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FOREST,
    paddingHorizontal: 8,
    paddingVertical: 9,
    gap: 6,
  },

  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
    gap: 3,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Palette.white,
  },

  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#BBF7D0',
  },

  body: {
    flex: 1,
    backgroundColor: Palette.white,
  },

  list: {
    flex: 1,
    backgroundColor: Palette.white,
  },

  listContent: {
    flexGrow: 1,
    paddingBottom: 12,
  },

  postPreview: {
    paddingHorizontal: 16,
    paddingTop: 17,
    paddingBottom: 14,
    backgroundColor: Palette.white,
    gap: 13,
  },

  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  authorDetails: {
    flex: 1,
    gap: 5,
  },

  authorNameRow: {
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
    flexWrap: 'wrap',
    gap: 5,
  },

  metadata: {
    fontSize: 12,
    color: Palette.textSecondary,
  },

  categoryBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },

  postContent: {
    fontSize: 15,
    lineHeight: 23,
    color: Palette.text,
  },

  expandButton: {
    alignSelf: 'flex-start',
    minHeight: 30,
    justifyContent: 'center',
  },

  expandText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.primary,
  },

  engagementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    gap: 10,
  },

  likeContainer: {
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

  separator: {
    height: 8,
    backgroundColor: Palette.background,
  },

  discussionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    gap: 8,
  },

  discussionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  discussionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Palette.text,
  },

  discussionOrder: {
    fontSize: 11,
    fontWeight: '500',
    color: Palette.textSecondary,
  },

  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    gap: 9,
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#92400E',
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
    paddingVertical: 44,
    gap: 12,
  },

  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },

  errorIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },

  emptyText: {
    fontSize: 13,
    lineHeight: 21,
    color: Palette.textSecondary,
    textAlign: 'center',
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: Palette.primary,
    marginTop: 5,
    gap: 8,
  },

  retryText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.white,
  },

  skeletonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 18,
  },

  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },

  skeletonAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E5E7EB',
  },

  skeletonBubble: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    padding: 13,
    gap: 10,
  },

  skeletonName: {
    height: 11,
    width: '42%',
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
  },

  skeletonLine: {
    height: 10,
    width: '100%',
    borderRadius: 5,
    backgroundColor: '#E5E7EB',
  },

  skeletonShortLine: {
    height: 10,
    width: '68%',
    borderRadius: 5,
    backgroundColor: '#E5E7EB',
  },

  footer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    gap: 9,
  },

  footerText: {
    fontSize: 12,
    color: Palette.textSecondary,
    textAlign: 'center',
  },

  pressed: {
    opacity: 0.65,
  },

  disabled: {
    opacity: 0.5,
  },
});
