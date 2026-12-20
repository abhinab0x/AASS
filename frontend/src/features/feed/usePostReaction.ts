
import { useCallback, useRef } from 'react';

import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { isAxiosError } from 'axios';

import { feedService } from '@/services/feed.service';
import { useAuthStore } from '@/stores/auth.store';

import {
  getCachedPost,
  applyOptimisticReaction,
  restoreCachedReaction,
  synchronizeCachedReaction,
  cancelPostQueries,
  invalidatePostQueries,
  type ReactionSnapshot,
} from '@/features/feed/feed.cache';

import type { FeedPost } from '@/types/feed';

interface ReactionVariables {
  userId: number;
  postId: number;
  shouldLike: boolean;
  fallback: ReactionSnapshot;
}

interface ReactionContext {
  snapshot: ReactionSnapshot;
}

function isCurrentSession(userId: number): boolean {
  const session = useAuthStore.getState();

  return (
    session.status === 'authenticated' &&
    session.user?.id === userId
  );
}

function getReactionError(error: unknown): string {
  if (!isAxiosError(error)) {
    return 'Unable to update your reaction. Please try again.';
  }

  if (!error.response) {
    return (
      'We could not confirm your reaction. ' +
      'Check your internet connection and refresh your feed.'
    );
  }

  const status = error.response.status;

  if (status === 401) {
    return 'Your session has expired. Please log in again.';
  }

  if (status === 403) {
    return 'You do not have permission to react to this post.';
  }

  if (status === 404) {
    return 'This post is no longer available.';
  }

  if (status === 429) {
    return 'You are reacting too quickly. Please wait a moment.';
  }

  return 'Unable to update your reaction. Please try again.';
}

export function usePostReaction() {
  const queryClient = useQueryClient();

  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const reactionLock = useRef(false);

  const mutation = useMutation<
    FeedPost,
    Error,
    ReactionVariables,
    ReactionContext
  >({
    mutationKey: ['feed', userId, 'reaction'],

    retry: false,

    networkMode: 'always',

    mutationFn: async (variables) => {
      if (!isCurrentSession(variables.userId)) {
        throw new Error('Authentication required.');
      }

      if (variables.shouldLike) {
        return feedService.likePost(
          variables.postId
        );
      }

      return feedService.unlikePost(
        variables.postId
      );
    },

    onMutate: async (variables) => {
      const {
        userId,
        postId,
        shouldLike,
        fallback,
      } = variables;

      if (!isCurrentSession(userId)) {
        throw new Error('Authentication required.');
      }

      await cancelPostQueries(
        queryClient,
        userId,
        postId
      );

      if (!isCurrentSession(userId)) {
        throw new Error('Authentication required.');
      }

      const cachedPost = getCachedPost(
        queryClient,
        userId,
        postId
      );

      const snapshot: ReactionSnapshot =
        cachedPost
          ? {
              isLiked:
                cachedPost.engagement.isLiked,

              likesCount:
                cachedPost.engagement.likesCount,
            }
          : fallback;

      applyOptimisticReaction(
        queryClient,
        userId,
        postId,
        shouldLike
      );

      return {
        snapshot,
      };
    },

    onSuccess: (serverPost, variables) => {
      if (!isCurrentSession(variables.userId)) {
        return;
      }

      synchronizeCachedReaction(
        queryClient,
        variables.userId,
        serverPost
      );
    },

    onError: (_error, variables, context) => {
      if (
        !context ||
        !isCurrentSession(variables.userId)
      ) {
        return;
      }

      restoreCachedReaction(
        queryClient,
        variables.userId,
        variables.postId,
        context.snapshot
      );
    },

    onSettled: async (
      _data,
      _error,
      variables
    ) => {
      if (!isCurrentSession(variables.userId)) {
        return;
      }

      await invalidatePostQueries(
        queryClient,
        variables.userId,
        variables.postId
      );
    },
  });

  const { mutateAsync } = mutation;

  const toggleReaction = useCallback(
    async (post: FeedPost): Promise<void> => {
      if (
        userId === undefined ||
        !isCurrentSession(userId) ||
        reactionLock.current
      ) {
        return;
      }

      reactionLock.current = true;

      try {
        const currentPost =
          getCachedPost(
            queryClient,
            userId,
            post.id
          ) || post;

        await mutateAsync({
          userId,

          postId: currentPost.id,

          shouldLike:
            !currentPost.engagement.isLiked,

          fallback: {
            isLiked:
              currentPost.engagement.isLiked,

            likesCount:
              currentPost.engagement.likesCount,
          },
        });
      } finally {
        reactionLock.current = false;
      }
    },
    [userId, queryClient, mutateAsync]
  );

  return {
    toggleReaction,

    isReacting: mutation.isPending,

    pendingPostId: mutation.isPending
      ? mutation.variables?.postId ?? null
      : null,

    isError: mutation.isError,

    error: mutation.error
      ? getReactionError(mutation.error)
      : null,

    reset: mutation.reset,
  };
}
