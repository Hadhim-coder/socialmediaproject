import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getReelsFeed, toggleReelLike, toggleReelSave } from '../services/content.service';
import { sendSuccess } from '../utils/response';

export const reelsRouter = Router();

reelsRouter.use(requireAuth);

reelsRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(25, Math.max(1, Number(req.query.limit) || 12));
    const result = await getReelsFeed(req.auth!.sub, page, limit);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

reelsRouter.post('/:reelId/like', async (req, res, next) => {
  try {
    const result = await toggleReelLike(req.auth!.sub, String(req.params.reelId));
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

reelsRouter.post('/:reelId/save', async (req, res, next) => {
  try {
    const result = await toggleReelSave(req.auth!.sub, String(req.params.reelId));
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});
