import { Router, type RequestHandler } from 'express';
import { healthRouter } from './health.routes';
import { createChatRouter } from './chat.routes';
import { type ChatController } from '@/controllers/chat.controller';

// Root API router — mounted at /api/v1 in app.ts.
//
// Each domain gets its own sub-router:
//   /api/v1/health  → healthRouter  (Phase 2)
//   /api/v1/chat    → chatRouter    (Phase 5)
export const createRouter = (
  chatController: ChatController,
  chatRateLimiter: RequestHandler,
): Router => {
  const router = Router();

  router.use('/health', healthRouter);
  router.use('/chat', createChatRouter(chatController, chatRateLimiter));

  return router;
};
