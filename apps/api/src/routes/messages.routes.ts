import { Router } from 'express';
import {
  createConversationSchema,
  editMessageSchema,
  reactMessageSchema,
  sendMessageSchema,
} from '@vybe/shared';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  acceptMessageRequest,
  blockConversation,
  deleteChatMessage,
  editChatMessage,
  getConversationMessages,
  listConversations,
  sendChatMessage,
  startOrGetConversation,
  toggleMessageReaction,
} from '../services/messaging.service';
import { sendSuccess } from '../utils/response';

export const messagesRouter = Router();

messagesRouter.use(requireAuth);

messagesRouter.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await listConversations(req.auth!.sub);
    return sendSuccess(res, { conversations });
  } catch (err) {
    next(err);
  }
});

messagesRouter.post(
  '/conversations',
  validateBody(createConversationSchema),
  async (req, res, next) => {
    try {
      const conversation = await startOrGetConversation(req.auth!.sub, req.body.targetUserId);
      return sendSuccess(res, { conversation }, 201);
    } catch (err) {
      next(err);
    }
  },
);

messagesRouter.get('/conversations/:conversationId', async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const result = await getConversationMessages(
      req.auth!.sub,
      String(req.params.conversationId),
      limit,
    );
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

messagesRouter.post(
  '/conversations/:conversationId/messages',
  validateBody(sendMessageSchema),
  async (req, res, next) => {
    try {
      const message = await sendChatMessage(
        req.auth!.sub,
        String(req.params.conversationId),
        req.body,
      );
      return sendSuccess(res, { message }, 201);
    } catch (err) {
      next(err);
    }
  },
);

messagesRouter.post('/conversations/:conversationId/accept', async (req, res, next) => {
  try {
    const conversation = await acceptMessageRequest(
      req.auth!.sub,
      String(req.params.conversationId),
    );
    return sendSuccess(res, { conversation });
  } catch (err) {
    next(err);
  }
});

messagesRouter.post('/conversations/:conversationId/block', async (req, res, next) => {
  try {
    await blockConversation(req.auth!.sub, String(req.params.conversationId));
    return sendSuccess(res, { blocked: true });
  } catch (err) {
    next(err);
  }
});

messagesRouter.patch(
  '/:messageId',
  validateBody(editMessageSchema),
  async (req, res, next) => {
    try {
      const message = await editChatMessage(
        req.auth!.sub,
        String(req.params.messageId),
        req.body.text,
      );
      return sendSuccess(res, { message });
    } catch (err) {
      next(err);
    }
  },
);

messagesRouter.delete('/:messageId', async (req, res, next) => {
  try {
    const message = await deleteChatMessage(req.auth!.sub, String(req.params.messageId));
    return sendSuccess(res, { message });
  } catch (err) {
    next(err);
  }
});

messagesRouter.post(
  '/:messageId/react',
  validateBody(reactMessageSchema),
  async (req, res, next) => {
    try {
      const message = await toggleMessageReaction(
        req.auth!.sub,
        String(req.params.messageId),
        req.body.emoji,
      );
      return sendSuccess(res, { message });
    } catch (err) {
      next(err);
    }
  },
);
