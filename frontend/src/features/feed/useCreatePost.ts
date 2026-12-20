
import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { isAxiosError } from 'axios';

import { feedService } from '@/services/feed.service';
import { feedKeys } from '@/features/feed/feed.keys';
import { useAuthStore } from '@/stores/auth.store';

import type {
  CreatePostPayload,
} from '@/services/feed.service';

import type {
  FeedPost,
} from '@/types/feed';

function getPublishError(error: unknown): string {
  if (!isAxiosError(error)) {
    return 'Unable to publish your post. Please try again.';
  }

  if (!error.response) {
    return (
      'We could not confirm whether your post was published. ' +
      'Check your connection and refresh your feed before trying again.'
    );
  }

  const status = error.response.status;
  const data = error.response.data;

  if (status === 401) {
    return 'Your session has expired. Please log in again.';
  }

  if (status === 403) {
    return 'You do not have permission to publish this post.';
  }

  if (status === 429) {
    return 'You are posting too quickly. Please wait and try again.';
  }

  if (status >= 500) {
    return (
      'The server could not confirm your post. ' +
      'Please refresh your feed before trying again.'
    );
  }

  if (data && typeof data === 'object') {
    const fields = [
      'content',
      'category',
      'visibility',
      'non_field_errors',
      'detail',
    ];

    for (const field of fields) {
      const value = data[field];

      if (typeof value === 'string') {
        return value;
      }

      if (
        Array.isArray(value) &&
        typeof value[0] === 'string'
      ) {
        return value[0];
      }
    }
  }

  return 'Unable to publish your post. Please try again.';
}

export function useCreatePost() {
  const queryClient = useQueryClient();

  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const mutation = useMutation<
    FeedPost,
    Error,
    CreatePostPayload
  >({
    mutationFn: async (payload) => {
      const session = useAuthStore.getState();

      if (
        session.status !== 'authenticated' ||
        userId === undefined ||
        session.user?.id !== userId
      ) {
        throw new Error('Authentication required.');
      }

      return feedService.createPost(payload);
    },

    retry: false,

    onSuccess: (post) => {
      const session = useAuthStore.getState();

      if (
        userId === undefined ||
        session.status !== 'authenticated' ||
        session.user?.id !== userId
      ) {
        return;
      }

      queryClient.setQueryData(
        feedKeys.detail(userId, post.id),
        post
      );

      void queryClient.invalidateQueries({
        queryKey: feedKeys.lists(userId),
      });
    },
  });

  return {
    publishPost: mutation.mutateAsync,

    isPublishing: mutation.isPending,

    isSuccess: mutation.isSuccess,

    isError: mutation.isError,

    error: mutation.error
      ? getPublishError(mutation.error)
      : null,

    reset: mutation.reset,
  };
}
