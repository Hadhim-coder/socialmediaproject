import { Router } from 'express';
import {
  onboardingDobSchema,
  onboardingIdentitySchema,
  onboardingInterestsSchema,
  onboardingMediaSchema,
  onboardingPrivacySchema,
} from '@vybe/shared';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  isUsernameAvailable,
  saveOnboardingDob,
  saveOnboardingIdentity,
  saveOnboardingInterests,
  saveOnboardingMedia,
  saveOnboardingPrivacyAndComplete,
} from '../services/onboarding.service';
import { Errors } from '../utils/errors';
import { sendSuccess } from '../utils/response';

export const onboardingRouter = Router();

onboardingRouter.use(requireAuth);

onboardingRouter.get('/username-available', async (req, res, next) => {
  try {
    const username = String(req.query.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._]{3,24}$/.test(username)) {
      throw Errors.badRequest('Username must be 3–24 characters using a-z, 0-9, . or _');
    }
    const available = await isUsernameAvailable(username, req.auth!.sub);
    return sendSuccess(res, { username, available });
  } catch (err) {
    next(err);
  }
});

onboardingRouter.put('/dob', validateBody(onboardingDobSchema), async (req, res, next) => {
  try {
    const result = await saveOnboardingDob(req.auth!.sub, req.body);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

onboardingRouter.put(
  '/identity',
  validateBody(onboardingIdentitySchema),
  async (req, res, next) => {
    try {
      const profile = await saveOnboardingIdentity(req.auth!.sub, req.body);
      return sendSuccess(res, { profile });
    } catch (err) {
      next(err);
    }
  },
);

onboardingRouter.put('/media', validateBody(onboardingMediaSchema), async (req, res, next) => {
  try {
    const profile = await saveOnboardingMedia(req.auth!.sub, req.body);
    return sendSuccess(res, { profile });
  } catch (err) {
    next(err);
  }
});

onboardingRouter.put(
  '/interests',
  validateBody(onboardingInterestsSchema),
  async (req, res, next) => {
    try {
      const profile = await saveOnboardingInterests(req.auth!.sub, req.body);
      return sendSuccess(res, { profile });
    } catch (err) {
      next(err);
    }
  },
);

onboardingRouter.put(
  '/privacy',
  validateBody(onboardingPrivacySchema),
  async (req, res, next) => {
    try {
      const profile = await saveOnboardingPrivacyAndComplete(req.auth!.sub, req.body);
      return sendSuccess(res, { profile });
    } catch (err) {
      next(err);
    }
  },
);
