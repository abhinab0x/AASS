import { useCallback } from 'react';

import {
  Alert,
  FlatList,
  Share,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Sprout,
  CheckCircle2,
} from 'lucide-react-native';

import SocialHeader from '@/components/layout/SocialHeader';
import FeedComposer from '@/components/feed/FeedComposer';
import PostCard from '@/components/feed/PostCard';

import { Palette } from '@/constants/design';
import { useAuthStore } from '@/stores/auth.store';
import { useFeed } from '@/features/feed/useFeed';

import type { FeedPost } from '@/types/feed';

// ==========================================
// HOME SCREEN
// ==========================================

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);

  const {
    posts,
    toggleLike,
    toggleSave,
  } = useFeed();

  const displayName =
    user?.first_name?.trim() ||
    user?.username ||
    'Farmer';

  // ==========================================
  // HEADER ACTIONS
  // ==========================================

  function handleSearch() {
    Alert.alert(
      'Search',
      'Community search is coming soon.'
    );
  }

  function handleMessages() {
    Alert.alert(
      'Messages',
      'Private messaging is coming soon.'
    );
  }

  // ==========================================
  // COMPOSER ACTIONS
  // ==========================================

  function handleCompose() {
    Alert.alert(
      'Create post',
      'Post creation will be available soon.'
    );
  }

  function handlePhoto() {
    Alert.alert(
      'Add photo',
      'Photo uploads will be available soon.'
    );
  }

  function handleFarmUpdate() {
    Alert.alert(
      'Farm update',
      'Share your farming progress in the upcoming post composer.'
    );
  }

  function handleQuestion() {
    Alert.alert(
      'Ask an expert',
      'Agricultural questions will be supported in the upcoming post composer.'
    );
  }

  // ==========================================
  // AUTHOR PROFILE
  // ==========================================

  const handleAuthorPress = useCallback(
    (post: FeedPost) => {
      Alert.alert(
        post.author.displayName,
        [
          `Role: ${post.author.role}`,
          post.author.location,
          'This is a demonstration profile.',
        ]
          .filter(Boolean)
          .join('\n')
      );
    },
    []
  );

  // ==========================================
  // LIKE / UNLIKE
  // ==========================================

  const handleLike = useCallback(
    (post: FeedPost) => {
      toggleLike(post.id);
    },
    [toggleLike]
  );

  // ==========================================
  // COMMENTS
  // ==========================================

  const handleComment = useCallback(
    (post: FeedPost) => {
      Alert.alert(
        'Comments',
        `${post.engagement.commentsCount} sample comments.\n\nThe comment screen is coming soon.`
      );
    },
    []
  );

  // ==========================================
  // NATIVE SHARE
  // ==========================================

  const handleShare = useCallback(
    async (post: FeedPost) => {
      try {
        await Share.share({
          message:
            `${post.author.displayName}\n\n` +
            `${post.content}\n\n` +
            'Shared from AgroSense (demo post)',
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

  // ==========================================
  // POST OPTIONS
  // ==========================================

  const handleOptions = useCallback(
    (post: FeedPost) => {
      Alert.alert(
        'Post options',
        'Choose an action',
        [
          {
            text: post.engagement.isSaved
              ? 'Unsave post'
              : 'Save post',

            onPress: () => {
              toggleSave(post.id);
            },
          },

          {
            text: 'Share post',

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
    [toggleSave, handleShare]
  );

  // ==========================================
  // RENDER FEED ITEM
  // ==========================================

  const renderPost: ListRenderItem<FeedPost> =
    useCallback(
      ({ item }) => (
        <PostCard
          post={item}
          onAuthorPress={handleAuthorPress}
          onOptionsPress={handleOptions}
          onLike={handleLike}
          onComment={handleComment}
          onShare={handleShare}
        />
      ),
      [
        handleAuthorPress,
        handleOptions,
        handleLike,
        handleComment,
        handleShare,
      ]
    );

  // ==========================================
  // SCREEN UI
  // ==========================================

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={styles.container}
    >
      <StatusBar style="light" />

      {/* SOCIAL HEADER */}

      <SocialHeader
        onSearch={handleSearch}
        onMessages={handleMessages}
      />

      {/* COMMUNITY NEWS FEED */}

      <FlatList
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={7}
        ItemSeparatorComponent={() => (
          <View style={styles.separator} />
        )}
        ListHeaderComponent={
          <View>
            {/* POST COMPOSER */}

            <FeedComposer
              name={displayName}
              role={user?.role || 'farmer'}
              onCompose={handleCompose}
              onPhoto={handlePhoto}
              onFarmUpdate={handleFarmUpdate}
              onQuestion={handleQuestion}
            />

            {/* FEED HEADING */}

            <View style={styles.feedHeading}>
              <Text style={styles.feedTitle}>
                COMMUNITY FEED
              </Text>

              <Text style={styles.demoLabel}>
                Demo content
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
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
              Community posts will appear here.
            </Text>
          </View>
        }
        ListFooterComponent={
          posts.length > 0 ? (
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
    </SafeAreaView>
  );
}

// ==========================================
// STYLES
// ==========================================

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

  // FEED HEADING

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

  demoLabel: {
    fontSize: 11,
    color: Palette.textSecondary,
  },

  // EMPTY STATE

  emptyState: {
    padding: 36,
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
  },

  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },

  emptyText: {
    fontSize: 14,
    color: Palette.textSecondary,
    textAlign: 'center',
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
  },
});