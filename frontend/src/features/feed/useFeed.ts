import { useCallback, useState } from 'react';

import { mockFeed } from '@/features/feed/mock-feed';

import type { FeedPost } from '@/types/feed';

export function useFeed() {
  const [posts, setPosts] = useState<FeedPost[]>(
    () => mockFeed
  );

  const toggleLike = useCallback((postId: number) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => {
        if (post.id !== postId) {
          return post;
        }

        const isLiked = !post.engagement.isLiked;

        return {
          ...post,

          engagement: {
            ...post.engagement,

            isLiked,

            likesCount: Math.max(
              0,
              post.engagement.likesCount +
                (isLiked ? 1 : -1)
            ),
          },
        };
      })
    );
  }, []);

  const toggleSave = useCallback((postId: number) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => {
        if (post.id !== postId) {
          return post;
        }

        return {
          ...post,

          engagement: {
            ...post.engagement,
            isSaved: !post.engagement.isSaved,
          },
        };
      })
    );
  }, []);

  return {
    posts,
    toggleLike,
    toggleSave,
  };
}