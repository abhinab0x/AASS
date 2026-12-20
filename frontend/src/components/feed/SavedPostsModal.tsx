
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Pressable,
  Share,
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
  Bookmark,
  BookOpen,
  Sprout,
  Lock,
  RefreshCw,
  WifiOff,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react-native';

import PostCard from '@/components/feed/PostCard';
import FeedSkeleton from '@/components/feed/FeedSkeleton';
import CommentsModal from '@/components/feed/CommentsModal';

import { Palette } from '@/constants/design';

import {
  useSavedPosts,
} from '@/features/feed/useSavedPosts';

import {
  usePostSave,
} from '@/features/feed/usePostSave';

import {
  usePostReaction,
} from '@/features/feed/usePostReaction';

import type {
  FeedPost,
} from '@/types/feed';

// ==================================================
// COMPONENT PROPS
// ==================================================

interface SavedPostsModalProps {
  visible: boolean;
  onClose: () => void;
}

// ==================================================
// MODAL ENTRY POINT
// ==================================================

export default function SavedPostsModal({
  visible,
  onClose,
}: SavedPostsModalProps) {
  if (!visible) {
    return null;
  }

  return (
    <SavedPostsContent
      onClose={onClose}
    />
  );
}

// ==================================================
// SAVED POSTS CONTENT
// ==================================================

function SavedPostsContent({
  onClose,
}: {
  onClose: () => void;
}) {
  const {
    posts,
    totalCount,
    loadedCount,
    isEnabled,
    isPending,
    isError,
    isFetching,
    isRefreshing,
    isRefetchError,
    isFetchNextPageError,
    isFetchingNextPage,
    hasNextPage,
    error: collectionError,
    refresh,
    loadMore,
  } = useSavedPosts();

  const {
    toggleSave,
    isSaving,
    pendingPostId: savingPostId,
    error: saveError,
    reset: resetSave,
  } = usePostSave();

  const {
    toggleReaction,
    isReacting,
    pendingPostId: reactingPostId,
    error: reactionError,
    reset: resetReaction,
  } = usePostReaction();

  // ==================================================
  // SCREEN STATE
  // ==================================================

  const engagementLock = useRef(false);

  const isBusy =
    isSaving || isReacting;

  const [
    selectedPost,
    setSelectedPost,
  ] = useState<FeedPost | null>(null);

  const activeCommentsPost =
    selectedPost
      ? posts.find(
          (post) => post.id === selectedPost.id
        ) ?? selectedPost
      : null;

  const mutationError =
    saveError || reactionError;

  // ==================================================
  // CLOSE SCREEN
  // ==================================================

  const handleClose = useCallback(() => {
    if (
      isBusy ||
      engagementLock.current
    ) {
      return;
    }

    onClose();
  }, [
    isBusy,
    onClose,
  ]);

  // ==================================================
  // REFRESH AND PAGINATION
  // ==================================================

  const handleRefresh = useCallback(() => {
    if (
      isBusy ||
      engagementLock.current
    ) {
      return;
    }

    void refresh();
  }, [
    isBusy,
    refresh,
  ]);

  const handleLoadMore = useCallback(() => {
    if (
      isBusy ||
      engagementLock.current
    ) {
      return;
    }

    void loadMore();
  }, [
    isBusy,
    loadMore,
  ]);

  // ==================================================
  // REACTION HANDLER
  // ==================================================

  const handleLike = useCallback(
    async (post: FeedPost) => {
      if (
        !isEnabled ||
        isBusy ||
        engagementLock.current
      ) {
        return;
      }

      engagementLock.current = true;

      try {
        resetReaction();
        resetSave();

        await toggleReaction(post);
      } catch {
        // The mutation hook handles rollback
        // and exposes the error message.
      } finally {
        engagementLock.current = false;
      }
    },
    [
      isEnabled,
      isBusy,
      resetReaction,
      resetSave,
      toggleReaction,
    ]
  );

  // ==================================================
  // SAVE AND UNSAVE HANDLER
  // ==================================================

  const handleSave = useCallback(
    async (post: FeedPost) => {
      if (
        !isEnabled ||
        isBusy ||
        engagementLock.current
      ) {
        return;
      }

      engagementLock.current = true;

      try {
        resetSave();
        resetReaction();

        await toggleSave(post);
      } catch {
        // Preserve the collection on failure.
        // The mutation hook restores the
        // previous bookmark state.
      } finally {
        engagementLock.current = false;
      }
    },
    [
      isEnabled,
      isBusy,
      resetSave,
      resetReaction,
      toggleSave,
    ]
  );

  // ==================================================
  // CONFIRM REMOVAL
  // ==================================================

  const confirmSaveAction = useCallback(
    (post: FeedPost) => {
      if (
        !isEnabled ||
        isBusy ||
        engagementLock.current
      ) {
        return;
      }

      if (!post.engagement.isSaved) {
        void handleSave(post);
        return;
      }

      Alert.alert(
        'Remove from saved posts?',
        'This post will be removed from your personal collection. You can save it again from the community feed.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => {
              void handleSave(post);
            },
          },
        ]
      );
    },
    [
      isEnabled,
      isBusy,
      handleSave,
    ]
  );

  // ==================================================
  // AUTHOR INFORMATION
  // ==================================================

  const handleAuthorPress = useCallback(
    (post: FeedPost) => {
      const { author } = post;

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

  // ==================================================
  // COMMENTS
  // ==================================================

  const handleComment = useCallback(
    (post: FeedPost) => {
      if (
        isBusy ||
        engagementLock.current
      ) {
        return;
      }

      setSelectedPost(post);
    },
    [isBusy]
  );

  const closeComments = useCallback(() => {
    setSelectedPost(null);
  }, []);

  // ==================================================
  // SHARE
  // ==================================================

  const handleShare = useCallback(
    async (post: FeedPost) => {
      try {
        await Share.share({
          message:
            `${post.author.displayName}\n\n` +
            `${post.content}\n\n` +
            'Shared from AgroSense 🌱',
        });
      } catch {
        Alert.alert(
          'Unable to share',
          'Please try again.'
        );
      }
    },
    []
  );

  // ==================================================
  // POST OPTIONS
  // ==================================================

  const handleOptions = useCallback(
    (post: FeedPost) => {
      if (
        isBusy ||
        engagementLock.current
      ) {
        return;
      }

      Alert.alert(
        'Post options',
        'Manage this post',
        [
          {
            text: post.engagement.isSaved
              ? 'Unsave post'
              : 'Save post',

            onPress: () => {
              confirmSaveAction(post);
            },
          },
          {
            text: 'Share',

            onPress: () => {
              void handleShare(post);
            },
          },
          {
            text: 'Cancel',
            style: 'cancel',
          },
        ]
      );
    },
    [
      isBusy,
      confirmSaveAction,
      handleShare,
    ]
  );

  // ==================================================
  // CLEAR MUTATION ERRORS
  // ==================================================

  const clearErrors = useCallback(() => {
    resetSave();
    resetReaction();
  }, [
    resetSave,
    resetReaction,
  ]);

  // ==================================================
  // RENDER SAVED POST
  // ==================================================

  const renderPost =
    useCallback<ListRenderItem<FeedPost>>(
      ({ item }) => {
        const isUpdating =
          isSaving &&
          savingPostId === item.id;

        return (
          <View style={styles.postWrapper}>
            <View style={styles.postCard}>
              <PostCard
                post={item}
                isReacting={
                  isReacting &&
                  reactingPostId === item.id
                }
                reactionDisabled={
                  isBusy || !isEnabled
                }
                onAuthorPress={
                  handleAuthorPress
                }
                onOptionsPress={
                  handleOptions
                }
                onLike={(post) => {
                  void handleLike(post);
                }}
                onComment={handleComment}
                onShare={(post) => {
                  void handleShare(post);
                }}
              />

              <View style={styles.postFooter}>
                <View style={styles.savedLabel}>
                  <Bookmark
                    size={15}
                    color={Palette.primary}
                    fill={
                      item.engagement.isSaved
                        ? Palette.primaryLight
                        : 'none'
                    }
                  />

                  <Text
                    style={styles.savedLabelText}
                  >
                    {isUpdating
                      ? 'Updating collection...'
                      : item.engagement.isSaved
                      ? 'In your collection'
                      : 'Not currently saved'}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    item.engagement.isSaved
                      ? 'Remove saved post'
                      : 'Save post'
                  }
                  accessibilityState={{
                    disabled:
                      isBusy || !isEnabled,
                    busy: isUpdating,
                  }}
                  disabled={
                    isBusy || !isEnabled
                  }
                  onPress={() =>
                    confirmSaveAction(item)
                  }
                  style={({ pressed }) => [
                    styles.unsaveButton,

                    pressed &&
                      styles.pressed,

                    isBusy &&
                      styles.disabled,
                  ]}
                >
                  {isUpdating ? (
                    <ActivityIndicator
                      size="small"
                      color={Palette.primary}
                    />
                  ) : (
                    <Text
                      style={
                        styles.unsaveButtonText
                      }
                    >
                      {item.engagement.isSaved
                        ? 'Unsave'
                        : 'Save again'}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        );
      },
      [
        isEnabled,
        isSaving,
        savingPostId,
        isReacting,
        reactingPostId,
        isBusy,
        handleAuthorPress,
        handleOptions,
        handleLike,
        handleComment,
        handleShare,
        confirmSaveAction,
      ]
    );

  // ==================================================
  // SCREEN INTERFACE
  // ==================================================

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={styles.container}
        edges={[
          'top',
          'left',
          'right',
          'bottom',
        ]}
      >
        {/* HEADER */}

        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close saved posts"
            disabled={isBusy}
            onPress={handleClose}
            style={({ pressed }) => [
              styles.headerButton,
              pressed && styles.pressed,
              isBusy && styles.disabled,
            ]}
          >
            <ArrowLeft
              size={25}
              color={Palette.white}
            />
          </Pressable>

          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>
              Saved posts
            </Text>

            <Text style={styles.headerSubtitle}>
              Your personal collection
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh saved posts"
            disabled={
              isBusy ||
              isFetching ||
              !isEnabled
            }
            onPress={handleRefresh}
            style={({ pressed }) => [
              styles.headerButton,
              pressed && styles.pressed,
              (isBusy || !isEnabled) &&
                styles.disabled,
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

        {/* MUTATION ERROR */}

        {mutationError && !isBusy ? (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={styles.errorBanner}
          >
            <AlertCircle
              size={20}
              color={Palette.error}
            />

            <Text style={styles.errorBannerText}>
              {mutationError}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss error"
              onPress={clearErrors}
              style={styles.dismissButton}
            >
              <X
                size={19}
                color="#991B1B"
              />
            </Pressable>
          </View>
        ) : null}

        {/* COLLECTION */}

        <FlatList
          style={styles.list}
          contentContainerStyle={
            styles.listContent
          }
          data={posts}
          keyExtractor={(item) =>
            String(item.id)
          }
          renderItem={renderPost}
          showsVerticalScrollIndicator={false}
          initialNumToRender={5}
          maxToRenderPerBatch={5}
          windowSize={7}
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          onEndReached={() => {
            if (!isFetchNextPageError) {
              handleLoadMore();
            }
          }}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            <View>
              {/* KNOWLEDGE LIBRARY HERO */}

              <View style={styles.heroWrapper}>
                <View style={styles.hero}>
                  <View style={styles.heroTop}>
                    <View
                      style={styles.heroIcon}
                    >
                      <BookOpen
                        size={28}
                        color="#BBF7D0"
                      />
                    </View>

                    <Sprout
                      size={42}
                      color="#86EFAC"
                      strokeWidth={1.4}
                    />
                  </View>

                  <Text style={styles.heroTitle}>
                    Your knowledge library
                  </Text>

                  <Text
                    style={styles.heroDescription}
                  >
                    Save what inspires you.
                    Revisit what helps you grow.
                  </Text>

                  <View
                    style={styles.heroDivider}
                  />

                  <View style={styles.heroStats}>
                    <View>
                      <Text
                        style={styles.heroCount}
                      >
                        {!isEnabled ||
                        isPending ||
                        (isError &&
                          loadedCount === 0)
                          ? '—'
                          : totalCount}
                      </Text>

                      <Text
                        style={styles.heroLabel}
                      >
                        Saved posts
                      </Text>
                    </View>

                    <View
                      style={styles.privacyBadge}
                    >
                      <Lock
                        size={13}
                        color="#BBF7D0"
                      />

                      <Text
                        style={styles.privacyText}
                      >
                        Private collection
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* COLLECTION HEADING */}

              <View
                style={styles.collectionHeading}
              >
                <Text
                  style={styles.collectionTitle}
                >
                  YOUR COLLECTION
                </Text>

                <Text
                  style={styles.collectionCount}
                >
                  {!isEnabled
                    ? 'Unavailable'
                    : isPending
                    ? 'Loading...'
                    : isError &&
                      loadedCount === 0
                    ? 'Unavailable'
                    : `${loadedCount} of ${totalCount}`}
                </Text>
              </View>

              {/* STALE DATA WARNING */}

              {isRefetchError &&
              loadedCount > 0 ? (
                <View
                  style={styles.warningBanner}
                >
                  <WifiOff
                    size={18}
                    color="#92400E"
                  />

                  <Text
                    style={styles.warningText}
                  >
                    Showing your previously
                    loaded collection. Refresh
                    to check for updates.
                  </Text>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            !isEnabled ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Lock
                    size={32}
                    color={Palette.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  Collection unavailable
                </Text>

                <Text style={styles.emptyText}>
                  Your authenticated session
                  is required to access
                  saved posts.
                </Text>
              </View>
            ) : isPending ? (
              <FeedSkeleton />
            ) : isError ? (
              <View style={styles.emptyState}>
                <View style={styles.errorIcon}>
                  <WifiOff
                    size={34}
                    color={Palette.textSecondary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  Unable to load your library
                </Text>

                <Text style={styles.emptyText}>
                  {collectionError ||
                    'Please try again.'}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  disabled={isBusy || isFetching}
                  onPress={handleRefresh}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <RefreshCw
                    size={18}
                    color={Palette.white}
                  />

                  <Text
                    style={styles.primaryButtonText}
                  >
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Bookmark
                    size={36}
                    color={Palette.primary}
                  />
                </View>

                <Text style={styles.emptyTitle}>
                  Your library awaits
                </Text>

                <Text style={styles.emptyText}>
                  Save helpful farming tips,
                  expert advice and community
                  posts to find them here
                  whenever you need them.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleClose}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <ArrowLeft
                    size={18}
                    color={Palette.white}
                  />

                  <Text
                    style={styles.primaryButtonText}
                  >
                    Back to community
                  </Text>
                </Pressable>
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
                  Loading more saved posts...
                </Text>
              </View>
            ) : isFetchNextPageError ? (
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  Unable to load more posts.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  disabled={isBusy || isFetching}
                  onPress={handleLoadMore}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                    isBusy && styles.disabled,
                  ]}
                >
                  <RefreshCw
                    size={16}
                    color={Palette.white}
                  />

                  <Text
                    style={styles.primaryButtonText}
                  >
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : loadedCount > 0 &&
              !hasNextPage &&
              !isRefetchError ? (
              <View style={styles.footer}>
                <View style={styles.footerIcon}>
                  <CheckCircle2
                    size={27}
                    color={Palette.primary}
                  />
                </View>

                <Text style={styles.footerTitle}>
                  You&apos;re all caught up!
                </Text>

                <Text style={styles.footerText}>
                  Keep learning. Keep growing.
                </Text>
              </View>
            ) : undefined
          }
        />

        {/* COMMENTS INTERFACE */}

        <CommentsModal
          visible={activeCommentsPost !== null}
          post={activeCommentsPost}
          onClose={closeComments}
        />
      </SafeAreaView>
    </Modal>
  );
}

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#123D29',
  },

  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 10,
  },

  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  headerTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Palette.white,
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#A7D7B9',
  },

  // LIST

  list: {
    flex: 1,
    backgroundColor: Palette.background,
  },

  listContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },

  // KNOWLEDGE LIBRARY HERO

  heroWrapper: {
    backgroundColor: '#123D29',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 20,
  },

  hero: {
    backgroundColor: '#20543B',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#34694C',
    padding: 22,
    gap: 14,
  },

  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#34694C',
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroTitle: {
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
    color: Palette.white,
    letterSpacing: -0.5,
  },

  heroDescription: {
    fontSize: 14,
    lineHeight: 22,
    color: '#D1FAE5',
  },

  heroDivider: {
    height: 1,
    backgroundColor: '#47765C',
    marginVertical: 2,
  },

  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  heroCount: {
    fontSize: 32,
    fontWeight: '800',
    color: Palette.white,
    fontVariant: ['tabular-nums'],
  },

  heroLabel: {
    fontSize: 12,
    color: '#D1FAE5',
    marginTop: 3,
  },

  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#34694C',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },

  privacyText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#BBF7D0',
  },

  // COLLECTION HEADING

  collectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 17,
    gap: 8,
  },

  collectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textSecondary,
    letterSpacing: 1,
  },

  collectionCount: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.primary,
  },

  // SAVED POST CARDS

  postWrapper: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },

  postCard: {
    backgroundColor: Palette.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    overflow: 'hidden',
  },

  postFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAF9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },

  savedLabel: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  savedLabelText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: Palette.primaryDark,
  },

  unsaveButton: {
    minHeight: 44,
    minWidth: 82,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  unsaveButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.textSecondary,
  },

  // ERROR AND WARNING BANNERS

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 10,
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
  },

  errorBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#991B1B',
  },

  dismissButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 13,
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#92400E',
  },

  // EMPTY STATES

  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 42,
    gap: 14,
  },

  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },

  errorIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },

  emptyText: {
    fontSize: 14,
    lineHeight: 23,
    color: Palette.textSecondary,
    textAlign: 'center',
  },

  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 22,
    backgroundColor: Palette.primary,
    borderRadius: 13,
    marginTop: 8,
    gap: 9,
  },

  primaryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.white,
  },

  // INTERACTION STATES

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },

  // FOOTER

  footer: {
    paddingHorizontal: 24,
    paddingVertical: 30,
    alignItems: 'center',
    gap: 9,
  },

  footerIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },

  footerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Palette.text,
  },

  footerText: {
    fontSize: 13,
    lineHeight: 20,
    color: Palette.textSecondary,
    textAlign: 'center',
  },
});
