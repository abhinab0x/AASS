
import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  useInfiniteQuery,
} from '@tanstack/react-query';

import { feedService } from '@/services/feed.service';

import { feedKeys } from '@/features/feed/feed.keys';

import { useAuthStore } from '@/stores/auth.store';

import type { FeedPost } from '@/types/feed';


// ==========================================
// REAL COMMUNITY FEED HOOK
// ==========================================

export function useRealFeed() {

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
    status === 'authenticated' &&
    userId !== undefined &&
    !isAuthLoading;


  // ========================================
  // FETCH PAGINATED FEED
  // ========================================

  const {
    data,
    error,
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

    queryKey: feedKeys.home(userId ?? 0),

    queryFn: ({ pageParam, signal }) =>
      feedService.getPosts(
        pageParam,
        signal
      ),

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

  });


  // ========================================
  // FLATTEN AND DEDUPLICATE POSTS
  // ========================================

  const posts = useMemo(() => {

    const uniquePosts =
      new Map<number, FeedPost>();

    for (const page of data?.pages ?? []) {

      for (const post of page.results) {

        if (!uniquePosts.has(post.id)) {
          uniquePosts.set(post.id, post);
        }

      }

    }

    return Array.from(uniquePosts.values());

  }, [data]);


  // ========================================
  // TOTAL POST COUNT
  // ========================================

  const totalCount =
    data?.pages[0]?.count ?? 0;


  // ========================================
  // PULL TO REFRESH
  // ========================================

  const refresh = useCallback(async () => {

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

  }, [canFetch, isFetching, refetch]);


  // ========================================
  // LOAD NEXT PAGE
  // ========================================

  const loadMore = useCallback(async () => {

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

  }, [
    canFetch,
    hasNextPage,
    isFetching,
    fetchNextPage,
  ]);


  // ========================================
  // PUBLIC HOOK INTERFACE
  // ========================================

  return {

    posts,

    totalCount,

    error,

    isLoading,

    isError,

    isFetching,

    isRefreshing,

    isRefetchError,

    isFetchNextPageError,

    isFetchingNextPage,

    hasNextPage,

    refresh,

    loadMore,

  };

}
