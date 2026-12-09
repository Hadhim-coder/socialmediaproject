import { Router } from 'express';
import { createCommentSchema } from '@vybe/shared';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  addPostComment,
  getHomeFeed,
  getPostComments,
  togglePostLike,
  togglePostSave,
} from '../services/content.service';
import { sendSuccess } from '../utils/response';

export const feedRouter = Router();

feedRouter.use(requireAuth);

feedRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 15));
    const result = await getHomeFeed(req.auth!.sub, page, limit);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

feedRouter.post('/:postId/like', async (req, res, next) => {
  try {
    const result = await togglePostLike(req.auth!.sub, String(req.params.postId));
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

feedRouter.post('/:postId/save', async (req, res, next) => {
  try {
    const result = await togglePostSave(req.auth!.sub, String(req.params.postId));
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

feedRouter.get('/:postId/comments', async (req, res, next) => {
  try {
    const comments = await getPostComments(String(req.params.postId));
    return sendSuccess(res, { comments });
  } catch (err) {
    next(err);
  }
});

feedRouter.post(
  '/:postId/comments',
  validateBody(createCommentSchema),
  async (req, res, next) => {
    try {
      const result = await addPostComment(
        req.auth!.sub,
        String(req.params.postId),
        req.body.text,
      );
      return sendSuccess(res, result, 201);
    } catch (err) {
      next(err);
    }
  },
);
