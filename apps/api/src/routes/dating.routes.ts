import { Router } from 'express';
import { swipeInputSchema } from '@vybe/shared';
import { requireAdult, requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { getDatingCandidates, getUserMatches, recordSwipe } from '../services/dating.service';
import { sendSuccess } from '../utils/response';

export const datingRouter = Router();

datingRouter.use(requireAuth, requireAdult);

datingRouter.get('/discover', async (req, res, next) => {
  try {
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 20));
    const candidates = await getDatingCandidates(req.auth!.sub, limit);
    return sendSuccess(res, { candidates });
  } catch (err) {
    next(err);
  }
});

datingRouter.post('/swipe', validateBody(swipeInputSchema), async (req, res, next) => {
  try {
    const result = await recordSwipe(
      req.auth!.sub,
      req.body.targetUserId,
      req.body.action,
    );
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

datingRouter.get('/matches', async (req, res, next) => {
  try {
    const matches = await getUserMatches(req.auth!.sub);
    return sendSuccess(res, { matches });
  } catch (err) {
    next(err);
  }
});
