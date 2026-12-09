export const BRAND = {
  name: 'VYBE',
  tagline: 'Connect. Discover. Feel the Vibe.',
  minimumDatingAge: 18,
  minimumSocialAge: 13,
  maxGalleryPhotos: 6,
  minGalleryPhotos: 1,
  maxInterests: 12,
  minInterests: 3,
  maxBioLength: 280,
  otpLength: 6,
  otpExpiryMinutes: 10,
  maxSearchRadiusKm: 160,
  defaultSearchRadiusKm: 35,
} as const;

export const GENDERS = [
  'woman',
  'man',
  'non_binary',
  'trans_woman',
  'trans_man',
  'genderqueer',
  'prefer_not_to_say',
] as const;

export const DATING_PREFERENCES = [
  'women',
  'men',
  'non_binary',
  'everyone',
] as const;

export const RELATIONSHIP_INTENTIONS = [
  'long_term',
  'short_term_open',
  'meaningful_connection',
  'casual_dates',
  'new_friends',
  'figuring_it_out',
] as const;

export const PROFILE_VISIBILITY_OPTIONS = [
  'everyone',
  'matches_and_followers',
  'private',
] as const;

export const INTEREST_CATEGORIES = [
  {
    category: 'Creative & Arts',
    items: ['Photography', 'Indie Cinema', 'Digital Art', 'Vinyl & Hi-Fi', 'Architecture', 'Fashion', 'Writing'],
  },
  {
    category: 'Music & Nightlife',
    items: ['Live Gigs', 'Electronic', 'R&B / Soul', 'Hip-Hop', 'Jazz Lounges', 'Festivals', 'DJing'],
  },
  {
    category: 'Food & Culture',
    items: ['Specialty Coffee', 'Street Food', 'Fine Dining', 'Cooking', 'Wine & Cocktails', 'Art Galleries'],
  },
  {
    category: 'Outdoors & Wellness',
    items: ['Morning Runs', 'Pilates', 'Bouldering', 'Hiking', 'Surfing', 'Yoga', 'Mindfulness'],
  },
  {
    category: 'Tech & Ideas',
    items: ['Startups', 'AI & Design', 'Gaming', 'Podcasts', 'Travel Hacking', 'Books'],
  },
] as const;

export const ALL_INTERESTS = INTEREST_CATEGORIES.flatMap((c) => c.items);

export const ONBOARDING_STEPS = [
  'dob',
  'identity',
  'media',
  'interests',
  'privacy',
  'completed',
] as const;

export const API_ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_REUSE_DETECTED: 'TOKEN_REUSE_DETECTED',
  FORBIDDEN: 'FORBIDDEN',
  ADULT_ONLY_DATING: 'ADULT_ONLY_DATING',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  OTP_INVALID: 'OTP_INVALID',
  OTP_EXPIRED: 'OTP_EXPIRED',
  OTP_LOCKED: 'OTP_LOCKED',
  RATE_LIMITED: 'RATE_LIMITED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
