# VYBE — Social Media & Dating Platform

> **Connect. Discover. Feel the Vibe.**

VYBE is a full-stack, monorepo social networking and 18+ matchmaking mobile application built with **React Native (Expo SDK 58)**, **Node.js + Express + TypeScript**, **MongoDB + Mongoose**, **Socket.IO**, and **Redis** (with local in-memory fallbacks for zero-config development).

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Monorepo Architecture](#monorepo-architecture)
3. [Design System](#design-system)
4. [Implemented Features](#implemented-features)
5. [Database Models](#database-models)
6. [API & Real-Time Socket Reference](#api--real-time-socket-reference)
7. [Getting Started](#getting-started)
8. [Demo Data & Credentials](#demo-data--credentials)
9. [Scripts & Verification](#scripts--verification)
10. [Roadmap](#roadmap)

---

## Tech Stack

### Mobile App (`apps/mobile`)
- **Framework:** React Native `0.88.1` + Expo SDK `~58.1.2` + TypeScript `~6.0.3`
- **Navigation:** Expo Router `~58.0.35` (file-based typed routes)
- **Animations & Gestures:** React Native Reanimated `4.7.1`, `react-native-worklets`, React Native Gesture Handler `~3.3.0`
- **State & Data:** Zustand `^5.0.2` + TanStack Query `^5.62.0`
- **Real-Time & Media:** `socket.io-client` `^4.8.4`, `expo-video` `~58.0.14`, `expo-image-picker`, `expo-blur`, `expo-linear-gradient`, `expo-secure-store`, `react-native-svg`

### Backend API (`apps/api`)
- **Runtime:** Node.js (`>=20.0.0`) + Express `^4.21.2` + TypeScript
- **Database & Cache:** MongoDB Atlas via Mongoose `^8.9.3` (with `mongodb-memory-server` fallback in dev/test), Redis via `ioredis` `^5.4.2` (with in-memory cache fallback)
- **Real-Time:** Socket.IO `^4.8.1` (JWT-authenticated rooms, presence, typing, messages, read receipts, live notifications)
- **Security & Validation:** `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken` (refresh-token rotation + reuse detection), and Zod `^3.23.8`

### Shared Package (`packages/shared`)
- Shared TypeScript interfaces, domain constants, error codes, UTC age calculations, and Zod validation schemas shared between `@vybe/api` and `@vybe/mobile`.

---

## Monorepo Architecture

```text
vybe-monorepo/
├── apps/
│   ├── api/                      # Express + Mongoose + Socket.IO backend
│   │   ├── src/
│   │   │   ├── config/           # Env validation, MongoDB & Redis connectors
│   │   │   ├── middleware/       # JWT auth, 18+ adult gate, rate limiters, Zod validator
│   │   │   ├── models/           # 13 normalized & indexed Mongoose schemas
│   │   │   ├── realtime/         # Socket.IO server (presence, chat, typing, notifications)
│   │   │   ├── routes/           # REST API v1 route modules
│   │   │   ├── seed/             # Idempotent demo data seeder (CLI + auto-seed)
│   │   │   ├── services/         # Modular business logic services
│   │   │   └── utils/            # Crypto, OTP, error & response helpers
│   │   └── tests/                # Node built-in integration test suite (supertest + MongoMemoryServer)
│   ├── mobile/                   # Expo Router mobile application
│   │   ├── app/
│   │   │   ├── (auth)/           # Welcome carousel, Register, Login, OTP Verify, Forgot Password
│   │   │   ├── (onboarding)/     # 5-step wizard: DOB (18+), Identity, Media, Interests, Privacy
│   │   │   ├── (tabs)/           # 5-tab navigation: Home, Explore, VYBE, Messages, Profile
│   │   │   ├── chat/[id].tsx     # Real-time 1:1 chat thread screen
│   │   │   ├── notifications.tsx # Notifications Center & Push Settings
│   │   │   ├── index.tsx         # Animated splash screen & session hydration router
│   │   │   └── _layout.tsx       # Root providers (QueryClient, Theme, SafeArea, GestureHandler)
│   │   └── src/
│   │       ├── components/       # UI primitives, FeedPostCard, ReelCard, DatingCard
│   │       ├── services/         # Typed API client with silent refresh-token rotation & Socket.IO
│   │       ├── store/            # Zustand auth & theme persistence
│   │       └── theme/            # Dark (default) & Light theme tokens + ThemeContext
│   └── admin/                    # Reserved for Admin & Moderation Dashboard (Phase 8)
├── packages/
│   └── shared/                   # @vybe/shared domain types, constants, Zod schemas
├── ARCHITECTURE.md
└── package.json
```

---

## Design System

- **Default Theme:** Obsidian Dark (`#08090D` canvas, `#14151C` surface, `#1C1E28` elevated charcoal)
- **Optional Light Theme:** Toggleable from Profile (`#F6F5FA` canvas, `#FFFFFF` surface) and persisted via Zustand + AsyncStorage
- **Brand Accents:** Electric Violet (`#8B5CF6`) and Premium Pink (`#EC4899`) with subtle gradients and glassmorphism (`GlassCard`)
- **UI Primitives (`apps/mobile/src/components/ui/`):** `VybeLogo`, `VybeText`, `VybeButton`, `VybeInput`, `VybeChip`, `GlassCard`, `SkeletonLoader`, `ScreenContainer`, `OnboardingHeader`

---

## Implemented Features

### 1. Authentication & 5-Step Onboarding
- Animated splash screen with automatic session restoration (`POST /auth/refresh` + `GET /auth/me`)
- Email and phone registration with password strength validation & 6-digit OTP verification
- Password login, Google / Apple OAuth exchange, and OTP-based password reset
- JWT access tokens (`15m`) + refresh-token rotation with **family-wide reuse detection** (`TOKEN_REUSE_DETECTED`)
- 5-step onboarding wizard:
  1. **Date of Birth (`dob.tsx`):** Server-side UTC age calculation; enforces **18+ adult-only dating access** (`ADULT_ONLY_DATING` 403 error if underage)
  2. **Identity (`identity.tsx`):** Live username availability check, display name, bio, gender, dating mode toggle, dating preferences, and relationship intention
  3. **Media (`media.tsx`):** Up to 6 profile photos (`expo-image-picker`), primary avatar selector, and optional intro video URL
  4. **Interests & Coarse Location (`interests.tsx`):** Categorized interest chips (3–12) and city/region/country + discovery radius (exact GPS coordinates are never exposed)
  5. **Privacy Controls (`privacy.tsx`):** Profile visibility, age/city visibility, online status, read receipts, message requests, and dating discoverability

### 2. Home Social Feed & 24h Stories
- Top horizontal **Stories** rail with gradient avatar rings and full-screen Story preview modal
- Single-image and swipeable multi-image carousel posts with pagination dots
- Optimistic **Like** and **Save** toggles, hashtag tags, coarse location labels, and pull-to-refresh
- Live **Comments** drawer/modal with comment submission and real-time notification triggers

### 3. Explore & Vertical Reels
- Segmented **Reels | Discover** views
- Vertical snap-scrolling Reels feed powered by `expo-video` with poster fallback, mute toggle, music/sound metadata pill, creator verification badge, and Like/Save counters
- Discover grid highlighting trending hashtags and nearby featured creators

### 4. VYBE 18+ Dating & Matchmaking
- Strictly protected by `requireAuth` + `requireAdult` middleware on the backend
- Top **Matches Strip** (tap any match to open 1:1 chat directly)
- Interactive candidate card stack with tap-through photo gallery, compatibility percentage badge (computed from shared interests and coarse city), profession/education, relationship intention, and **Pass / Super Like / Like** deck buttons
- Celebratory **"It’s a VYBE!"** mutual match modal with direct **Message** CTA

### 5. Real-Time Messaging (`Messages` Tab & `chat/[id]`)
- Searchable **Chats | Requests** inbox with New Matches quick-start strip, online green dots, and unread counts
- Full-screen 1:1 chat screen with live Socket.IO `typing...` indicator, message delivery, and read receipts (`✓` / `✓✓`)
- Long-press actions: quick emoji reactions (`❤️`, `🔥`, `😂`, `👍`, `✨`), **Reply** quotes, **Edit**, and **Delete**
- Incoming **Message Request** accept/block banner and safety blocking controls

### 6. Notifications Center & Push Settings
- Live unread pink badge on the Home notification bell synced over Socket.IO (`notification:new`)
- Filterable Activity feed (`All`, `Dating & Matches`, `Social`, `Messages`, `System`) with **Mark all read** and smart tap routing
- Granular **Push Settings** tab with master Push toggle and per-category toggles (`Likes`, `Comments & Replies`, `New Followers`, `Mentions`, `Story Reactions`, `Dating Likes`, `New Matches`, `Messages`, `Voice & Video Calls`, `System Announcements`) plus FCM push-token registration

---

## Database Models

All Mongoose schemas live in `apps/api/src/models/`:

| Model | Purpose |
| --- | --- |
| `User` | Auth credentials, OAuth subjects, adult age verification (`isAdult`), roles, status, subscription tier, refresh-token families, notification preferences, and FCM push tokens |
| `Profile` | Unique `username`, display name, bio, profession, education, photo gallery, intro video, gender, dating preferences, interests, coarse location, and privacy settings |
| `OtpToken` | SHA-256 hashed 6-digit OTPs with MongoDB TTL index and max-attempt lockout |
| `Post` | Social feed posts (single/carousel media, caption, hashtags, coarse location, counters, saves) |
| `Comment` | Post comments indexed by `{ postId, createdAt }` |
| `Like` | Polymorphic unique likes for `post` and `reel` targets |
| `Story` | 24-hour expiring stories with TTL index and viewer tracking |
| `Reel` | Vertical short videos with poster URL, sound metadata, hashtags, and engagement counts |
| `Swipe` | Unique `{ swiperId, targetUserId }` dating actions (`like`, `pass`, `super_like`) |
| `Match` | Mutual dating matches with sorted `userPairKey`, compatibility score, and super-match flag |
| `Conversation` | 1:1 chat metadata (`match` or `social`), request status, unread count map, and block tracking |
| `Message` | Chat messages with reply references, emoji reactions, read receipts, edit state, and soft deletion |
| `Notification` | Categorized activity & system notifications with read tracking |

---

## API & Real-Time Socket Reference

Base URL: `/api/v1`

- **Health:** `GET /health`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/oauth`, `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/password/forgot`, `POST /auth/password/reset`, `POST /auth/password/change`, `GET /auth/me`
- **Onboarding:** `GET /onboarding/username-available`, `PUT /onboarding/dob`, `PUT /onboarding/identity`, `PUT /onboarding/media`, `PUT /onboarding/interests`, `PUT /onboarding/privacy`
- **Feed:** `GET /feed`, `POST /feed/:postId/like`, `POST /feed/:postId/save`, `GET /feed/:postId/comments`, `POST /feed/:postId/comments`
- **Reels:** `GET /reels`, `POST /reels/:reelId/like`, `POST /reels/:reelId/save`
- **Dating (18+):** `GET /dating/discover`, `POST /dating/swipe`, `GET /dating/matches`
- **Messaging:** `GET /messages/conversations`, `POST /messages/conversations`, `GET /messages/conversations/:conversationId`, `POST /messages/conversations/:conversationId/messages`, `POST /messages/conversations/:conversationId/accept`, `POST /messages/conversations/:conversationId/block`, `PATCH /messages/:messageId`, `DELETE /messages/:messageId`, `POST /messages/:messageId/react`
- **Notifications:** `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read-all`, `POST /notifications/:id/read`, `GET /notifications/preferences`, `PUT /notifications/preferences`, `POST /notifications/push-token`

### Socket.IO Events
- **Client → Server:** `conversation:join`, `conversation:leave`, `typing:start`, `typing:stop`
- **Server → Client:** `presence:update`, `typing:update`, `message:new`, `message:updated`, `message:deleted`, `message:reaction`, `conversation:read`, `conversation:updated`, `notification:new`

---

## Getting Started

### 1. Install Dependencies
From the monorepo root:
```cmd
npm install --workspaces --include-workspace-root
```

### 2. Configure Backend Environment
Copy `apps/api/.env.example` to `apps/api/.env`:
```env
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:8081,http://localhost:19006
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/vybe?retryWrites=true&w=majority
USE_IN_MEMORY_DB=true
REDIS_URL=
ENABLE_DEV_OTP=true
```
- Set `USE_IN_MEMORY_DB=false` to connect to your MongoDB Atlas `MONGODB_URI`, or leave `USE_IN_MEMORY_DB=true` for instant local development without external databases.

### 3. Build Shared Package & Start Servers
```cmd
:: Build @vybe/shared first
npm run build:shared

:: Terminal 1 — Start the backend API (auto-seeds demo data in non-production)
npm run dev:api

:: Terminal 2 — Start Expo Metro bundler for mobile
cd apps\mobile
npx expo start -c
```

---

## Demo Data & Credentials

In non-production environments, starting the API automatically runs the idempotent seeder ([apps/api/src/seed/demoData.ts](apps/api/src/seed/demoData.ts)). You can also run it manually:

```cmd
npm run seed:demo
```

- **Demo Account:** `demo@vybe.app` / `DemoVybe123` (or tap **Try Seeded Demo Account** on the Sign In screen)
- **Seeded Personas:** 6 verified 18+ creator & dating profiles (`aria.k`, `kabir.m`, `meera.s`, `rohan.v`, `diya.r`, `ishaan.t`)
- **Seeded Content:** 5 active 24h Stories, 5 Feed Posts (with carousels & comments), 4 Reels, 1 active mutual match (`Ishaan`), incoming likes for instant match testing, 3 Conversations (2 active + 1 request), and 6 Notifications.

---

## Scripts & Verification

Run from the monorepo root:

| Command | Description |
| --- | --- |
| `npm run build:shared` | Compile `@vybe/shared` TypeScript declarations and JS output |
| `npm run build:api` | Compile `@vybe/api` |
| `npm run dev:api` | Start backend API in watch mode |
| `npm run dev:mobile` | Start Expo development server |
| `npm run seed:demo` | Run idempotent demo data seeder |
| `npm run test:api` | Build API & run integration test suite (`node --test`) |
| `npm run typecheck` | Run `tsc --noEmit` across `@vybe/shared`, `@vybe/api`, and `@vybe/mobile` |

---

## Roadmap

- [x] **Phase 1:** Monorepo architecture, `@vybe/shared`, design system, animated splash, auth (JWT rotation, OTP, OAuth), 5-step onboarding (18+ gate), and 5-tab navigation
- [x] **Phase 2–5 Core:** Seeded Social Feed, 24h Stories, Vertical Reels (`expo-video`), 18+ Dating Card Deck & Matching, Real-Time Socket.IO Messaging, and Notifications Center + Push Settings
- [ ] **Phase 6:** WebRTC 1:1 Voice & Video Calls with incoming call UI and call history
- [ ] **Phase 7:** Razorpay Premium Subscriptions (`VYBE Plus` & `VYBE Elite`) with server-side webhook/signature verification
- [ ] **Phase 8:** Secure Admin & Moderation Dashboard (`apps/admin`), role-based permissions, and audit logs
- [ ] **Phase 9:** End-to-end hardening, Cloudinary/R2 signed media uploads, caching, and production deployment
