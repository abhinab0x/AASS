
import type {
  InfiniteData,
  QueryClient,
} from '@tanstack/react-query';

import { feedKeys } from '@/features/feed/feed.keys';

import type {
  FeedPost,
  FeedResponse,
  PostEngagement,
} from '@/types/feed';

type FeedListData =
  | InfiniteData<FeedResponse>
  | FeedResponse;

type PostUpdater = (
  post: FeedPost
) => FeedPost;

export interface ReactionSnapshot {
  isLiked: boolean;
  likesCount: number;
}

export interface SaveSnapshot {
  isSaved: boolean;
}

// ==================================================
// INTERNAL CACHE UTILITIES
// ==================================================

function isInfiniteFeed(
  data: FeedListData
): data is InfiniteData<FeedResponse> {
  return 'pages' in data;
}

function updatePage(
  page: FeedResponse,
  postId: number,
  updater: PostUpdater
): FeedResponse {
  let changed = false;

  const results = page.results.map((post) => {
    if (post.id !== postId) {
      return post;
    }

    const updatedPost = updater(post);

    if (updatedPost !== post) {
      changed = true;
    }

    return updatedPost;
  });

  return changed
    ? {
        ...page,
        results,
      }
    : page;
}

function updateListData(
  data: FeedListData | undefined,
  postId: number,
  updater: PostUpdater
): FeedListData | undefined {
  if (!data) {
    return data;
  }

  if (isInfiniteFeed(data)) {
    let changed = false;

    const pages = data.pages.map((page) => {
      const updatedPage = updatePage(
        page,
        postId,
        updater
      );

      if (updatedPage !== page) {
        changed = true;
      }

      return updatedPage;
    });

    return changed
      ? {
          ...data,
          pages,
        }
      : data;
  }

  return updatePage(
    data,
    postId,
    updater
  );
}

// ==================================================
// READ CACHED POST
// ==================================================

export function getCachedPost(
  queryClient: QueryClient,
  userId: number,
  postId: number
): FeedPost | undefined {
  const homeData =
    queryClient.getQueryData<FeedListData>(
      feedKeys.home(userId)
    );

  if (homeData) {
    const pages = isInfiniteFeed(homeData)
      ? homeData.pages
      : [homeData];

    for (const page of pages) {
      const post = page.results.find(
        (item) => item.id === postId
      );

      if (post) {
        return post;
      }
    }
  }

  const detail =
    queryClient.getQueryData<FeedPost>(
      feedKeys.detail(userId, postId)
    );

  if (detail && detail.id === postId) {
    return detail;
  }

  const cachedLists =
    queryClient.getQueriesData<FeedListData>({
      queryKey: feedKeys.lists(userId),
    });

  for (const [, data] of cachedLists) {
    if (!data) {
      continue;
    }

    const pages = isInfiniteFeed(data)
      ? data.pages
      : [data];

    for (const page of pages) {
      const post = page.results.find(
        (item) => item.id === postId
      );

      if (post) {
        return post;
      }
    }
  }

  return undefined;
}

// ==================================================
// UPDATE CACHED POST
// ==================================================

export function updateCachedPost(
  queryClient: QueryClient,
  userId: number,
  postId: number,
  updater: PostUpdater
): void {
  queryClient.setQueriesData<FeedListData>(
    {
      queryKey: feedKeys.lists(userId),
    },
    (data) =>
      updateListData(
        data,
        postId,
        updater
      )
  );

  queryClient.setQueryData<FeedPost>(
    feedKeys.detail(userId, postId),
    (post) => {
      if (!post || post.id !== postId) {
        return post;
      }

      return updater(post);
    }
  );
}

// ==================================================
// UPDATE CACHED ENGAGEMENT
// ==================================================

export function updateCachedEngagement(
  queryClient: QueryClient,
  userId: number,
  postId: number,
  updater: (
    engagement: PostEngagement
  ) => PostEngagement
): void {
  updateCachedPost(
    queryClient,
    userId,
    postId,
    (post) => {
      const engagement = updater(
        post.engagement
      );

      if (engagement === post.engagement) {
        return post;
      }

      return {
        ...post,
        engagement,
      };
    }
  );
}

// ==================================================
// REACTION UTILITIES
// ==================================================

// Preserve the original four-argument signature
// used by usePostReaction.ts.

export function applyOptimisticReaction(
  queryClient: QueryClient,
  userId: number,
  postId: number,
  shouldLike: boolean
): void {
  updateCachedEngagement(
    queryClient,
    userId,
    postId,
    (engagement) => {
      if (engagement.isLiked === shouldLike) {
        return engagement;
      }

      return {
        ...engagement,

        isLiked: shouldLike,

        likesCount: Math.max(
          0,
          engagement.likesCount +
            (shouldLike ? 1 : -1)
        ),
      };
    }
  );
}

export function restoreCachedReaction(
  queryClient: QueryClient,
  userId: number,
  postId: number,
  snapshot: ReactionSnapshot
): void {
  updateCachedEngagement(
    queryClient,
    userId,
    postId,
    (engagement) => ({
      ...engagement,

      isLiked: snapshot.isLiked,

      likesCount: snapshot.likesCount,
    })
  );
}

// Preserve the original three-argument signature
// used by usePostReaction.ts.

export function synchronizeCachedReaction(
  queryClient: QueryClient,
  userId: number,
  serverPost: FeedPost
): void {
  updateCachedEngagement(
    queryClient,
    userId,
    serverPost.id,
    (engagement) => ({
      ...engagement,

      isLiked:
        serverPost.engagement.isLiked,

      likesCount:
        serverPost.engagement.likesCount,
    })
  );
}

// ==================================================
// BOOKMARK UTILITIES
// ==================================================

export function applyOptimisticSave(
  queryClient: QueryClient,
  userId: number,
  postId: number,
  shouldSave: boolean
): void {
  updateCachedEngagement(
    queryClient,
    userId,
    postId,
    (engagement) => {
      if (engagement.isSaved === shouldSave) {
        return engagement;
      }

      return {
        ...engagement,

        isSaved: shouldSave,
      };
    }
  );
}

export function restoreCachedSave(
  queryClient: QueryClient,
  userId: number,
  postId: number,
  snapshot: SaveSnapshot
): void {
  updateCachedEngagement(
    queryClient,
    userId,
    postId,
    (engagement) => {
      if (
        engagement.isSaved === snapshot.isSaved
      ) {
        return engagement;
      }

      return {
        ...engagement,

        isSaved: snapshot.isSaved,
      };
    }
  );
}

export function synchronizeCachedSave(
  queryClient: QueryClient,
  userId: number,
  serverPost: FeedPost
): void {
  updateCachedEngagement(
    queryClient,
    userId,
    serverPost.id,
    (engagement) => {
      const isSaved =
        serverPost.engagement.isSaved;

      if (engagement.isSaved === isSaved) {
        return engagement;
      }

      return {
        ...engagement,

        isSaved,
      };
    }
  );
}

// ==================================================
// QUERY LIFECYCLE UTILITIES
// ==================================================

export async function cancelPostQueries(
  queryClient: QueryClient,
  userId: number,
  postId: number
): Promise<void> {
  await Promise.all([
    queryClient.cancelQueries({
      queryKey: feedKeys.lists(userId),
    }),

    queryClient.cancelQueries({
      queryKey: feedKeys.detail(
        userId,
        postId
      ),
      exact: true,
    }),
  ]);
}

export async function invalidatePostQueries(
  queryClient: QueryClient,
  userId: number,
  postId: number
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: feedKeys.lists(userId),
    }),

    queryClient.invalidateQueries({
      queryKey: feedKeys.detail(
        userId,
        postId
      ),
      exact: true,
    }),
  ]);
}
