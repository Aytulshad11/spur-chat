import { Router, type RequestHandler } from 'express';
import { validate } from '@/middleware/validate.middleware';
import { SendMessageSchema, SessionIdParamSchema } from '@/validators/chat.validator';
import { type ChatController } from '@/controllers/chat.controller';

// POST /api/v1/chat              — send a message; creates session on first call
// GET  /api/v1/chat/:sessionId/history — full conversation replay
export const createChatRouter = (
  controller: ChatController,
  chatRateLimiter: RequestHandler,
): Router => {
  const router = Router();

  router.post('/', chatRateLimiter, validate(SendMessageSchema), controller.sendMessage);
  router.get('/:sessionId/history', validate(SessionIdParamSchema, 'params'), controller.getHistory);

  return router;
};
