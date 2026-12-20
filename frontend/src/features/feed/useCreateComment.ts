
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
import { feedKeys } from '@/features/feed/feed.keys';
import { useAuthStore } from '@/stores/auth.store';

import {
  updateCachedEngagement,
} from '@/features/feed/feed.cache';

import type {
  FeedComment,
} from '@/types/feed';

const MAX_COMMENT_LENGTH = 2000;

interface CommentVariables {
  userId: number;
  postId: number;
  content: string;
}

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

function getCommentError(
  error: unknown
): string {
  if (!isAxiosError(error)) {
    return error instanceof Error
      ? error.message
      : 'Unable to publish your comment.';
  }

  if (!error.response) {
    return (
      'We could not confirm whether your comment ' +
      'was published. Refresh the discussion ' +
      'before trying again.'
    );
  }

  const status = error.response.status;
  const data = error.response.data;

  if (status === 401) {
    return 'Your session has expired. Please log in again.';
  }

  if (status === 403) {
    return 'You do not have permission to comment on this post.';
  }

  if (status === 404) {
    return 'This post is no longer available.';
  }

  if (status === 429) {
    return 'You are commenting too quickly. Please wait a moment.';
  }

  if (status >= 500) {
    return (
      'The server could not confirm your comment. ' +
      'Refresh the discussion before trying again.'
    );
  }

  if (data && typeof data === 'object') {
    const fields = [
      'content',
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

  return 'Unable to publish your comment. Please try again.';
}

export function useCreateComment(
  postId: number | null
) {
  const queryClient = useQueryClient();

  const userId = useAuthStore(
    (state) => state.user?.id
  );

  const submissionLock = useRef(false);

  const mutation = useMutation<
    FeedComment,
    Error,
    CommentVariables
  >({
    mutationKey: [
      'feed',
      userId,
      'create-comment',
      postId,
    ],

    retry: false,

    networkMode: 'always',

    mutationFn: async (variables) => {
      if (
        !isCurrentSession(variables.userId)
      ) {
        throw new Error(
          'Please log in before commenting.'
        );
      }

      return feedService.createComment(
        variables.postId,
        {
          content: variables.content,
        }
      );
    },

    onSuccess: (comment, variables) => {
      if (
        !isCurrentSession(variables.userId)
      ) {
        return;
      }

      const {
        userId,
        postId,
      } = variables;

      // Update the visible count immediately
      // after successful server confirmation.
      updateCachedEngagement(
        queryClient,
        userId,
        postId,
        (engagement) => ({
          ...engagement,
          commentsCount:
            engagement.commentsCount + 1,
        })
      );

      // Refresh the discussion without manually
      // modifying its pagination boundaries.
      void queryClient.invalidateQueries({
        queryKey: feedKeys.comments(
          userId,
          comment.postId
        ),
        exact: true,
      });

      // Reconcile the comment count with Django.
      void queryClient.invalidateQueries({
        queryKey: feedKeys.lists(userId),
      });

      void queryClient.invalidateQueries({
        queryKey: feedKeys.detail(
          userId,
          postId
        ),
        exact: true,
      });
    },

    onError: (error, variables) => {
      if (
        !isCurrentSession(variables.userId)
      ) {
        return;
      }

      const uncertainResult =
        !isAxiosError(error) ||
        !error.response ||
        error.response.status >= 500;

      if (uncertainResult) {
        // The server might have saved the comment
        // before the connection was interrupted.
        void queryClient.invalidateQueries({
          queryKey: feedKeys.comments(
            variables.userId,
            variables.postId
          ),
          exact: true,
        });

        void queryClient.invalidateQueries({
          queryKey: feedKeys.lists(
            variables.userId
          ),
        });

        void queryClient.invalidateQueries({
          queryKey: feedKeys.detail(
            variables.userId,
            variables.postId
          ),
          exact: true,
        });
      }
    },
  });

  const { mutateAsync } = mutation;

  const submitComment = useCallback(
    async (
      content: string
    ): Promise<FeedComment> => {
      if (submissionLock.current) {
        throw new Error(
          'A comment is already being published.'
        );
      }

      if (
        userId === undefined ||
        !isCurrentSession(userId)
      ) {
        throw new Error(
          'Please log in before commenting.'
        );
      }

      if (
        postId === null ||
        !Number.isSafeInteger(postId) ||
        postId <= 0
      ) {
        throw new Error(
          'This post is unavailable.'
        );
      }

      const trimmedContent = content.trim();

      if (!trimmedContent) {
        throw new Error(
          'Please write a comment first.'
        );
      }

      if (
        trimmedContent.length >
        MAX_COMMENT_LENGTH
      ) {
        throw new Error(
          'Comments cannot exceed 2000 characters.'
        );
      }

      submissionLock.current = true;

      try {
        return await mutateAsync({
          userId,
          postId,
          content: trimmedContent,
        });
      } finally {
        submissionLock.current = false;
      }
    },
    [
      userId,
      postId,
      mutateAsync,
    ]
  );

  return {
    submitComment,

    isSubmitting: mutation.isPending,

    isSuccess: mutation.isSuccess,

    isError: mutation.isError,

    error: mutation.error
      ? getCommentError(mutation.error)
      : null,

    createdComment: mutation.data ?? null,

    reset: mutation.reset,

    maxLength: MAX_COMMENT_LENGTH,
  };
}
