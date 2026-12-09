import {
  DatingCandidate,
  DatingMatch,
  FeedComment,
  FeedPost,
  ReelItem,
  StoryPreview,
  SwipeAction,
  SwipeResult,
} from '@vybe/shared';
import { apiRequest } from './api';

export const feedApi = {
  getFeed: (page = 1, limit = 15) =>
    apiRequest<{ posts: FeedPost[]; stories: StoryPreview[]; hasMore: boolean }>(
      `/feed?page=${page}&limit=${limit}`,
      { method: 'GET', authenticated: true },
    ),

  toggleLike: (postId: string) =>
    apiRequest<{ isLiked: boolean; likesCount: number }>(`/feed/${postId}/like`, {
      method: 'POST',
      authenticated: true,
    }),

  toggleSave: (postId: string) =>
    apiRequest<{ isSaved: boolean }>(`/feed/${postId}/save`, {
      method: 'POST',
      authenticated: true,
    }),

  getComments: (postId: string) =>
    apiRequest<{ comments: FeedComment[] }>(`/feed/${postId}/comments`, {
      method: 'GET',
      authenticated: true,
    }),

  addComment: (postId: string, text: string) =>
    apiRequest<{ comment: FeedComment; commentsCount: number }>(`/feed/${postId}/comments`, {
      method: 'POST',
      body: { text },
      authenticated: true,
    }),
};

export const reelsApi = {
  getReels: (page = 1, limit = 12) =>
    apiRequest<{ reels: ReelItem[]; hasMore: boolean }>(`/reels?page=${page}&limit=${limit}`, {
      method: 'GET',
      authenticated: true,
    }),

  toggleLike: (reelId: string) =>
    apiRequest<{ isLiked: boolean; likesCount: number }>(`/reels/${reelId}/like`, {
      method: 'POST',
      authenticated: true,
    }),

  toggleSave: (reelId: string) =>
    apiRequest<{ isSaved: boolean }>(`/reels/${reelId}/save`, {
      method: 'POST',
      authenticated: true,
    }),
};

export const datingApi = {
  discover: (limit = 20) =>
    apiRequest<{ candidates: DatingCandidate[] }>(`/dating/discover?limit=${limit}`, {
      method: 'GET',
      authenticated: true,
    }),

  swipe: (targetUserId: string, action: SwipeAction) =>
    apiRequest<SwipeResult>('/dating/swipe', {
      method: 'POST',
      body: { targetUserId, action },
      authenticated: true,
    }),

  matches: () =>
    apiRequest<{ matches: DatingMatch[] }>('/dating/matches', {
      method: 'GET',
      authenticated: true,
    }),
};
