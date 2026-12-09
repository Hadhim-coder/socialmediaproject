import { Types } from 'mongoose';
import {
  calculateAgeUtc,
  DatingCandidate,
  DatingMatch,
  SwipeAction,
  SwipeResult,
} from '@vybe/shared';
import { MatchModel } from '../models/Match.model';
import { ProfileModel } from '../models/Profile.model';
import { SwipeModel } from '../models/Swipe.model';
import { UserModel } from '../models/User.model';
import { ensureDemoIncomingLikesForUser } from '../seed/demoData';
import { env } from '../config/env';
import { Errors } from '../utils/errors';
import { createNotification } from './notification.service';

function computeCompatibility(
  myInterests: string[],
  myCity: string | undefined,
  candidateInterests: string[],
  candidateCity: string | undefined,
): { score: number; shared: string[] } {
  const mySet = new Set(myInterests.map((s) => s.toLowerCase()));
  const shared = candidateInterests.filter((i) => mySet.has(i.toLowerCase()));
  let score = 72 + Math.min(20, shared.length * 6);
  if (myCity && candidateCity && myCity.toLowerCase() === candidateCity.toLowerCase()) {
    score += 5;
  }
  return { score: Math.min(98, score), shared };
}

export async function getDatingCandidates(
  currentUserId: string,
  limit = 20,
): Promise<DatingCandidate[]> {
  if (!env.isProd) {
    await ensureDemoIncomingLikesForUser(currentUserId);
  }

  const currentObjId = new Types.ObjectId(currentUserId);
  const [myProfile, priorSwipes, incomingLikes] = await Promise.all([
    ProfileModel.findOne({ userId: currentObjId }).lean(),
    SwipeModel.find({ swiperId: currentObjId }).select('targetUserId').lean(),
    SwipeModel.find({
      targetUserId: currentObjId,
      action: { $in: ['like', 'super_like'] },
    })
      .select('swiperId')
      .lean(),
  ]);

  const excludedUserIds = [
    currentObjId,
    ...priorSwipes.map((s) => s.targetUserId),
  ];

  const incomingSet = new Set(incomingLikes.map((s) => s.swiperId.toString()));

  const candidateProfiles = await ProfileModel.find({
    userId: { $nin: excludedUserIds },
    isDatingEnabled: true,
    onboardingCompleted: true,
    'privacySettings.discoverableInDating': { $ne: false },
  })
    .limit(limit)
    .lean();

  const candidateUserIds = candidateProfiles.map((p) => p.userId);
  const candidateUsers = await UserModel.find({
    _id: { $in: candidateUserIds },
    isAdult: true,
    status: 'active',
  })
    .select('dateOfBirth isAdult')
    .lean();

  const userMap = new Map(candidateUsers.map((u) => [u._id.toString(), u]));

  const myInterests = myProfile?.interests || [];
  const myCity = myProfile?.coarseLocation?.city;

  const results: DatingCandidate[] = [];
  for (const p of candidateProfiles) {
    const u = userMap.get(p.userId.toString());
    if (!u || !u.isAdult) continue;

    const showAge = p.privacySettings?.showAge !== false;
    const age =
      showAge && u.dateOfBirth
        ? calculateAgeUtc(u.dateOfBirth.toISOString().slice(0, 10))
        : undefined;
    const coarseCity =
      p.privacySettings?.showCoarseLocation === false ? undefined : p.coarseLocation?.city;

    const { score, shared } = computeCompatibility(
      myInterests,
      myCity,
      p.interests || [],
      coarseCity,
    );

    results.push({
      userId: p.userId.toString(),
      username: p.username || 'vybe.member',
      displayName: p.displayName || 'VYBE Member',
      ...(age !== undefined ? { age } : {}),
      bio: p.bio || '',
      profession: p.profession,
      education: p.education,
      photos: p.photos || [],
      coarseCity,
      interests: p.interests || [],
      sharedInterests: shared,
      relationshipIntention: p.relationshipIntention,
      isVerified: Boolean(p.isVerified),
      compatibilityScore: score,
      likedYou: incomingSet.has(p.userId.toString()),
    });
  }

  return results;
}

export async function recordSwipe(
  currentUserId: string,
  targetUserId: string,
  action: SwipeAction,
): Promise<SwipeResult> {
  if (!Types.ObjectId.isValid(targetUserId)) {
    throw Errors.notFound('Candidate not found');
  }
  if (currentUserId === targetUserId) {
    throw Errors.badRequest('Cannot swipe on yourself');
  }

  const targetUser = await UserModel.findById(targetUserId).select('isAdult status dateOfBirth').lean();
  if (!targetUser || targetUser.status !== 'active' || !targetUser.isAdult) {
    throw Errors.notFound('Candidate unavailable');
  }

  const swiperObjId = new Types.ObjectId(currentUserId);
  const targetObjId = new Types.ObjectId(targetUserId);

  await SwipeModel.findOneAndUpdate(
    { swiperId: swiperObjId, targetUserId: targetObjId },
    { $set: { action } },
    { upsert: true, new: true },
  );

  if (action === 'pass') {
    return { action, targetUserId, isMatch: false };
  }

  const reciprocal = await SwipeModel.findOne({
    swiperId: targetObjId,
    targetUserId: swiperObjId,
    action: { $in: ['like', 'super_like'] },
  }).lean();

  if (!reciprocal) {
    void createNotification({
      recipientId: targetUserId,
      actorId: currentUserId,
      type: 'dating_like',
      title: action === 'super_like' ? 'You received a Super Like!' : 'Someone liked you',
      body: 'Open VYBE Dating to see if you feel the vibe too.',
      entityId: currentUserId,
      entityType: 'profile',
    });
    return { action, targetUserId, isMatch: false };
  }

  const [myProfile, targetProfile] = await Promise.all([
    ProfileModel.findOne({ userId: swiperObjId }).lean(),
    ProfileModel.findOne({ userId: targetObjId }).lean(),
  ]);

  const { score } = computeCompatibility(
    myProfile?.interests || [],
    myProfile?.coarseLocation?.city,
    targetProfile?.interests || [],
    targetProfile?.coarseLocation?.city,
  );

  const pair = [currentUserId, targetUserId].sort();
  const userPairKey = `${pair[0]}:${pair[1]}`;
  const isSuperMatch = action === 'super_like' || reciprocal.action === 'super_like';

  const matchDoc = await MatchModel.findOneAndUpdate(
    { userPairKey },
    {
      $setOnInsert: {
        users: [swiperObjId, targetObjId],
        compatibilityScore: score,
        isSuperMatch,
        matchedAt: new Date(),
      },
    },
    { upsert: true, new: true },
  );

  void createNotification({
    recipientId: targetUserId,
    actorId: currentUserId,
    type: 'match',
    title: 'It’s a VYBE!',
    body: `You and ${myProfile?.displayName || 'a new match'} liked each other.`,
    entityId: matchDoc._id.toString(),
    entityType: 'match',
  });
  void createNotification({
    recipientId: currentUserId,
    actorId: targetUserId,
    type: 'match',
    title: 'It’s a VYBE!',
    body: `You matched with ${targetProfile?.displayName || 'someone new'} (${score}% compatibility).`,
    entityId: matchDoc._id.toString(),
    entityType: 'match',
  });

  const age =
    targetProfile?.privacySettings?.showAge !== false && targetUser.dateOfBirth
      ? calculateAgeUtc(targetUser.dateOfBirth.toISOString().slice(0, 10))
      : undefined;

  return {
    action,
    targetUserId,
    isMatch: true,
    match: {
      id: matchDoc._id.toString(),
      matchedAt: matchDoc.matchedAt.toISOString(),
      compatibilityScore: matchDoc.compatibilityScore,
      isSuperMatch: matchDoc.isSuperMatch,
      partner: {
        userId: targetUserId,
        username: targetProfile?.username || 'vybe.member',
        displayName: targetProfile?.displayName || 'VYBE Member',
        ...(age !== undefined ? { age } : {}),
        avatarUrl: targetProfile?.avatarUrl,
        coarseCity:
          targetProfile?.privacySettings?.showCoarseLocation === false
            ? undefined
            : targetProfile?.coarseLocation?.city,
        isVerified: Boolean(targetProfile?.isVerified),
        relationshipIntention: targetProfile?.relationshipIntention,
      },
    },
  };
}

export async function getUserMatches(currentUserId: string): Promise<DatingMatch[]> {
  const currentObjId = new Types.ObjectId(currentUserId);
  const matches = await MatchModel.find({ users: currentObjId })
    .sort({ matchedAt: -1 })
    .limit(50)
    .lean();

  const partnerIds = matches
    .map((m) => m.users.find((u) => u.toString() !== currentUserId))
    .filter((id): id is Types.ObjectId => Boolean(id));

  const [profiles, users] = await Promise.all([
    ProfileModel.find({ userId: { $in: partnerIds } }).lean(),
    UserModel.find({ _id: { $in: partnerIds } }).select('dateOfBirth').lean(),
  ]);

  const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return matches
    .map((m): DatingMatch | null => {
      const partnerId = m.users.find((u) => u.toString() !== currentUserId)?.toString();
      if (!partnerId) return null;
      const p = profileMap.get(partnerId);
      const u = userMap.get(partnerId);
      const age =
        p?.privacySettings?.showAge !== false && u?.dateOfBirth
          ? calculateAgeUtc(u.dateOfBirth.toISOString().slice(0, 10))
          : undefined;

      return {
        id: m._id.toString(),
        matchedAt: m.matchedAt.toISOString(),
        compatibilityScore: m.compatibilityScore,
        isSuperMatch: m.isSuperMatch,
        partner: {
          userId: partnerId,
          username: p?.username || 'vybe.member',
          displayName: p?.displayName || 'VYBE Member',
          ...(age !== undefined ? { age } : {}),
          avatarUrl: p?.avatarUrl,
          coarseCity:
            p?.privacySettings?.showCoarseLocation === false
              ? undefined
              : p?.coarseLocation?.city,
          isVerified: Boolean(p?.isVerified),
          relationshipIntention: p?.relationshipIntention,
        },
      };
    })
    .filter((m): m is DatingMatch => Boolean(m));
}
