import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { DatingPreference, Gender, RelationshipIntention } from '@vybe/shared';
import { CommentModel } from '../models/Comment.model';
import { ConversationModel } from '../models/Conversation.model';
import { LikeModel } from '../models/Like.model';
import { MatchModel } from '../models/Match.model';
import { MessageModel } from '../models/Message.model';
import { NotificationModel } from '../models/Notification.model';
import { PostModel } from '../models/Post.model';
import { ProfileModel } from '../models/Profile.model';
import { ReelModel } from '../models/Reel.model';
import { StoryModel } from '../models/Story.model';
import { SwipeModel } from '../models/Swipe.model';
import { UserModel } from '../models/User.model';

interface DemoPersonaSpec {
  email: string;
  username: string;
  displayName: string;
  dob: string;
  gender: Gender;
  datingPreferences: DatingPreference[];
  relationshipIntention: RelationshipIntention;
  bio: string;
  profession: string;
  education: string;
  city: string;
  region: string;
  country: string;
  interests: string[];
  photos: string[];
  likesCurrentUsers?: boolean;
}

const DEMO_PERSONAS: DemoPersonaSpec[] = [
  {
    email: 'aria.kapoor@demo.vybe.app',
    username: 'aria.k',
    displayName: 'Aria Kapoor',
    dob: '1999-03-18',
    gender: 'woman',
    datingPreferences: ['men', 'non_binary'],
    relationshipIntention: 'meaningful_connection',
    bio: 'Product designer chasing golden-hour frames, vinyl lounges & pour-over coffee.',
    profession: 'Senior Product Designer',
    education: 'NID Ahmedabad',
    city: 'Mumbai',
    region: 'Maharashtra',
    country: 'India',
    interests: ['Photography', 'Vinyl & Hi-Fi', 'Specialty Coffee', 'Indie Cinema', 'Art Galleries'],
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=900&q=80',
    ],
    likesCurrentUsers: true,
  },
  {
    email: 'kabir.mehta@demo.vybe.app',
    username: 'kabir.m',
    displayName: 'Kabir Mehta',
    dob: '1997-08-11',
    gender: 'man',
    datingPreferences: ['women', 'everyone'],
    relationshipIntention: 'long_term',
    bio: 'Architect by weekday, acoustic sets & coastal trail runner on weekends.',
    profession: 'Urban Architect',
    education: 'CEPT University',
    city: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    interests: ['Architecture', 'Morning Runs', 'Live Gigs', 'Specialty Coffee', 'Travel Hacking'],
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=80',
    ],
    likesCurrentUsers: true,
  },
  {
    email: 'meera.sen@demo.vybe.app',
    username: 'meera.s',
    displayName: 'Meera Sen',
    dob: '2000-01-27',
    gender: 'woman',
    datingPreferences: ['everyone'],
    relationshipIntention: 'meaningful_connection',
    bio: 'Curating indie film nights, ceramic studios & late-night street tacos.',
    profession: 'Creative Director',
    education: 'St. Xavier’s',
    city: 'Mumbai',
    region: 'Maharashtra',
    country: 'India',
    interests: ['Indie Cinema', 'Digital Art', 'Street Food', 'Jazz Lounges', 'Fashion'],
    photos: [
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=900&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=900&q=80',
    ],
    likesCurrentUsers: true,
  },
  {
    email: 'rohan.verma@demo.vybe.app',
    username: 'rohan.v',
    displayName: 'Rohan Verma',
    dob: '1996-11-04',
    gender: 'man',
    datingPreferences: ['women'],
    relationshipIntention: 'short_term_open',
    bio: 'Building AI tools, surfing dawn patrol in Goa & collecting analog synths.',
    profession: 'Founder & ML Engineer',
    education: 'IIT Bombay',
    city: 'Goa',
    region: 'Goa',
    country: 'India',
    interests: ['Startups', 'AI & Design', 'Surfing', 'Electronic', 'DJing'],
    photos: [
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=80',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=900&q=80',
    ],
  },
  {
    email: 'diya.rao@demo.vybe.app',
    username: 'diya.r',
    displayName: 'Diya Rao',
    dob: '1998-06-22',
    gender: 'woman',
    datingPreferences: ['men'],
    relationshipIntention: 'long_term',
    bio: 'Pilates instructor & pastry obsessive. Tell me your go-to Sunday ritual.',
    profession: 'Wellness Coach',
    education: 'Symbiosis Pune',
    city: 'Pune',
    region: 'Maharashtra',
    country: 'India',
    interests: ['Pilates', 'Cooking', 'Fine Dining', 'Mindfulness', 'Yoga'],
    photos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=900&q=80',
      'https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?w=900&q=80',
    ],
  },
  {
    email: 'ishaan.t@demo.vybe.app',
    username: 'ishaan.t',
    displayName: 'Ishaan Thapar',
    dob: '1998-09-14',
    gender: 'non_binary',
    datingPreferences: ['everyone'],
    relationshipIntention: 'meaningful_connection',
    bio: 'Editorial photographer & rooftop jazz enthusiast. Always down for gallery hops.',
    profession: 'Editorial Photographer',
    education: 'NIFT Delhi',
    city: 'New Delhi',
    region: 'Delhi',
    country: 'India',
    interests: ['Photography', 'Fashion', 'Jazz Lounges', 'Writing', 'Festivals'],
    photos: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=900&q=80',
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=900&q=80',
    ],
  },
];

export interface SeedSummary {
  usersSeeded: number;
  postsSeeded: number;
  storiesSeeded: number;
  reelsSeeded: number;
  matchesSeeded: number;
}

export async function seedDemoData(): Promise<SeedSummary> {
  const passwordHash = await bcrypt.hash('DemoVybe123', 10);
  const userIdsByUsername = new Map<string, Types.ObjectId>();

  for (const spec of DEMO_PERSONAS) {
    let user = await UserModel.findOne({ email: spec.email });
    if (!user) {
      user = await UserModel.create({
        email: spec.email,
        passwordHash,
        authProviders: ['email'],
        isEmailVerified: true,
        dateOfBirth: new Date(`${spec.dob}T00:00:00.000Z`),
        isAdult: true,
        ageVerifiedAt: new Date(),
        role: 'user',
        status: 'active',
        subscriptionTier: 'vybe_plus',
      });
    }

    await ProfileModel.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          username: spec.username,
          displayName: spec.displayName,
          bio: spec.bio,
          profession: spec.profession,
          education: spec.education,
          avatarUrl: spec.photos[0],
          photos: spec.photos.map((url, idx) => ({
            id: `${spec.username}_p${idx}`,
            url,
            isPrimary: idx === 0,
            order: idx,
          })),
          gender: spec.gender,
          datingPreferences: spec.datingPreferences,
          relationshipIntention: spec.relationshipIntention,
          interests: spec.interests,
          coarseLocation: {
            city: spec.city,
            region: spec.region,
            country: spec.country,
            searchRadiusKm: 40,
          },
          isDatingEnabled: true,
          isVerified: true,
          onboardingStep: 'completed',
          onboardingCompleted: true,
          followersCount: 1200 + Math.floor(Math.random() * 800),
          followingCount: 310 + Math.floor(Math.random() * 140),
        },
      },
      { upsert: true, new: true },
    );

    userIdsByUsername.set(spec.username, user._id as Types.ObjectId);
  }

  // Also ensure a dedicated test/demo login user exists
  let demoAccount = await UserModel.findOne({ email: 'demo@vybe.app' });
  if (!demoAccount) {
    demoAccount = await UserModel.create({
      email: 'demo@vybe.app',
      passwordHash,
      authProviders: ['email'],
      isEmailVerified: true,
      dateOfBirth: new Date('1998-05-10T00:00:00.000Z'),
      isAdult: true,
      ageVerifiedAt: new Date(),
      role: 'user',
      status: 'active',
      subscriptionTier: 'vybe_elite',
    });
    await ProfileModel.findOneAndUpdate(
      { userId: demoAccount._id },
      {
        $set: {
          username: 'demo.vybe',
          displayName: 'Alex Mercer',
          bio: 'Exploring VYBE Social, Reels & Curated Matches.',
          profession: 'Creative Technologist',
          avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=900&q=80',
          photos: [
            {
              id: 'demo_p0',
              url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=900&q=80',
              isPrimary: true,
              order: 0,
            },
          ],
          gender: 'man',
          datingPreferences: ['everyone'],
          relationshipIntention: 'meaningful_connection',
          interests: ['Photography', 'Vinyl & Hi-Fi', 'Specialty Coffee', 'Startups', 'Indie Cinema'],
          coarseLocation: {
            city: 'Mumbai',
            region: 'Maharashtra',
            country: 'India',
            searchRadiusKm: 50,
          },
          isDatingEnabled: true,
          isVerified: true,
          onboardingStep: 'completed',
          onboardingCompleted: true,
        },
      },
      { upsert: true, new: true },
    );
  }

  const ariaId = userIdsByUsername.get('aria.k')!;
  const kabirId = userIdsByUsername.get('kabir.m')!;
  const meeraId = userIdsByUsername.get('meera.s')!;
  const rohanId = userIdsByUsername.get('rohan.v')!;
  const diyaId = userIdsByUsername.get('diya.r')!;
  const ishaanId = userIdsByUsername.get('ishaan.t')!;

  // Seed 24h Stories if none active
  let storiesSeeded = 0;
  const activeStories = await StoryModel.countDocuments({ expiresAt: { $gt: new Date() } });
  if (activeStories === 0) {
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const storyPayloads = [
      {
        authorId: ariaId,
        mediaUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900&q=80',
        caption: 'Late-night vinyl listening session',
      },
      {
        authorId: kabirId,
        mediaUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=80',
        caption: 'Morning pour-over before site walk',
      },
      {
        authorId: meeraId,
        mediaUrl: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=900&q=80',
        caption: 'Gallery opening tonight in Kala Ghoda',
      },
      {
        authorId: rohanId,
        mediaUrl: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=900&q=80',
        caption: 'Dawn patrol glass-off',
      },
      {
        authorId: diyaId,
        mediaUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900&q=80',
        caption: 'Sunday sourdough & matcha',
      },
    ];
    await StoryModel.insertMany(storyPayloads.map((s) => ({ ...s, expiresAt })));
    storiesSeeded = storyPayloads.length;
  }

  // Seed Social Feed Posts if empty
  let postsSeeded = 0;
  const existingPosts = await PostModel.countDocuments();
  if (existingPosts === 0) {
    const now = Date.now();
    const posts = await PostModel.insertMany([
      {
        authorId: ariaId,
        media: [
          {
            id: 'post_aria_1',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1080&q=80',
            aspectRatio: 0.85,
          },
          {
            id: 'post_aria_2',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1080&q=80',
            aspectRatio: 0.85,
          },
        ],
        caption:
          'Warm analog evenings, velvet acoustics, and zero rush. Swipe for the setlist from last night’s listening room.',
        hashtags: ['vinyl', 'vybemoments', 'mumbainights'],
        coarseLocationLabel: 'Bandra · Mumbai',
        likesCount: 248,
        commentsCount: 2,
        createdAt: new Date(now - 2 * 60 * 60 * 1000),
      },
      {
        authorId: kabirId,
        media: [
          {
            id: 'post_kabir_1',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1080&q=80',
            aspectRatio: 1,
          },
        ],
        caption:
          'Brutalist concrete meets morning sunlight and single-origin espresso. Best corner in Indiranagar to sketch.',
        hashtags: ['architecture', 'specialtycoffee', 'bengaluru'],
        coarseLocationLabel: 'Indiranagar · Bengaluru',
        likesCount: 184,
        commentsCount: 1,
        createdAt: new Date(now - 5 * 60 * 60 * 1000),
      },
      {
        authorId: meeraId,
        media: [
          {
            id: 'post_meera_1',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1080&q=80',
            aspectRatio: 0.8,
          },
          {
            id: 'post_meera_2',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?w=1080&q=80',
            aspectRatio: 0.8,
          },
        ],
        caption:
          'Weekend studio textures — cobalt pigments, 35mm film stills, and preparations for Friday’s indie showcase.',
        hashtags: ['artstudio', 'indiecinema', 'creativecircle'],
        coarseLocationLabel: 'Colaba · Mumbai',
        likesCount: 312,
        commentsCount: 1,
        createdAt: new Date(now - 9 * 60 * 60 * 1000),
      },
      {
        authorId: rohanId,
        media: [
          {
            id: 'post_rohan_1',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1080&q=80',
            aspectRatio: 1.1,
          },
        ],
        caption:
          'Swapped the desk setup for 6 AM swells in Assagao. Nothing clears mental clutter like salt water.',
        hashtags: ['goa', 'surfing', 'founderlife'],
        coarseLocationLabel: 'Assagao · Goa',
        likesCount: 419,
        commentsCount: 1,
        createdAt: new Date(now - 16 * 60 * 60 * 1000),
      },
      {
        authorId: diyaId,
        media: [
          {
            id: 'post_diya_1',
            type: 'image',
            url: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=1080&q=80',
            aspectRatio: 0.85,
          },
        ],
        caption:
          'Slow strength, intentional movement, and fresh cardamom croissants right after class. Balance is the whole vibe.',
        hashtags: ['pilates', 'wellness', 'pune'],
        coarseLocationLabel: 'Koregaon Park · Pune',
        likesCount: 276,
        commentsCount: 0,
        createdAt: new Date(now - 22 * 60 * 60 * 1000),
      },
    ]);

    postsSeeded = posts.length;

    await CommentModel.insertMany([
      {
        postId: posts[0]._id,
        authorId: meeraId,
        text: 'That second frame looks straight out of a Wong Kar-wai film!',
      },
      {
        postId: posts[0]._id,
        authorId: kabirId,
        text: 'Save me a seat next Friday, bringing two Japanese jazz pressings.',
      },
      {
        postId: posts[1]._id,
        authorId: ariaId,
        text: 'Need the name of this roastery next time I fly into BLR.',
      },
      {
        postId: posts[2]._id,
        authorId: ishaanId,
        text: 'The cobalt palette is unreal. See you at the opening!',
      },
      {
        postId: posts[3]._id,
        authorId: diyaId,
        text: 'Sunrise sessions hit completely differently.',
      },
    ]);
  }

  // Seed Reels if empty
  let reelsSeeded = 0;
  const existingReels = await ReelModel.countDocuments();
  if (existingReels === 0) {
    const reels = await ReelModel.insertMany([
      {
        creatorId: ariaId,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        posterUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&q=80',
        caption: 'Golden hour rooftops & electric skies — weekend mood check ✨',
        hashtags: ['vybereels', 'goldenhour', 'citylights'],
        soundTitle: 'Midnight Velvet (VIP Edit)',
        soundArtist: 'Solis & Aria',
        durationSeconds: 15,
        likesCount: 1420,
        commentsCount: 84,
        sharesCount: 41,
      },
      {
        creatorId: rohanId,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        posterUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&q=80',
        caption: 'Chasing coastline curves from Goa down to Gokarna 🌊',
        hashtags: ['roadtrip', 'coastal', 'travelreels'],
        soundTitle: 'Ocean Drive Echo',
        soundArtist: 'Kora Waves',
        durationSeconds: 18,
        likesCount: 2890,
        commentsCount: 132,
        sharesCount: 118,
      },
      {
        creatorId: meeraId,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
        posterUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=900&q=80',
        caption: 'Behind the lens: neon reflections & midnight film club 🎬',
        hashtags: ['filmmaking', 'neon', 'afterhours'],
        soundTitle: 'Violet Static',
        soundArtist: 'Nocturne Collective',
        durationSeconds: 14,
        likesCount: 965,
        commentsCount: 47,
        sharesCount: 29,
      },
      {
        creatorId: kabirId,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
        posterUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900&q=80',
        caption: '30 seconds of calm: espresso extraction & morning design notes ☕',
        hashtags: ['coffeeaesthetic', 'designlife', 'morningritual'],
        soundTitle: 'Warm Lo-Fi Breeze',
        soundArtist: 'Cafe Stereo',
        durationSeconds: 16,
        likesCount: 1730,
        commentsCount: 62,
        sharesCount: 54,
      },
    ]);
    reelsSeeded = reels.length;
  }

  // Seed Dating Swipes & a ready-made Match for demo@vybe.app
  let matchesSeeded = 0;
  const existingMatches = await MatchModel.countDocuments();
  if (existingMatches === 0 && demoAccount) {
    const demoId = demoAccount._id as Types.ObjectId;
    // Mutual match between demo@vybe.app and Ishaan, plus incoming likes from Aria, Kabir, Meera
    const pair = [demoId.toString(), ishaanId.toString()].sort();
    await SwipeModel.updateOne(
      { swiperId: demoId, targetUserId: ishaanId },
      { $setOnInsert: { action: 'like' } },
      { upsert: true },
    );
    await SwipeModel.updateOne(
      { swiperId: ishaanId, targetUserId: demoId },
      { $setOnInsert: { action: 'super_like' } },
      { upsert: true },
    );
    await MatchModel.updateOne(
      { userPairKey: `${pair[0]}:${pair[1]}` },
      {
        $setOnInsert: {
          users: [demoId, ishaanId],
          compatibilityScore: 91,
          isSuperMatch: true,
          matchedAt: new Date(),
        },
      },
      { upsert: true },
    );
    matchesSeeded = 1;

    await ensureDemoIncomingLikesForUser(demoId.toString());
  }

  // Seed demo Conversations & Messages if none exist
  const existingConversations = await ConversationModel.countDocuments();
  if (existingConversations === 0 && demoAccount) {
    const demoId = demoAccount._id as Types.ObjectId;
    const now = Date.now();

    const pairIshaan = [demoId.toString(), ishaanId.toString()].sort().join(':');
    const convMatch = await ConversationModel.create({
      participants: [demoId, ishaanId],
      participantPairKey: pairIshaan,
      kind: 'match',
      status: 'active',
      lastMessageText: 'That gallery rooftop jazz set sounds incredible — Thursday at 8?',
      lastMessageAt: new Date(now - 18 * 60 * 1000),
      lastMessageSenderId: ishaanId,
      unreadCounts: { [demoId.toString()]: 1 },
    });

    const m1 = await MessageModel.create({
      conversationId: convMatch._id,
      senderId: demoId,
      type: 'text',
      text: 'Loved your photo series from Kala Ghoda!',
      readByUserIds: [demoId, ishaanId],
      createdAt: new Date(now - 45 * 60 * 1000),
    });

    await MessageModel.create({
      conversationId: convMatch._id,
      senderId: ishaanId,
      type: 'text',
      text: 'Thank you! That gallery rooftop jazz set sounds incredible — Thursday at 8?',
      replyToMessageId: m1._id,
      reactions: [{ userId: demoId.toString(), emoji: '🔥' }],
      readByUserIds: [ishaanId],
      createdAt: new Date(now - 18 * 60 * 1000),
    });

    const pairAria = [demoId.toString(), ariaId.toString()].sort().join(':');
    const convSocial = await ConversationModel.create({
      participants: [demoId, ariaId],
      participantPairKey: pairAria,
      kind: 'social',
      status: 'active',
      lastMessageText: 'Sending over the vinyl listening room playlist now ✨',
      lastMessageAt: new Date(now - 3 * 60 * 60 * 1000),
      lastMessageSenderId: ariaId,
      unreadCounts: { [demoId.toString()]: 1 },
    });

    await MessageModel.create({
      conversationId: convSocial._id,
      senderId: ariaId,
      type: 'text',
      text: 'Sending over the vinyl listening room playlist now ✨',
      readByUserIds: [ariaId],
      createdAt: new Date(now - 3 * 60 * 60 * 1000),
    });

    const pairRohan = [demoId.toString(), rohanId.toString()].sort().join(':');
    const convRequest = await ConversationModel.create({
      participants: [demoId, rohanId],
      participantPairKey: pairRohan,
      kind: 'social',
      status: 'request',
      requestedBy: rohanId,
      lastMessageText: 'Hey Alex! Saw your AI & Design interest — hosting a Goa founders meetup next week.',
      lastMessageAt: new Date(now - 7 * 60 * 60 * 1000),
      lastMessageSenderId: rohanId,
      unreadCounts: { [demoId.toString()]: 1 },
    });

    await MessageModel.create({
      conversationId: convRequest._id,
      senderId: rohanId,
      type: 'text',
      text: 'Hey Alex! Saw your AI & Design interest — hosting a Goa founders meetup next week.',
      readByUserIds: [rohanId],
      createdAt: new Date(now - 7 * 60 * 60 * 1000),
    });
  }

  // Seed demo Notifications if none exist
  const existingNotifications = await NotificationModel.countDocuments();
  if (existingNotifications === 0 && demoAccount) {
    const demoId = demoAccount._id as Types.ObjectId;
    const now = Date.now();
    await NotificationModel.insertMany([
      {
        recipientId: demoId,
        actorId: ishaanId,
        type: 'match',
        title: 'It’s a VYBE!',
        body: 'You and Ishaan Thapar matched with 91% compatibility.',
        entityType: 'match',
        isRead: false,
        createdAt: new Date(now - 12 * 60 * 1000),
      },
      {
        recipientId: demoId,
        actorId: ariaId,
        type: 'dating_like',
        title: 'Aria sent you a Super Like',
        body: 'Check VYBE Dating to see if you feel the vibe.',
        entityType: 'profile',
        isRead: false,
        createdAt: new Date(now - 42 * 60 * 1000),
      },
      {
        recipientId: demoId,
        actorId: kabirId,
        type: 'follow',
        title: 'New Follower',
        body: 'Kabir Mehta started following your profile.',
        entityType: 'profile',
        isRead: false,
        createdAt: new Date(now - 2 * 60 * 60 * 1000),
      },
      {
        recipientId: demoId,
        actorId: meeraId,
        type: 'story_reaction',
        title: 'Story Reaction',
        body: 'Meera Sen reacted 🔥 to your story.',
        entityType: 'story',
        isRead: true,
        createdAt: new Date(now - 5 * 60 * 60 * 1000),
      },
      {
        recipientId: demoId,
        actorId: rohanId,
        type: 'message',
        title: 'Message Request',
        body: 'Rohan Verma sent you a message request.',
        entityType: 'conversation',
        isRead: false,
        createdAt: new Date(now - 7 * 60 * 60 * 1000),
      },
      {
        recipientId: demoId,
        type: 'system',
        title: 'Welcome to VYBE',
        body: 'Your account is protected with 18+ safety controls and coarse-only location privacy.',
        entityType: 'system',
        isRead: true,
        createdAt: new Date(now - 24 * 60 * 60 * 1000),
      },
    ]);
  }

  // Suppress unused import lint if LikeModel used elsewhere
  void LikeModel;

  return {
    usersSeeded: DEMO_PERSONAS.length + 1,
    postsSeeded,
    storiesSeeded,
    reelsSeeded,
    matchesSeeded,
  };
}

/**
 * Ensures newly signed-up adult users have incoming demo likes from curated personas
 * so testing swipe-right mutual matching works immediately out of the box.
 */
export async function ensureDemoIncomingLikesForUser(userId: string): Promise<void> {
  const targetId = new Types.ObjectId(userId);
  const likerEmails = DEMO_PERSONAS.filter((p) => p.likesCurrentUsers).map((p) => p.email);
  const likers = await UserModel.find({ email: { $in: likerEmails } }).select('_id').lean();
  if (likers.length === 0) return;

  const existingSwipes = await SwipeModel.countDocuments({
    swiperId: { $in: likers.map((l) => l._id) },
    targetUserId: targetId,
  });
  if (existingSwipes > 0) return;

  for (let i = 0; i < likers.length; i++) {
    const swiperId = likers[i]._id;
    if (swiperId.toString() === userId) continue;
    await SwipeModel.updateOne(
      { swiperId, targetUserId: targetId },
      { $setOnInsert: { action: i === 0 ? 'super_like' : 'like' } },
      { upsert: true },
    );
  }
}
