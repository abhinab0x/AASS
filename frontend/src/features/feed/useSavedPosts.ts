
import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  useInfiniteQuery,
} from '@tanstack/react-query';

import { isAxiosError } from 'axios';

import { feedService } from '@/services/feed.service';

import { feedKeys } from '@/features/feed/feed.keys';

import { useAuthStore } from '@/stores/auth.store';

import type {
  FeedPost,
} from '@/types/feed';

// ==================================================
// ERROR HANDLING
// ==================================================

function getSavedPostsError(
  error: unknown
): string {
  if (!isAxiosError(error)) {
    return (
      'Unable to load your saved posts. ' +
      'Please try again.'
    );
  }

  if (!error.response) {
    return (
      'Unable to connect to AgroSense. ' +
      'Check your internet connection.'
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
      'to access this collection.'
    );
  }

  if (status === 429) {
    return (
      'Too many requests. ' +
      'Please wait a moment.'
    );
  }

  if (status >= 500) {
    return (
      'AgroSense is temporarily unavailable. ' +
      'Please try again later.'
    );
  }

  return (
    'Unable to load your saved posts. ' +
    'Please try again.'
  );
}

// ==================================================
// SAVED POSTS QUERY HOOK
// ==================================================

export function useSavedPosts(
  enabled = true
) {
  // ------------------------------------------------
  // AUTHENTICATED SESSION
  // ------------------------------------------------

  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const status = useAuthStore(
    (state) => state.status
  );

  const isAuthLoading = useAuthStore(
    (state) => state.isLoading
  );

  const canFetch =
    enabled &&
    status === 'authenticated' &&
    !isAuthLoading &&
    userId !== undefined;

  // ------------------------------------------------
  // LOCAL REQUEST STATE
  // ------------------------------------------------

  const [
    isRefreshing,
    setIsRefreshing,
  ] = useState(false);

  const refreshLock = useRef(false);

  const paginationLock = useRef(false);

  // ------------------------------------------------
  // PAGINATED SAVED POSTS QUERY
  // ------------------------------------------------

  const query = useInfiniteQuery({
    queryKey: feedKeys.saved(
      userId ?? 0
    ),

    queryFn: async ({
      pageParam,
      signal,
    }) => {
      const session =
        useAuthStore.getState();

      if (
        userId === undefined ||
        session.status !== 'authenticated' ||
        session.user?.id !== userId ||
        session.isLoading
      ) {
        throw new Error(
          'Authentication required.'
        );
      }

      return feedService.getSavedPosts(
        pageParam,
        signal
      );
    },

    initialPageParam: 1,

    getNextPageParam: (
      lastPage,
      _allPages,
      lastPageParam
    ) => {
      if (!lastPage.next) {
        return undefined;
      }

      return lastPageParam + 1;
    },

    enabled: canFetch,

    staleTime: 30_000,
  });

  const {
    data,
    error,
    isPending,
    isLoading,
    isError,
    isFetching,
    isRefetchError,
    isFetchNextPageError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = query;

  // ------------------------------------------------
  // FLATTEN AND DEDUPLICATE POSTS
  // ------------------------------------------------

  const posts = useMemo(() => {
    if (!canFetch || !data) {
      return [];
    }

    const uniquePosts =
      new Map<number, FeedPost>();

    for (const page of data.pages) {
      for (const post of page.results) {
        if (!uniquePosts.has(post.id)) {
          uniquePosts.set(
            post.id,
            post
          );
        }
      }
    }

    return Array.from(
      uniquePosts.values()
    );
  }, [canFetch, data]);

  // The backend provides the total number
  // of saved posts across all pages.

  const totalCount = canFetch
    ? data?.pages[0]?.count ?? 0
    : 0;

  // ------------------------------------------------
  // PULL-TO-REFRESH
  // ------------------------------------------------

  const refresh = useCallback(
    async (): Promise<void> => {
      if (
        !canFetch ||
        isFetching ||
        refreshLock.current ||
        paginationLock.current
      ) {
        return;
      }

      refreshLock.current = true;

      setIsRefreshing(true);

      try {
        await refetch();
      } finally {
        refreshLock.current = false;

        setIsRefreshing(false);
      }
    },
    [
      canFetch,
      isFetching,
      refetch,
    ]
  );

  // ------------------------------------------------
  // LOAD NEXT PAGE
  // ------------------------------------------------

  const loadMore = useCallback(
    async (): Promise<void> => {
      if (
        !canFetch ||
        !hasNextPage ||
        isFetching ||
        paginationLock.current ||
        refreshLock.current
      ) {
        return;
      }

      paginationLock.current = true;

      try {
        await fetchNextPage({
          cancelRefetch: false,
        });
      } finally {
        paginationLock.current = false;
      }
    },
    [
      canFetch,
      hasNextPage,
      isFetching,
      fetchNextPage,
    ]
  );

  // ==================================================
  // PUBLIC HOOK INTERFACE
  // ==================================================

  return {
    posts,

    totalCount,

    loadedCount: posts.length,

    isEnabled: canFetch,

    isPending:
      canFetch && isPending,

    isLoading:
      canFetch && isLoading,

    isError:
      canFetch && isError,

    isFetching:
      canFetch && isFetching,

    isRefreshing:
      canFetch && isRefreshing,

    isRefetchError:
      canFetch && isRefetchError,

    isFetchNextPageError:
      canFetch && isFetchNextPageError,

    isFetchingNextPage:
      canFetch && isFetchingNextPage,

    hasNextPage:
      canFetch && (hasNextPage ?? false),

    error:
      canFetch && error
        ? getSavedPostsError(error)
        : null,

    refresh,

    loadMore,
  };
}
