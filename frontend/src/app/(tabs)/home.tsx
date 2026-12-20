
import {
  useCallback,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  Sprout,
  CheckCircle2,
  WifiOff,
  RefreshCw,
  AlertCircle,
  Bookmark,
  X,
} from 'lucide-react-native';

import SocialHeader from '@/components/layout/SocialHeader';

import FeedComposer from '@/components/feed/FeedComposer';
import PostCard from '@/components/feed/PostCard';
import FeedSkeleton from '@/components/feed/FeedSkeleton';
import CommentsModal from '@/components/feed/CommentsModal';

import CreatePostModal, {
  type PostDraft,
} from '@/components/feed/CreatePostModal';

import { Palette } from '@/constants/design';

import { useAuthStore } from '@/stores/auth.store';

import {
  useRealFeed,
} from '@/features/feed/useRealFeed';

import {
  useCreatePost,
} from '@/features/feed/useCreatePost';

import {
  usePostReaction,
} from '@/features/feed/usePostReaction';

import {
  usePostSave,
} from '@/features/feed/usePostSave';

import type {
  FeedPost,
  PostCategory,
} from '@/types/feed';

export default function HomeScreen() {
  const user = useAuthStore(
    (state) => state.user
  );

  // ==================================================
  // REAL FEED
  // ==================================================

  const {
    posts,
    totalCount,
    isLoading,
    isError,
    isRefreshing,
    isRefetchError,
    isFetchNextPageError,
    isFetchingNextPage,
    hasNextPage,
    refresh,
    loadMore,
  } = useRealFeed();

  // ==================================================
  // CREATE POST
  // ==================================================

  const {
    publishPost,
    isPublishing,
    error: publishError,
    reset: resetPublish,
  } = useCreatePost();

  // ==================================================
  // POST REACTIONS
  // ==================================================

  const {
    toggleReaction,
    isReacting,
    pendingPostId,
    error: reactionError,
    reset: resetReaction,
  } = usePostReaction();

  // ==================================================
  // SAVE AND UNSAVE POSTS
  // ==================================================

  const {
    toggleSave,
    isSaving,
    error: saveError,
    reset: resetSave,
  } = usePostSave();

  // Coordinate engagement mutations within
  // this screen.

  const engagementLock = useRef(false);

  const isEngagementBusy =
    isReacting || isSaving;

  // ==================================================
  // LOCAL SCREEN STATE
  // ==================================================

  const [
    composerVisible,
    setComposerVisible,
  ] = useState(false);

  const [
    initialCategory,
    setInitialCategory,
  ] = useState<PostCategory>('general');

  const [
    selectedPost,
    setSelectedPost,
  ] = useState<FeedPost | null>(null);

  const [
    saveFeedback,
    setSaveFeedback,
  ] = useState<string | null>(null);

  const activeCommentsPost =
    selectedPost
      ? posts.find(
          (post) => post.id === selectedPost.id
        ) ?? selectedPost
      : null;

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

  // ==================================================
  // POST COMPOSER HANDLERS
  // ==================================================

  const openComposer = useCallback(
    (
      category: PostCategory = 'general'
    ) => {
      resetPublish();

      setInitialCategory(category);

      setComposerVisible(true);
    },
    [resetPublish]
  );

  const closeComposer = useCallback(
    () => {
      setComposerVisible(false);

      resetPublish();
    },
    [resetPublish]
  );

  const handlePublish = useCallback(
    async (draft: PostDraft) => {
      await publishPost(draft);

      setComposerVisible(false);

      resetPublish();
    },
    [
      publishPost,
      resetPublish,
    ]
  );

  // ==================================================
  // HEADER ACTIONS
  // ==================================================

  const handleSearch = useCallback(() => {
    Alert.alert(
      'Search',
      'Community search is coming soon.'
    );
  }, []);

  const handleMessages = useCallback(() => {
    Alert.alert(
      'Messages',
      'Private messaging is coming soon.'
    );
  }, []);

  // ==================================================
  // COMPOSER SHORTCUTS
  // ==================================================

  const handleCompose = useCallback(() => {
    openComposer('general');
  }, [openComposer]);

  const handlePhoto = useCallback(() => {
    Alert.alert(
      'Share a photo',
      'Photo uploads will be available in an upcoming update.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Write a post',
          onPress: () =>
            openComposer('general'),
        },
      ]
    );
  }, [openComposer]);

  const handleFarmUpdate = useCallback(() => {
    openComposer('farm_update');
  }, [openComposer]);

  const handleQuestion = useCallback(() => {
    openComposer('question');
  }, [openComposer]);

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
  // LIKE AND UNLIKE
  // ==================================================

  const handleLike = useCallback(
    async (post: FeedPost) => {
      if (
        isEngagementBusy ||
        engagementLock.current
      ) {
        return;
      }

      engagementLock.current = true;

      try {
        resetReaction();

        await toggleReaction(post);
      } catch {
        // The reaction hook restores the
        // previous state and exposes the error.
      } finally {
        engagementLock.current = false;
      }
    },
    [
      isEngagementBusy,
      toggleReaction,
      resetReaction,
    ]
  );

  // ==================================================
  // SAVE AND UNSAVE
  // ==================================================

  const handleSave = useCallback(
    async (post: FeedPost) => {
      if (
        isEngagementBusy ||
        engagementLock.current
      ) {
        return;
      }

      const session = useAuthStore.getState();

      if (
        session.status !== 'authenticated' ||
        session.isLoading ||
        session.user?.id === undefined ||
        session.user.id !== user?.id
      ) {
        return;
      }

      const sessionUserId = session.user.id;

      engagementLock.current = true;

      setSaveFeedback(null);

      resetSave();

      try {
        await toggleSave(post);

        const currentSession =
          useAuthStore.getState();

        if (
          currentSession.status ===
            'authenticated' &&
          currentSession.user?.id ===
            sessionUserId
        ) {
          // Use neutral confirmation because the
          // mutation determines its target state
          // from the latest cached post.

          setSaveFeedback(
            'Your saved posts have been updated.'
          );
        }
      } catch {
        // The save hook restores the previous
        // bookmark state and exposes the error.

        setSaveFeedback(null);
      } finally {
        engagementLock.current = false;
      }
    },
    [
      isEngagementBusy,
      toggleSave,
      resetSave,
      user?.id,
    ]
  );

  // ==================================================
  // COMMENTS
  // ==================================================

  const handleComment = useCallback(
    (post: FeedPost) => {
      if (engagementLock.current) {
        return;
      }

      setSelectedPost(post);
    },
    []
  );

  const closeComments = useCallback(() => {
    setSelectedPost(null);
  }, []);

  // ==================================================
  // SHARE POST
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
        isEngagementBusy ||
        engagementLock.current
      ) {
        Alert.alert(
          'Please wait',
          'Your previous update is still processing.'
        );

        return;
      }

      Alert.alert(
        'Post options',
        'Choose an action',
        [
          {
            text: post.engagement.isSaved
              ? 'Unsave post'
              : 'Save post',

            onPress: () => {
              void handleSave(post);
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
      isEngagementBusy,
      handleSave,
      handleShare,
    ]
  );

  // ==================================================
  // FEED ITEM RENDERER
  // ==================================================

  const renderPost =
    useCallback<ListRenderItem<FeedPost>>(
      ({ item }) => (
        <PostCard
          post={item}
          isReacting={
            isReacting &&
            pendingPostId === item.id
          }
          reactionDisabled={
            isEngagementBusy
          }
          onAuthorPress={handleAuthorPress}
          onOptionsPress={handleOptions}
          onLike={(post) => {
            void handleLike(post);
          }}
          onComment={handleComment}
          onShare={(post) => {
            void handleShare(post);
          }}
        />
      ),
      [
        isReacting,
        isEngagementBusy,
        pendingPostId,
        handleAuthorPress,
        handleOptions,
        handleLike,
        handleComment,
        handleShare,
      ]
    );

  // ==================================================
  // HOME SCREEN
  // ==================================================

  return (
    <SafeAreaView
      style={styles.container}
      edges={[
        'top',
        'left',
        'right',
      ]}
    >
      <StatusBar style="light" />

      <SocialHeader
        onSearch={handleSearch}
        onMessages={handleMessages}
      />

      {/* REACTION ERROR */}

      {reactionError && !isReacting ? (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.reactionErrorBanner}
        >
          <AlertCircle
            size={20}
            color={Palette.error}
          />

          <Text
            style={styles.reactionErrorText}
          >
            {reactionError}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss reaction error"
            onPress={resetReaction}
            style={styles.dismissButton}
          >
            <X
              size={19}
              color="#991B1B"
            />
          </Pressable>
        </View>
      ) : null}

      {/* BOOKMARK PROCESSING */}

      {isSaving ? (
        <View
          accessibilityLiveRegion="polite"
          style={styles.saveProgressBanner}
        >
          <ActivityIndicator
            size="small"
            color={Palette.primary}
          />

          <Text style={styles.saveProgressText}>
            Updating your saved posts...
          </Text>
        </View>
      ) : null}

      {/* BOOKMARK ERROR */}

      {saveError && !isSaving ? (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.reactionErrorBanner}
        >
          <AlertCircle
            size={20}
            color={Palette.error}
          />

          <Text
            style={styles.reactionErrorText}
          >
            {saveError}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss bookmark error"
            onPress={resetSave}
            style={styles.dismissButton}
          >
            <X
              size={19}
              color="#991B1B"
            />
          </Pressable>
        </View>
      ) : null}

      {/* BOOKMARK SUCCESS */}

      {saveFeedback &&
      !isSaving &&
      !saveError ? (
        <View
          accessibilityLiveRegion="polite"
          style={styles.saveSuccessBanner}
        >
          <View style={styles.saveSuccessIcon}>
            <Bookmark
              size={20}
              color={Palette.primary}
              fill={Palette.primaryLight}
            />
          </View>

          <View style={styles.saveSuccessContent}>
            <Text style={styles.saveSuccessTitle}>
              Collection updated
            </Text>

            <Text style={styles.saveSuccessText}>
              {saveFeedback}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss bookmark confirmation"
            onPress={() =>
              setSaveFeedback(null)
            }
            style={styles.dismissButton}
          >
            <X
              size={19}
              color={Palette.primary}
            />
          </Pressable>
        </View>
      ) : null}

      {/* COMMUNITY FEED */}

      <FlatList
        style={styles.feed}
        contentContainerStyle={
          styles.feedContent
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
        onRefresh={() => {
          if (
            !isEngagementBusy &&
            !engagementLock.current
          ) {
            setSaveFeedback(null);

            void refresh();
          }
        }}
        onEndReached={() => {
          if (
            !isEngagementBusy &&
            !engagementLock.current &&
            !isFetchNextPageError
          ) {
            void loadMore();
          }
        }}
        onEndReachedThreshold={0.4}
        ItemSeparatorComponent={() => (
          <View style={styles.separator} />
        )}
        ListHeaderComponent={
          <View>
            <FeedComposer
              name={displayName}
              role={user?.role || 'farmer'}
              onCompose={handleCompose}
              onPhoto={handlePhoto}
              onFarmUpdate={handleFarmUpdate}
              onQuestion={handleQuestion}
            />

            <View style={styles.feedHeading}>
              <Text style={styles.feedTitle}>
                COMMUNITY FEED
              </Text>

              <Text style={styles.feedCount}>
                {isLoading
                  ? 'Loading...'
                  : isError &&
                    posts.length === 0
                  ? 'Unavailable'
                  : `${totalCount} ${
                      totalCount === 1
                        ? 'post'
                        : 'posts'
                    }`}
              </Text>
            </View>

            {isRefetchError &&
            posts.length > 0 ? (
              <View style={styles.warningBanner}>
                <WifiOff
                  size={18}
                  color="#92400E"
                />

                <Text style={styles.warningText}>
                  Showing previously loaded
                  posts. Pull down to try again.
                </Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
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
                Unable to load your feed
              </Text>

              <Text style={styles.emptyText}>
                Something went wrong while
                loading community posts.
                Please try again.
              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={isEngagementBusy}
                onPress={() => {
                  if (!engagementLock.current) {
                    void refresh();
                  }
                }}
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.pressed,
                  isEngagementBusy &&
                    styles.disabled,
                ]}
              >
                <RefreshCw
                  size={18}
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
                <Sprout
                  size={36}
                  color={Palette.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                Nothing growing here yet
              </Text>

              <Text style={styles.emptyText}>
                Community posts will appear
                here. Every great community
                starts with a seed.
              </Text>

              <Pressable
                accessibilityRole="button"
                onPress={handleCompose}
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Sprout
                  size={18}
                  color={Palette.white}
                />

                <Text style={styles.retryText}>
                  Create the first post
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
                Loading more posts...
              </Text>
            </View>
          ) : isFetchNextPageError ? (
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Unable to load more posts.
              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={isEngagementBusy}
                onPress={() => {
                  if (!engagementLock.current) {
                    void loadMore();
                  }
                }}
                style={({ pressed }) => [
                  styles.retryButton,
                  pressed && styles.pressed,
                  isEngagementBusy &&
                    styles.disabled,
                ]}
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
          ) : posts.length > 0 &&
            !hasNextPage ? (
            <View style={styles.footer}>
              <View style={styles.footerIcon}>
                <CheckCircle2
                  size={28}
                  color={Palette.primary}
                />
              </View>

              <Text style={styles.footerTitle}>
                You&apos;re all caught up!
              </Text>

              <Text style={styles.footerText}>
                Great things grow together.
              </Text>
            </View>
          ) : undefined
        }
      />

      {/* CREATE POST MODAL */}

      <CreatePostModal
        visible={composerVisible}
        name={displayName}
        role={user?.role || 'farmer'}
        initialCategory={initialCategory}
        isPublishing={isPublishing}
        error={publishError}
        onClose={closeComposer}
        onPublish={handlePublish}
        onClearError={resetPublish}
      />

      {/* COMMENTS MODAL */}

      <CommentsModal
        visible={activeCommentsPost !== null}
        post={activeCommentsPost}
        onClose={closeComments}
      />
    </SafeAreaView>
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

  feed: {
    flex: 1,
    backgroundColor: Palette.background,
  },

  feedContent: {
    paddingBottom: 16,
  },

  separator: {
    height: 8,
    backgroundColor: Palette.background,
  },

  feedHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 8,
  },

  feedTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textSecondary,
    letterSpacing: 1,
  },

  feedCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.primary,
  },

  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#92400E',
  },

  reactionErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FEF2F2',
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
  },

  reactionErrorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#991B1B',
  },

  dismissButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // BOOKMARK PROGRESS

  saveProgressBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: '#F0FDF4',
    borderBottomWidth: 1,
    borderBottomColor: '#BBF7D0',
  },

  saveProgressText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Palette.primaryDark,
  },

  // BOOKMARK SUCCESS

  saveSuccessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: '#F0FDF4',
    borderBottomWidth: 1,
    borderBottomColor: '#BBF7D0',
  },

  saveSuccessIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  saveSuccessContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },

  saveSuccessTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Palette.primaryDark,
  },

  saveSuccessText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#166534',
  },

  // EMPTY AND ERROR STATES

  emptyState: {
    paddingHorizontal: 36,
    paddingVertical: 48,
    alignItems: 'center',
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
    fontSize: 19,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },

  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.textSecondary,
    textAlign: 'center',
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.primary,
    borderRadius: 12,
    paddingHorizontal: 22,
    minHeight: 46,
    marginTop: 8,
    gap: 8,
  },

  retryText: {
    color: Palette.white,
    fontSize: 14,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.8,
  },

  disabled: {
    opacity: 0.5,
  },

  // FEED FOOTER

  footer: {
    paddingHorizontal: 24,
    paddingVertical: 32,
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
    fontWeight: '700',
    color: Palette.text,
  },

  footerText: {
    fontSize: 13,
    color: Palette.textSecondary,
    textAlign: 'center',
  },
});
