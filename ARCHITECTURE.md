# VYBE — System Architecture (Phase 1)

**Tagline:** *Connect. Discover. Feel the Vibe.*

## 1. Monorepo Layout

```text
vybe/
├── apps/
│   ├── mobile/                 # React Native (Expo SDK, Expo Router, TypeScript, Reanimated, Zustand, TanStack Query)
│   ├── api/                    # Node.js + Express + TypeScript + Mongoose + Socket.IO + Redis
│   └── admin/                  # Admin Dashboard (Phase 8)
├── packages/
│   └── shared/                 # Shared TypeScript types, Zod validation schemas, domain constants & error codes
├── ARCHITECTURE.md
└── package.json                # npm/pnpm workspaces root
```

## 2. Phase 1 Architecture: Branding, Design System, Navigation & Authentication

### Security & Privacy Foundations
- **JWT + Refresh Token Rotation:** Short-lived access tokens (15m) signed with HS256/RS256 + opaque/JWT refresh tokens (30d) stored as SHA-256 hashes inside token families on `User`. Presenting an already-rotated refresh token triggers **token family revocation** (reuse detection).
- **OTP Verification:** 6-digit CSPRNG OTPs hashed with SHA-256 + per-token TTL (`OtpToken` collection, 10m expiry, max 5 attempts).
- **18+ Adult-Only Dating Gate:** Server-side DOB validation computes exact age in UTC. Users under 18 are blocked from enabling dating mode or setting dating preferences (`ADULT_ONLY_DATING` 403 error).
- **Location Privacy:** Only coarse location (`city`, `region`, `country`, `searchRadiusKm`) is stored and shared in Phase 1; precise coordinates are never exposed via public APIs.

### Mobile App Structure (`apps/mobile`)
- **Theme Engine (`src/theme/`):** Default dark mode (`#08090D` canvas, `#14151C` surface, `#8B5CF6` electric violet, `#EC4899` premium pink) + optional light mode, typography scale, spacing grid, glassmorphism tokens.
- **Navigation (`app/`):**
  - `app/index.tsx` — Animated splash screen & auth/onboarding router
  - `app/(auth)/` — Welcome carousel, Sign In, Sign Up, OTP Verification, Forgot Password
  - `app/(onboarding)/` — 5-step onboarding wizard (DOB 18+, Identity & Preferences, Photos/Video, Interests & Coarse Location, Privacy Controls)
  - `app/(tabs)/` — 5-tab glassmorphic bottom navigation (`Home`, `Explore`, `VYBE`, `Messages`, `Profile`)
