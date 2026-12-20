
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

import type { FeedComment } from '@/types/feed';

function getCommentsError(
  error: unknown
): string {
  if (!isAxiosError(error)) {
    return 'Unable to load comments. Please try again.';
  }

  if (!error.response) {
    return (
      'Unable to connect to AgroSense. ' +
      'Please check your internet connection.'
    );
  }

  const status = error.response.status;

  if (status === 401) {
    return 'Your session has expired. Please log in again.';
  }

  if (status === 403) {
    return 'You do not have permission to view these comments.';
  }

  if (status === 404) {
    return 'This post is no longer available.';
  }

  if (status === 429) {
    return 'Too many requests. Please wait a moment.';
  }

  return 'Unable to load comments. Please try again.';
}

export function usePostComments(
  postId: number | null,
  enabled = true
) {
  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const status = useAuthStore(
    (state) => state.status
  );

  const isAuthLoading = useAuthStore(
    (state) => state.isLoading
  );

  const [isRefreshing, setIsRefreshing] =
    useState(false);

  const refreshLock = useRef(false);
  const paginationLock = useRef(false);

  const canFetch =
    enabled &&
    status === 'authenticated' &&
    !isAuthLoading &&
    userId !== undefined &&
    postId !== null &&
    Number.isSafeInteger(postId) &&
    postId > 0;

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
  } = useInfiniteQuery({
    queryKey: feedKeys.comments(
      userId ?? 0,
      postId ?? 0
    ),

    queryFn: async ({
      pageParam,
      signal,
    }) => {
      const session = useAuthStore.getState();

      if (
        postId === null ||
        postId <= 0 ||
        !Number.isSafeInteger(postId) ||
        userId === undefined ||
        session.status !== 'authenticated' ||
        session.user?.id !== userId ||
        session.isLoading
      ) {
        throw new Error(
          'Authentication or post unavailable.'
        );
      }

      return feedService.getComments(
        postId,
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

  const comments = useMemo<
    FeedComment[]
  >(() => {
    if (!data) {
      return [];
    }

    const uniqueComments = new Map<
      number,
      FeedComment
    >();

    for (const page of data.pages) {
      for (const comment of page.results) {
        if (!uniqueComments.has(comment.id)) {
          uniqueComments.set(
            comment.id,
            comment
          );
        }
      }
    }

    return Array.from(
      uniqueComments.values()
    );
  }, [data]);

  const totalCount =
    data?.pages[0]?.count ?? 0;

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

  return {
    comments,
    totalCount,

    loadedCount: comments.length,

    isEnabled: canFetch,

    isPending: canFetch && isPending,

    isLoading: canFetch && isLoading,

    isError: canFetch && isError,

    isFetching,

    isRefreshing,

    isRefetchError,

    isFetchNextPageError,

    isFetchingNextPage,

    hasNextPage: hasNextPage ?? false,

    error: error
      ? getCommentsError(error)
      : null,

    refresh,

    loadMore,
  };
}
