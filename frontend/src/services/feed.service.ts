
import { protectedClient } from '@/services/api/protected-client';

import type {
  FeedPost,
  FeedResponse,
  FeedComment,
  PostCategory,
} from '@/types/feed';

// ==========================================
// REQUEST TYPES
// ==========================================

export interface CreatePostPayload {
  content: string;
  category?: PostCategory;
  visibility?: 'public';
}

export interface UpdatePostPayload {
  content?: string;
  category?: PostCategory;
}

export interface CreateCommentPayload {
  content: string;
}

export interface CommentResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: FeedComment[];
}

// ==========================================
// FEED API SERVICE
// ==========================================

export const feedService = {

  // ========================================
  // GET NEWS FEED
  // ========================================

  async getPosts(
    page = 1,
    signal?: AbortSignal
  ): Promise<FeedResponse> {

    const response =
      await protectedClient.get<FeedResponse>(
        '/feed/posts/',
        {
          params: { page },
          signal,
        }
      );

    return response.data;
  },

  // ========================================
  // GET SINGLE POST
  // ========================================

  async getPost(
    postId: number
  ): Promise<FeedPost> {

    const response =
      await protectedClient.get<FeedPost>(
        `/feed/posts/${postId}/`
      );

    return response.data;
  },

  // ========================================
  // CREATE POST
  // ========================================

  async createPost(
    payload: CreatePostPayload
  ): Promise<FeedPost> {

    const response =
      await protectedClient.post<FeedPost>(
        '/feed/posts/',
        payload
      );

    return response.data;
  },

  // ========================================
  // UPDATE POST
  // ========================================

  async updatePost(
    postId: number,
    payload: UpdatePostPayload
  ): Promise<FeedPost> {

    const response =
      await protectedClient.patch<FeedPost>(
        `/feed/posts/${postId}/`,
        payload
      );

    return response.data;
  },

  // ========================================
  // DELETE POST
  // ========================================

  async deletePost(
    postId: number
  ): Promise<void> {

    await protectedClient.delete(
      `/feed/posts/${postId}/`
    );
  },

  // ========================================
  // LIKE POST
  // ========================================

  async likePost(
    postId: number
  ): Promise<FeedPost> {

    const response =
      await protectedClient.post<FeedPost>(
        `/feed/posts/${postId}/like/`
      );

    return response.data;
  },

  // ========================================
  // UNLIKE POST
  // ========================================

  async unlikePost(
    postId: number
  ): Promise<FeedPost> {

    const response =
      await protectedClient.delete<FeedPost>(
        `/feed/posts/${postId}/like/`
      );

    return response.data;
  },

  // ========================================
  // SAVE POST
  // ========================================

  async savePost(
    postId: number
  ): Promise<FeedPost> {

    const response =
      await protectedClient.post<FeedPost>(
        `/feed/posts/${postId}/save/`
      );

    return response.data;
  },

  // ========================================
  // UNSAVE POST
  // ========================================

  async unsavePost(
    postId: number
  ): Promise<FeedPost> {

    const response =
      await protectedClient.delete<FeedPost>(
        `/feed/posts/${postId}/save/`
      );

    return response.data;
  },

  // ========================================
  // GET COMMENTS
  // ========================================

  async getComments(
    postId: number,
    page = 1,
    signal?: AbortSignal
  ): Promise<CommentResponse> {

    const response =
      await protectedClient.get<CommentResponse>(
        `/feed/posts/${postId}/comments/`,
        {
          params: { page },
          signal,
        }
      );

    return response.data;
  },

  // ========================================
  // CREATE COMMENT
  // ========================================

  async createComment(
    postId: number,
    payload: CreateCommentPayload
  ): Promise<FeedComment> {

    const response =
      await protectedClient.post<FeedComment>(
        `/feed/posts/${postId}/comments/`,
        payload
      );

    return response.data;
  },

  // ========================================
  // GET MY POSTS
  // ========================================

  async getMyPosts(
    page = 1,
    signal?: AbortSignal
  ): Promise<FeedResponse> {

    const response =
      await protectedClient.get<FeedResponse>(
        '/feed/posts/mine/',
        {
          params: { page },
          signal,
        }
      );

    return response.data;
  },

  // ========================================
  // GET SAVED POSTS
  // ========================================

  async getSavedPosts(
    page = 1,
    signal?: AbortSignal
  ): Promise<FeedResponse> {

    const response =
      await protectedClient.get<FeedResponse>(
        '/feed/posts/saved/',
        {
          params: { page },
          signal,
        }
      );

    return response.data;
  },
};
