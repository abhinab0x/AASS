
import {
  useCallback,
  useRef,
} from 'react';

import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { isAxiosError } from 'axios';

import { feedService } from '@/services/feed.service';

import { useAuthStore } from '@/stores/auth.store';

import {
  getCachedPost,
  applyOptimisticSave,
  restoreCachedSave,
  synchronizeCachedSave,
  cancelPostQueries,
  invalidatePostQueries,
  type SaveSnapshot,
} from '@/features/feed/feed.cache';

import type { FeedPost } from '@/types/feed';

// ==================================================
// TYPES
// ==================================================

interface SaveVariables {
  userId: number;
  postId: number;
  shouldSave: boolean;
  fallback: SaveSnapshot;
}

interface SaveContext {
  snapshot: SaveSnapshot;
}

// ==================================================
// SESSION VALIDATION
// ==================================================

function isCurrentSession(
  userId: number
): boolean {
  const session = useAuthStore.getState();

  return (
    session.status === 'authenticated' &&
    session.user?.id === userId &&
    !session.isLoading
  );
}

// ==================================================
// ERROR HANDLING
// ==================================================

function getSaveError(
  error: unknown
): string {
  if (!isAxiosError(error)) {
    return (
      'Unable to update your saved posts. ' +
      'Please try again.'
    );
  }

  if (!error.response) {
    return (
      'We could not confirm your bookmark update. ' +
      'Check your internet connection and ' +
      'refresh your feed.'
    );
  }

  const status = error.response.status;

  if (status === 401) {
    return (
      'Your session has expired. ' +
      'Please log in again.'
    );
  }

  if (status === 403) {
    return (
      'You do not have permission ' +
      'to save this post.'
    );
  }

  if (status === 404) {
    return 'This post is no longer available.';
  }

  if (status === 429) {
    return (
      'Too many bookmark requests. ' +
      'Please wait a moment.'
    );
  }

  if (status >= 500) {
    return (
      'We could not confirm your bookmark update. ' +
      'Refresh your feed before trying again.'
    );
  }

  return (
    'Unable to update your saved posts. ' +
    'Please try again.'
  );
}

// ==================================================
// SAVE AND UNSAVE HOOK
// ==================================================

export function usePostSave() {
  const queryClient = useQueryClient();

  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const saveLock = useRef(false);

  const mutation = useMutation<
    FeedPost,
    Error,
    SaveVariables,
    SaveContext
  >({
    mutationKey: [
      'feed',
      userId,
      'save',
    ],

    retry: false,

    networkMode: 'always',

    // ----------------------------------------------
    // SEND REQUEST TO BACKEND
    // ----------------------------------------------

    mutationFn: async (variables) => {
      if (
        !isCurrentSession(variables.userId)
      ) {
        throw new Error(
          'Authentication required.'
        );
      }

      if (variables.shouldSave) {
        return feedService.savePost(
          variables.postId
        );
      }

      return feedService.unsavePost(
        variables.postId
      );
    },

    // ----------------------------------------------
    // OPTIMISTIC CACHE UPDATE
    // ----------------------------------------------

    onMutate: async (variables) => {
      const {
        userId,
        postId,
        shouldSave,
        fallback,
      } = variables;

      if (!isCurrentSession(userId)) {
        throw new Error(
          'Authentication required.'
        );
      }

      // Prevent existing requests from
      // immediately overwriting the update.

      await cancelPostQueries(
        queryClient,
        userId,
        postId
      );

      // Verify that the authenticated session
      // did not change during cancellation.

      if (!isCurrentSession(userId)) {
        throw new Error(
          'Authentication required.'
        );
      }

      const cachedPost = getCachedPost(
        queryClient,
        userId,
        postId
      );

      // Preserve only the previous bookmark
      // state, not the entire post.

      const snapshot: SaveSnapshot =
        cachedPost
          ? {
              isSaved:
                cachedPost.engagement.isSaved,
            }
          : fallback;

      // Immediately update every existing
      // cached representation of this post.

      applyOptimisticSave(
        queryClient,
        userId,
        postId,
        shouldSave
      );

      return {
        snapshot,
      };
    },

    // ----------------------------------------------
    // SERVER CONFIRMED SUCCESS
    // ----------------------------------------------

    onSuccess: (
      serverPost,
      variables
    ) => {
      if (
        !isCurrentSession(variables.userId)
      ) {
        return;
      }

      synchronizeCachedSave(
        queryClient,
        variables.userId,
        serverPost
      );
    },

    // ----------------------------------------------
    // ROLLBACK ON FAILURE
    // ----------------------------------------------

    onError: (
      _error,
      variables,
      context
    ) => {
      if (
        !context ||
        !isCurrentSession(variables.userId)
      ) {
        return;
      }

      restoreCachedSave(
        queryClient,
        variables.userId,
        variables.postId,
        context.snapshot
      );
    },

    // ----------------------------------------------
    // RECONCILE WITH SERVER
    // ----------------------------------------------

    onSettled: async (
      _data,
      _error,
      variables
    ) => {
      if (
        !isCurrentSession(variables.userId)
      ) {
        return;
      }

      // Refresh affected active queries and
      // invalidate inactive cached lists.
      //
      // This also reconciles membership in
      // the paginated Saved Posts collection.

      await invalidatePostQueries(
        queryClient,
        variables.userId,
        variables.postId
      );
    },
  });

  const { mutateAsync } = mutation;

  // ==================================================
  // PUBLIC TOGGLE ACTION
  // ==================================================

  const toggleSave = useCallback(
    async (
      post: FeedPost
    ): Promise<void> => {
      if (
        userId === undefined ||
        !isCurrentSession(userId) ||
        saveLock.current
      ) {
        return;
      }

      if (
        !Number.isSafeInteger(post.id) ||
        post.id <= 0
      ) {
        throw new Error(
          'Invalid post.'
        );
      }

      // Acquire the lock synchronously to
      // prevent duplicate rapid-tap requests.

      saveLock.current = true;

      try {
        // Prefer the latest cached state
        // instead of a potentially stale
        // post supplied by the UI.

        const currentPost =
          getCachedPost(
            queryClient,
            userId,
            post.id
          ) || post;

        await mutateAsync({
          userId,

          postId: currentPost.id,

          shouldSave:
            !currentPost.engagement.isSaved,

          fallback: {
            isSaved:
              currentPost.engagement.isSaved,
          },
        });
      } finally {
        saveLock.current = false;
      }
    },
    [
      userId,
      queryClient,
      mutateAsync,
    ]
  );

  // ==================================================
  // PUBLIC HOOK INTERFACE
  // ==================================================

  return {
    toggleSave,

    isSaving: mutation.isPending,

    pendingPostId: mutation.isPending
      ? mutation.variables?.postId ?? null
      : null,

    isError: mutation.isError,

    error: mutation.error
      ? getSaveError(mutation.error)
      : null,

    reset: mutation.reset,
  };
}
