process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
const { createApp } = await import('../dist/app.js');
const { connectDatabase, disconnectDatabase } = await import('../dist/config/database.js');
const { disconnectCache } = await import('../dist/config/redis.js');
const { seedDemoData } = await import('../dist/seed/demoData.js');

const app = createApp();

describe('VYBE Phase 1 — Auth & Onboarding API', () => {
  before(async () => {
    await connectDatabase();
  });

  after(async () => {
    await disconnectCache();
    await disconnectDatabase();
  });

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
  });

  it('returns healthy status from /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.database, 'connected');
  });

  it('registers a user, verifies OTP, logs in, and enforces refresh-token rotation + reuse detection', async () => {
    const registerRes = await request(app).post('/api/v1/auth/register').send({
      email: 'aria@vybe.app',
      password: 'Password123',
      displayName: 'Aria',
    });

    assert.equal(registerRes.status, 201);
    assert.equal(registerRes.body.success, true);
    assert.equal(registerRes.body.data.user.email, 'aria@vybe.app');
    assert.equal(registerRes.body.data.user.isEmailVerified, false);
    assert.ok(registerRes.body.data.tokens.accessToken);
    assert.ok(registerRes.body.data.tokens.refreshToken);
    const devOtp = registerRes.body.data.otpDispatch?.devOtp;
    assert.match(devOtp, /^\d{6}$/);

    // Duplicate email rejected
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      email: 'aria@vybe.app',
      password: 'Password123',
    });
    assert.equal(dupRes.status, 409);

    // Wrong OTP fails with remaining attempts
    const badOtpRes = await request(app).post('/api/v1/auth/otp/verify').send({
      channel: 'email',
      target: 'aria@vybe.app',
      purpose: 'verify_contact',
      code: '000000',
    });
    assert.equal(badOtpRes.status, 400);

    // Valid OTP marks email verified
    const verifyRes = await request(app).post('/api/v1/auth/otp/verify').send({
      channel: 'email',
      target: 'aria@vybe.app',
      purpose: 'verify_contact',
      code: devOtp,
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.data.session.user.isEmailVerified, true);

    // Login with password
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'aria@vybe.app',
      password: 'Password123',
    });
    assert.equal(loginRes.status, 200);
    const initialRefresh = loginRes.body.data.tokens.refreshToken;
    const accessToken = loginRes.body.data.tokens.accessToken;

    // Fetch /me
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.data.user.email, 'aria@vybe.app');

    // Rotate refresh token
    const rotateRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initialRefresh });
    assert.equal(rotateRes.status, 200);
    const rotatedRefresh = rotateRes.body.data.tokens.refreshToken;
    assert.notEqual(rotatedRefresh, initialRefresh);

    // Reusing already-rotated token triggers TOKEN_REUSE_DETECTED & revokes family
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: initialRefresh });
    assert.equal(reuseRes.status, 401);
    assert.equal(reuseRes.body.error.code, 'TOKEN_REUSE_DETECTED');

    // Even the newer rotated token in the compromised family is now revoked
    const postRevokeRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotatedRefresh });
    assert.equal(postRevokeRes.status, 401);
  });

  it('supports OAuth login and OTP password reset', async () => {
    const oauthRes = await request(app).post('/api/v1/auth/oauth').send({
      provider: 'google',
      idToken: 'dev-google-token-sample-123456',
      email: 'kai@vybe.app',
      displayName: 'Kai',
    });
    assert.equal(oauthRes.status, 200);
    assert.ok(oauthRes.body.data.user.authProviders.includes('google'));

    // Register password user then reset password
    await request(app).post('/api/v1/auth/register').send({
      email: 'nora@vybe.app',
      password: 'Password123',
    });

    const forgotRes = await request(app).post('/api/v1/auth/password/forgot').send({
      channel: 'email',
      target: 'nora@vybe.app',
    });
    assert.equal(forgotRes.status, 200);
    const resetOtp = forgotRes.body.data.devOtp;

    const resetRes = await request(app).post('/api/v1/auth/password/reset').send({
      channel: 'email',
      target: 'nora@vybe.app',
      code: resetOtp,
      newPassword: 'NewPassword456',
    });
    assert.equal(resetRes.status, 200);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'nora@vybe.app',
      password: 'Password123',
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'nora@vybe.app',
      password: 'NewPassword456',
    });
    assert.equal(newLogin.status, 200);
  });

  it('enforces 18+ adult-only dating gate and completes full adult onboarding', async () => {
    // 1) Under-18 user cannot enable dating
    const teenReg = await request(app).post('/api/v1/auth/register').send({
      email: 'teen@vybe.app',
      password: 'Password123',
    });
    const teenToken = teenReg.body.data.tokens.accessToken;

    const currentYear = new Date().getUTCFullYear();
    const teenDobRes = await request(app)
      .put('/api/v1/onboarding/dob')
      .set('Authorization', `Bearer ${teenToken}`)
      .send({ dateOfBirth: `${currentYear - 16}-05-15` });
    assert.equal(teenDobRes.status, 200);
    assert.equal(teenDobRes.body.data.user.isAdult, false);

    const teenDatingAttempt = await request(app)
      .put('/api/v1/onboarding/identity')
      .set('Authorization', `Bearer ${teenToken}`)
      .send({
        username: 'teen_social',
        displayName: 'Teen User',
        gender: 'non_binary',
        isDatingEnabled: true,
        datingPreferences: ['everyone'],
      });
    assert.equal(teenDatingAttempt.status, 403);
    assert.equal(teenDatingAttempt.body.error.code, 'ADULT_ONLY_DATING');

    // 2) Adult user completes full onboarding
    const adultReg = await request(app).post('/api/v1/auth/register').send({
      phone: '+919876543210',
      password: 'Password123',
    });
    assert.equal(adultReg.status, 201);
    const adultToken = adultReg.body.data.tokens.accessToken;

    const dobRes = await request(app)
      .put('/api/v1/onboarding/dob')
      .set('Authorization', `Bearer ${adultToken}`)
      .send({ dateOfBirth: '1999-04-12' });
    assert.equal(dobRes.status, 200);
    assert.equal(dobRes.body.data.user.isAdult, true);

    const usernameCheck = await request(app)
      .get('/api/v1/onboarding/username-available?username=zara.vibes')
      .set('Authorization', `Bearer ${adultToken}`);
    assert.equal(usernameCheck.status, 200);
    assert.equal(usernameCheck.body.data.available, true);

    const identityRes = await request(app)
      .put('/api/v1/onboarding/identity')
      .set('Authorization', `Bearer ${adultToken}`)
      .send({
        username: 'zara.vibes',
        displayName: 'Zara Kapoor',
        bio: 'Design, vinyl records & late night espresso.',
        gender: 'woman',
        isDatingEnabled: true,
        datingPreferences: ['men', 'non_binary'],
        relationshipIntention: 'meaningful_connection',
      });
    assert.equal(identityRes.status, 200);
    assert.equal(identityRes.body.data.profile.onboardingStep, 'media');

    const mediaRes = await request(app)
      .put('/api/v1/onboarding/media')
      .set('Authorization', `Bearer ${adultToken}`)
      .send({
        photos: [
          {
            id: 'p1',
            url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb',
            isPrimary: true,
            order: 0,
          },
        ],
      });
    assert.equal(mediaRes.status, 200);
    assert.ok(mediaRes.body.data.profile.avatarUrl.includes('unsplash.com'));

    const interestsRes = await request(app)
      .put('/api/v1/onboarding/interests')
      .set('Authorization', `Bearer ${adultToken}`)
      .send({
        interests: ['Photography', 'Vinyl & Hi-Fi', 'Specialty Coffee', 'Indie Cinema'],
        coarseLocation: {
          city: 'Mumbai',
          region: 'Maharashtra',
          country: 'India',
          searchRadiusKm: 25,
        },
      });
    assert.equal(interestsRes.status, 200);
    assert.equal(interestsRes.body.data.profile.coarseLocation.city, 'Mumbai');

    const privacyRes = await request(app)
      .put('/api/v1/onboarding/privacy')
      .set('Authorization', `Bearer ${adultToken}`)
      .send({
        profileVisibility: 'everyone',
        showAge: true,
        showCoarseLocation: true,
        showOnlineStatus: true,
        showReadReceipts: true,
        allowMessageRequests: true,
        discoverableInDating: true,
      });
    assert.equal(privacyRes.status, 200);
    assert.equal(privacyRes.body.data.profile.onboardingCompleted, true);
    assert.equal(privacyRes.body.data.profile.onboardingStep, 'completed');
  });

  it('seeds demo feed, stories, reels, and dating matches idempotently and supports interactions', async () => {
    const firstSeed = await seedDemoData();
    assert.equal(firstSeed.postsSeeded, 5);
    assert.equal(firstSeed.reelsSeeded, 4);
    assert.equal(firstSeed.storiesSeeded, 5);
    assert.equal(firstSeed.matchesSeeded, 1);

    // Second seed is idempotent (0 duplicates created)
    const secondSeed = await seedDemoData();
    assert.equal(secondSeed.postsSeeded, 0);
    assert.equal(secondSeed.reelsSeeded, 0);

    // Login as seeded demo user
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'demo@vybe.app',
      password: 'DemoVybe123',
    });
    assert.equal(loginRes.status, 200);
    const token = loginRes.body.data.tokens.accessToken;

    // Fetch Feed + Stories
    const feedRes = await request(app)
      .get('/api/v1/feed')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(feedRes.status, 200);
    assert.equal(feedRes.body.data.posts.length, 5);
    assert.equal(feedRes.body.data.stories.length, 5);

    const targetPostId = feedRes.body.data.posts[0].id;
    const likeRes = await request(app)
      .post(`/api/v1/feed/${targetPostId}/like`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(likeRes.status, 200);
    assert.equal(likeRes.body.data.isLiked, true);

    const commentRes = await request(app)
      .post(`/api/v1/feed/${targetPostId}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Incredible soundscape!' });
    assert.equal(commentRes.status, 201);
    assert.equal(commentRes.body.data.comment.text, 'Incredible soundscape!');

    // Fetch Reels
    const reelsRes = await request(app)
      .get('/api/v1/reels')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(reelsRes.status, 200);
    assert.equal(reelsRes.body.data.reels.length, 4);

    // Dating Discover + Mutual Match on swipe
    const discoverRes = await request(app)
      .get('/api/v1/dating/discover')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(discoverRes.status, 200);
    assert.ok(discoverRes.body.data.candidates.length >= 4);

    const likedCandidate = discoverRes.body.data.candidates.find((c) => c.likedYou);
    assert.ok(likedCandidate, 'Expected at least one demo candidate who liked demo user');

    const swipeRes = await request(app)
      .post('/api/v1/dating/swipe')
      .set('Authorization', `Bearer ${token}`)
      .send({ targetUserId: likedCandidate.userId, action: 'like' });
    assert.equal(swipeRes.status, 200);
    assert.equal(swipeRes.body.data.isMatch, true);
    assert.ok(swipeRes.body.data.match.id);

    const matchesRes = await request(app)
      .get('/api/v1/dating/matches')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(matchesRes.status, 200);
    assert.ok(matchesRes.body.data.matches.length >= 2);

    // Real-time Messaging: list conversations, send message with reply, edit, react & accept request
    const convsRes = await request(app)
      .get('/api/v1/messages/conversations')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(convsRes.status, 200);
    assert.ok(convsRes.body.data.conversations.length >= 3);

    const activeConv = convsRes.body.data.conversations.find((c) => c.status === 'active');
    const requestConv = convsRes.body.data.conversations.find((c) => c.status === 'request');
    assert.ok(activeConv);
    assert.ok(requestConv);

    const threadRes = await request(app)
      .get(`/api/v1/messages/conversations/${activeConv.id}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(threadRes.status, 200);
    assert.ok(threadRes.body.data.messages.length >= 1);
    const parentMsgId = threadRes.body.data.messages[0].id;

    const sendRes = await request(app)
      .post(`/api/v1/messages/conversations/${activeConv.id}/messages`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Count me in for Thursday!', replyToMessageId: parentMsgId });
    assert.equal(sendRes.status, 201);
    assert.equal(sendRes.body.data.message.replyTo.id, parentMsgId);

    const sentId = sendRes.body.data.message.id;
    const editRes = await request(app)
      .patch(`/api/v1/messages/${sentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ text: 'Count me in for Thursday at 8 PM!' });
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.data.message.isEdited, true);

    const reactRes = await request(app)
      .post(`/api/v1/messages/${sentId}/react`)
      .set('Authorization', `Bearer ${token}`)
      .send({ emoji: '❤️' });
    assert.equal(reactRes.status, 200);
    assert.equal(reactRes.body.data.message.reactions.length, 1);

    const acceptRes = await request(app)
      .post(`/api/v1/messages/conversations/${requestConv.id}/accept`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.data.conversation.status, 'active');

    // Notifications: list, unread count, mark single read, mark all read, push prefs & token
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.data.notifications.length >= 6);
    assert.ok(notifRes.body.data.unreadCount >= 4);

    const firstUnread = notifRes.body.data.notifications.find((n) => !n.isRead);
    const markOneRes = await request(app)
      .post(`/api/v1/notifications/${firstUnread.id}/read`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(markOneRes.status, 200);
    assert.equal(markOneRes.body.data.unreadCount, notifRes.body.data.unreadCount - 1);

    const markAllRes = await request(app)
      .post('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(markAllRes.status, 200);
    assert.equal(markAllRes.body.data.unreadCount, 0);

    const prefsUpdateRes = await request(app)
      .put('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ calls: false, systemAnnouncements: true });
    assert.equal(prefsUpdateRes.status, 200);
    assert.equal(prefsUpdateRes.body.data.preferences.calls, false);

    const pushTokenRes = await request(app)
      .post('/api/v1/notifications/push-token')
      .set('Authorization', `Bearer ${token}`)
      .send({ token: 'ExponentPushToken[demo123456789]', platform: 'android' });
    assert.equal(pushTokenRes.status, 200);
    assert.equal(pushTokenRes.body.data.registered, true);
  });
});
