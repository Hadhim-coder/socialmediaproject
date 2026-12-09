import {
  DATING_PREFERENCES,
  GENDERS,
  ONBOARDING_STEPS,
  PROFILE_VISIBILITY_OPTIONS,
  RELATIONSHIP_INTENTIONS,
} from './constants';

export type Gender = (typeof GENDERS)[number];
export type DatingPreference = (typeof DATING_PREFERENCES)[number];
export type RelationshipIntention = (typeof RELATIONSHIP_INTENTIONS)[number];
export type ProfileVisibility = (typeof PROFILE_VISIBILITY_OPTIONS)[number];
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export type AuthProvider = 'email' | 'phone' | 'google' | 'apple';
export type UserRole = 'user' | 'moderator' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'suspended' | 'banned' | 'deleted';
export type SubscriptionTier = 'free' | 'vybe_plus' | 'vybe_elite';

export interface CoarseLocation {
  city: string;
  region?: string;
  country: string;
  searchRadiusKm: number;
}

export interface PrivacySettings {
  profileVisibility: ProfileVisibility;
  showAge: boolean;
  showCoarseLocation: boolean;
  showOnlineStatus: boolean;
  showReadReceipts: boolean;
  allowMessageRequests: boolean;
  discoverableInDating: boolean;
}

export interface ProfilePhoto {
  id: string;
  url: string;
  isPrimary: boolean;
  order: number;
}

export interface UserSummary {
  id: string;
  email?: string;
  phone?: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isAdult: boolean;
  role: UserRole;
  status: AccountStatus;
  subscriptionTier: SubscriptionTier;
  authProviders: AuthProvider[];
  dateOfBirth?: string;
}

export interface ProfileSummary {
  id: string;
  userId: string;
  username?: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  photos: ProfilePhoto[];
  introVideoUrl?: string;
  gender?: Gender;
  datingPreferences: DatingPreference[];
  relationshipIntention?: RelationshipIntention;
  interests: string[];
  coarseLocation?: CoarseLocation;
  privacySettings: PrivacySettings;
  isDatingEnabled: boolean;
  isVerified: boolean;
  onboardingStep: OnboardingStep;
  onboardingCompleted: boolean;
  age?: number;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthSessionResponse {
  user: UserSummary;
  profile: ProfileSummary;
  tokens: AuthTokens;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export interface MediaAsset {
  id: string;
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
  aspectRatio?: number;
}

export interface AuthorPreview {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  isVerified: boolean;
  coarseCity?: string;
}

export interface StoryPreview {
  id: string;
  author: AuthorPreview;
  mediaUrl: string;
  hasUnseen: boolean;
  expiresAt: string;
}

export interface FeedComment {
  id: string;
  postId: string;
  author: AuthorPreview;
  text: string;
  createdAt: string;
}

export interface FeedPost {
  id: string;
  author: AuthorPreview;
  media: MediaAsset[];
  caption: string;
  hashtags: string[];
  coarseLocationLabel?: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isSaved: boolean;
  previewComments: FeedComment[];
  createdAt: string;
}

export interface ReelItem {
  id: string;
  creator: AuthorPreview;
  videoUrl: string;
  posterUrl: string;
  caption: string;
  hashtags: string[];
  soundTitle: string;
  soundArtist: string;
  durationSeconds: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isSaved: boolean;
  createdAt: string;
}

export type SwipeAction = 'like' | 'pass' | 'super_like';

export interface DatingCandidate {
  userId: string;
  username: string;
  displayName: string;
  age?: number;
  bio: string;
  profession?: string;
  education?: string;
  photos: ProfilePhoto[];
  coarseCity?: string;
  interests: string[];
  sharedInterests: string[];
  relationshipIntention?: RelationshipIntention;
  isVerified: boolean;
  compatibilityScore: number;
  likedYou: boolean;
}

export interface DatingMatch {
  id: string;
  matchedAt: string;
  compatibilityScore: number;
  isSuperMatch: boolean;
  partner: {
    userId: string;
    username: string;
    displayName: string;
    age?: number;
    avatarUrl?: string;
    coarseCity?: string;
    isVerified: boolean;
    relationshipIntention?: RelationshipIntention;
  };
}

export interface SwipeResult {
  action: SwipeAction;
  targetUserId: string;
  isMatch: boolean;
  match?: DatingMatch;
}

export type ConversationStatus = 'active' | 'request' | 'blocked';
export type MessageType = 'text' | 'image' | 'voice';

export interface MessageReaction {
  userId: string;
  emoji: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  text: string;
  mediaUrl?: string;
  replyTo?: {
    id: string;
    senderId: string;
    text: string;
  };
  reactions: MessageReaction[];
  readByUserIds: string[];
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
}

export interface ConversationPreview {
  id: string;
  kind: 'match' | 'social';
  status: ConversationStatus;
  requestedBy?: string;
  unreadCount: number;
  lastMessageText?: string;
  lastMessageAt?: string;
  lastMessageSenderId?: string;
  partner: {
    userId: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    isVerified: boolean;
    isOnline: boolean;
    coarseCity?: string;
  };
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'follow'
  | 'mention'
  | 'story_reaction'
  | 'dating_like'
  | 'match'
  | 'message'
  | 'call'
  | 'system';

export interface NotificationPreferences {
  pushEnabled: boolean;
  likes: boolean;
  comments: boolean;
  follows: boolean;
  mentions: boolean;
  storyReactions: boolean;
  datingLikes: boolean;
  matches: boolean;
  messages: boolean;
  calls: boolean;
  systemAnnouncements: boolean;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  entityId?: string;
  entityType?: 'post' | 'reel' | 'story' | 'match' | 'conversation' | 'profile' | 'system';
  isRead: boolean;
  createdAt: string;
  actor?: {
    userId: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    isVerified: boolean;
  };
}



