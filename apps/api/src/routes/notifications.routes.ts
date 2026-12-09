import { Router } from 'express';
import {
  NotificationType,
  notificationPreferencesSchema,
  registerPushTokenSchema,
} from '@vybe/shared';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  getNotificationPreferences,
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  registerPushToken,
  updateNotificationPreferences,
} from '../services/notification.service';
import { sendSuccess } from '../utils/response';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

const VALID_TYPES = new Set<NotificationType>([
  'like',
  'comment',
  'follow',
  'mention',
  'story_reaction',
  'dating_like',
  'match',
  'message',
  'call',
  'system',
]);

notificationsRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));
    const typeParam = typeof req.query.types === 'string' ? req.query.types : '';
    const types = typeParam
      .split(',')
      .map((s) => s.trim() as NotificationType)
      .filter((t) => VALID_TYPES.has(t));

    const result = await listNotifications(
      req.auth!.sub,
      page,
      limit,
      types.length > 0 ? types : undefined,
    );
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get('/unread-count', async (req, res, next) => {
  try {
    const unreadCount = await getUnreadNotificationCount(req.auth!.sub);
    return sendSuccess(res, { unreadCount });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post('/read-all', async (req, res, next) => {
  try {
    const result = await markAllNotificationsRead(req.auth!.sub);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post('/:id/read', async (req, res, next) => {
  try {
    const result = await markNotificationRead(req.auth!.sub, String(req.params.id));
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get('/preferences', async (req, res, next) => {
  try {
    const preferences = await getNotificationPreferences(req.auth!.sub);
    return sendSuccess(res, { preferences });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.put(
  '/preferences',
  validateBody(notificationPreferencesSchema),
  async (req, res, next) => {
    try {
      const preferences = await updateNotificationPreferences(req.auth!.sub, req.body);
      return sendSuccess(res, { preferences });
    } catch (err) {
      next(err);
    }
  },
);

notificationsRouter.post(
  '/push-token',
  validateBody(registerPushTokenSchema),
  async (req, res, next) => {
    try {
      await registerPushToken(req.auth!.sub, req.body.token, req.body.platform);
      return sendSuccess(res, { registered: true });
    } catch (err) {
      next(err);
    }
  },
);
