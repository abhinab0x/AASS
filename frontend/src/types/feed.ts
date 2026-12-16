import type { UserRole } from '@/types/auth';

export type PostCategory =
  | 'general'
  | 'farm_update'
  | 'question'
  | 'expert_advice'
  | 'market_update';

export type PostVisibility =
  | 'public'
  | 'community';

export interface PostAuthor {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  location: string | null;
  isVerified: boolean;
}

export interface PostMedia {
  id: number;
  type: 'image';
  url: string;
  altText: string;
  width?: number;
  height?: number;
}

export interface PostEngagement {
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isSaved: boolean;
}

export interface FeedPost {
  id: number;
  author: PostAuthor;
  content: string;
  category: PostCategory;
  visibility: PostVisibility;
  media: PostMedia[];
  engagement: PostEngagement;
  createdAt: string;
  updatedAt: string | null;
}

export interface FeedComment {
  id: number;
  postId: number;
  author: PostAuthor;
  content: string;
  createdAt: string;
  likesCount: number;
  isLiked: boolean;
}

export interface FeedResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: FeedPost[];
}