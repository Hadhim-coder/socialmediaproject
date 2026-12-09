import { Types } from 'mongoose';
import { AuthorPreview, FeedComment, FeedPost, ReelItem, StoryPreview } from '@vybe/shared';
import { CommentModel } from '../models/Comment.model';
import { LikeModel } from '../models/Like.model';
import { PostModel } from '../models/Post.model';
import { IProfile, ProfileModel } from '../models/Profile.model';
import { ReelModel } from '../models/Reel.model';
import { StoryModel } from '../models/Story.model';
import { Errors } from '../utils/errors';
import { createNotification } from './notification.service';

function toAuthorPreview(profile: IProfile | undefined, fallbackUserId: string): AuthorPreview {
  return {
    userId: fallbackUserId,
    username: profile?.username || 'vybe.member',
    displayName: profile?.displayName || 'VYBE Member',
    avatarUrl: profile?.avatarUrl,
    isVerified: Boolean(profile?.isVerified),
    coarseCity:
      profile?.privacySettings?.showCoarseLocation === false
        ? undefined
        : profile?.coarseLocation?.city,
  };
}

export async function getHomeFeed(
  currentUserId: string,
  page = 1,
  limit = 15,
): Promise<{ posts: FeedPost[]; stories: StoryPreview[]; hasMore: boolean }> {
  const skip = (page - 1) * limit;
  const rawPosts = await PostModel.find({ isArchived: false })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .lean();

  const hasMore = rawPosts.length > limit;
  const posts = rawPosts.slice(0, limit);

  const rawStories =
    page === 1
      ? await StoryModel.find({ expiresAt: { $gt: new Date() } })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean()
      : [];

  const postIds = posts.map((p) => p._id);
  const authorIds = Array.from(
    new Set([
      ...posts.map((p) => p.authorId.toString()),
      ...rawStories.map((s) => s.authorId.toString()),
    ]),
  );

  const [profiles, userLikes, comments] = await Promise.all([
    ProfileModel.find({ userId: { $in: authorIds.map((id) => new Types.ObjectId(id)) } }).lean(),
    LikeModel.find({
      userId: new Types.ObjectId(currentUserId),
      targetType: 'post',
      targetId: { $in: postIds },
    })
      .select('targetId')
      .lean(),
    CommentModel.find({ postId: { $in: postIds } })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean(),
  ]);

  // Fetch profiles for comment authors as well
  const commentAuthorIds = Array.from(
    new Set(comments.map((c) => c.authorId.toString()).filter((id) => !authorIds.includes(id))),
  );
  const extraCommentProfiles =
    commentAuthorIds.length > 0
      ? await ProfileModel.find({
          userId: { $in: commentAuthorIds.map((id) => new Types.ObjectId(id)) },
        }).lean()
      : [];

  const profileMap = new Map<string, IProfile>();
  for (const p of [...profiles, ...extraCommentProfiles]) {
    profileMap.set(p.userId.toString(), p as unknown as IProfile);
  }

  const likedPostSet = new Set(userLikes.map((l) => l.targetId.toString()));

  const commentsByPost = new Map<string, FeedComment[]>();
  for (const c of comments) {
    const pid = c.postId.toString();
    const list = commentsByPost.get(pid) || [];
    if (list.length < 2) {
      list.push({
        id: c._id.toString(),
        postId: pid,
        author: toAuthorPreview(profileMap.get(c.authorId.toString()), c.authorId.toString()),
        text: c.text,
        createdAt: c.createdAt.toISOString(),
      });
      commentsByPost.set(pid, list);
    }
  }

  const feedPosts: FeedPost[] = posts.map((p) => {
    const pid = p._id.toString();
    const saved = (p.savedByUserIds || []).some((id) => id.toString() === currentUserId);
    return {
      id: pid,
      author: toAuthorPreview(profileMap.get(p.authorId.toString()), p.authorId.toString()),
      media: p.media,
      caption: p.caption,
      hashtags: p.hashtags || [],
      coarseLocationLabel: p.coarseLocationLabel,
      likesCount: p.likesCount,
      commentsCount: p.commentsCount,
      isLiked: likedPostSet.has(pid),
      isSaved: saved,
      previewComments: commentsByPost.get(pid) || [],
      createdAt: p.createdAt.toISOString(),
    };
  });

  const stories: StoryPreview[] = rawStories.map((s) => ({
    id: s._id.toString(),
    author: toAuthorPreview(profileMap.get(s.authorId.toString()), s.authorId.toString()),
    mediaUrl: s.mediaUrl,
    hasUnseen: !(s.viewerIds || []).some((id) => id.toString() === currentUserId),
    expiresAt: s.expiresAt.toISOString(),
  }));

  return { posts: feedPosts, stories, hasMore };
}

export async function togglePostLike(
  userId: string,
  postId: string,
): Promise<{ isLiked: boolean; likesCount: number }> {
  if (!Types.ObjectId.isValid(postId)) throw Errors.notFound('Post not found');
  const post = await PostModel.findById(postId);
  if (!post) throw Errors.notFound('Post not found');

  const userObjId = new Types.ObjectId(userId);
  const existing = await LikeModel.findOneAndDelete({
    userId: userObjId,
    targetType: 'post',
    targetId: post._id,
  });

  if (existing) {
    post.likesCount = Math.max(0, post.likesCount - 1);
    await post.save();
    return { isLiked: false, likesCount: post.likesCount };
  }

  await LikeModel.create({
    userId: userObjId,
    targetType: 'post',
    targetId: post._id,
  });
  post.likesCount += 1;
  await post.save();

  void createNotification({
    recipientId: post.authorId.toString(),
    actorId: userId,
    type: 'like',
    title: 'New Like on Your Post',
    body: 'Someone appreciated your latest VYBE post.',
    entityId: post._id.toString(),
    entityType: 'post',
  });

  return { isLiked: true, likesCount: post.likesCount };
}

export async function togglePostSave(
  userId: string,
  postId: string,
): Promise<{ isSaved: boolean }> {
  if (!Types.ObjectId.isValid(postId)) throw Errors.notFound('Post not found');
  const post = await PostModel.findById(postId);
  if (!post) throw Errors.notFound('Post not found');

  const idx = post.savedByUserIds.findIndex((id) => id.toString() === userId);
  if (idx >= 0) {
    post.savedByUserIds.splice(idx, 1);
    await post.save();
    return { isSaved: false };
  }

  post.savedByUserIds.push(new Types.ObjectId(userId));
  await post.save();
  return { isSaved: true };
}

export async function getPostComments(postId: string): Promise<FeedComment[]> {
  if (!Types.ObjectId.isValid(postId)) throw Errors.notFound('Post not found');
  const comments = await CommentModel.find({ postId: new Types.ObjectId(postId) })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const authorIds = Array.from(new Set(comments.map((c) => c.authorId.toString())));
  const profiles = await ProfileModel.find({
    userId: { $in: authorIds.map((id) => new Types.ObjectId(id)) },
  }).lean();
  const profileMap = new Map(
    profiles.map((p) => [p.userId.toString(), p as unknown as IProfile]),
  );

  return comments.map((c) => ({
    id: c._id.toString(),
    postId: c.postId.toString(),
    author: toAuthorPreview(profileMap.get(c.authorId.toString()), c.authorId.toString()),
    text: c.text,
    createdAt: c.createdAt.toISOString(),
  }));
}

export async function addPostComment(
  userId: string,
  postId: string,
  text: string,
): Promise<{ comment: FeedComment; commentsCount: number }> {
  if (!Types.ObjectId.isValid(postId)) throw Errors.notFound('Post not found');
  const post = await PostModel.findById(postId);
  if (!post) throw Errors.notFound('Post not found');

  const comment = await CommentModel.create({
    postId: post._id,
    authorId: new Types.ObjectId(userId),
    text,
  });

  post.commentsCount += 1;
  await post.save();

  const profile = await ProfileModel.findOne({ userId: new Types.ObjectId(userId) }).lean();

  void createNotification({
    recipientId: post.authorId.toString(),
    actorId: userId,
    type: 'comment',
    title: `${profile?.displayName || 'Someone'} commented`,
    body: text.slice(0, 140),
    entityId: post._id.toString(),
    entityType: 'post',
  });

  return {
    comment: {
      id: comment._id.toString(),
      postId: post._id.toString(),
      author: toAuthorPreview(profile as unknown as IProfile | undefined, userId),
      text: comment.text,
      createdAt: comment.createdAt.toISOString(),
    },
    commentsCount: post.commentsCount,
  };
}

export async function getReelsFeed(
  currentUserId: string,
  page = 1,
  limit = 12,
): Promise<{ reels: ReelItem[]; hasMore: boolean }> {
  const skip = (page - 1) * limit;
  const rawReels = await ReelModel.find()
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .lean();

  const hasMore = rawReels.length > limit;
  const reels = rawReels.slice(0, limit);

  const creatorIds = Array.from(new Set(reels.map((r) => r.creatorId.toString())));
  const reelIds = reels.map((r) => r._id);

  const [profiles, userLikes] = await Promise.all([
    ProfileModel.find({
      userId: { $in: creatorIds.map((id) => new Types.ObjectId(id)) },
    }).lean(),
    LikeModel.find({
      userId: new Types.ObjectId(currentUserId),
      targetType: 'reel',
      targetId: { $in: reelIds },
    })
      .select('targetId')
      .lean(),
  ]);

  const profileMap = new Map(
    profiles.map((p) => [p.userId.toString(), p as unknown as IProfile]),
  );
  const likedSet = new Set(userLikes.map((l) => l.targetId.toString()));

  const items: ReelItem[] = reels.map((r) => {
    const rid = r._id.toString();
    const isSaved = (r.savedByUserIds || []).some((id) => id.toString() === currentUserId);
    return {
      id: rid,
      creator: toAuthorPreview(profileMap.get(r.creatorId.toString()), r.creatorId.toString()),
      videoUrl: r.videoUrl,
      posterUrl: r.posterUrl,
      caption: r.caption,
      hashtags: r.hashtags || [],
      soundTitle: r.soundTitle,
      soundArtist: r.soundArtist,
      durationSeconds: r.durationSeconds,
      likesCount: r.likesCount,
      commentsCount: r.commentsCount,
      sharesCount: r.sharesCount,
      isLiked: likedSet.has(rid),
      isSaved,
      createdAt: r.createdAt.toISOString(),
    };
  });

  return { reels: items, hasMore };
}

export async function toggleReelLike(
  userId: string,
  reelId: string,
): Promise<{ isLiked: boolean; likesCount: number }> {
  if (!Types.ObjectId.isValid(reelId)) throw Errors.notFound('Reel not found');
  const reel = await ReelModel.findById(reelId);
  if (!reel) throw Errors.notFound('Reel not found');

  const userObjId = new Types.ObjectId(userId);
  const existing = await LikeModel.findOneAndDelete({
    userId: userObjId,
    targetType: 'reel',
    targetId: reel._id,
  });

  if (existing) {
    reel.likesCount = Math.max(0, reel.likesCount - 1);
    await reel.save();
    return { isLiked: false, likesCount: reel.likesCount };
  }

  await LikeModel.create({
    userId: userObjId,
    targetType: 'reel',
    targetId: reel._id,
  });
  reel.likesCount += 1;
  await reel.save();
  return { isLiked: true, likesCount: reel.likesCount };
}

export async function toggleReelSave(
  userId: string,
  reelId: string,
): Promise<{ isSaved: boolean }> {
  if (!Types.ObjectId.isValid(reelId)) throw Errors.notFound('Reel not found');
  const reel = await ReelModel.findById(reelId);
  if (!reel) throw Errors.notFound('Reel not found');

  const idx = reel.savedByUserIds.findIndex((id) => id.toString() === userId);
  if (idx >= 0) {
    reel.savedByUserIds.splice(idx, 1);
    await reel.save();
    return { isSaved: false };
  }

  reel.savedByUserIds.push(new Types.ObjectId(userId));
  await reel.save();
  return { isSaved: true };
}
