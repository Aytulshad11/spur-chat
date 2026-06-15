import express, { type Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { correlationIdMiddleware } from '@/middleware/correlationId.middleware';
import { requestLoggerMiddleware } from '@/middleware/requestLogger.middleware';
import { sanitizeMiddleware } from '@/middleware/sanitize.middleware';
import { errorHandler } from '@/middleware/errorHandler.middleware';
import { createRouter } from '@/routes';
import { apiResponse } from '@/utils/apiResponse';
import { config } from '@/config';
// ── DI imports ────────────────────────────────────────────────────────────────
import { prisma } from '@/db/prisma.client';
import { ConversationRepository } from '@/repositories/conversation.repository';
import { MessageRepository } from '@/repositories/message.repository';
import { KnowledgeBaseService } from '@/services/knowledge.service';
import { OpenAIProvider } from '@/llm/openai.provider';
import { LLMService } from '@/services/llm.service';
import { ChatService } from '@/services/chat.service';
import { ChatController } from '@/controllers/chat.controller';

// ─────────────────────────────────────────────────────────────────────────────
// Express application factory.
//
// Middleware is registered in a deliberate order — each layer has a reason
// for its position:
//
//   1. correlationId   must be first so every subsequent log has an ID
//   2. requestLogger   must follow correlationId to read req.correlationId
//   3. helmet          security headers — early, before any response is sent
//   4. cors            production gate — before body parsing to reject early
//   5. express.json    parse body after CORS so rejected requests skip parsing
//   6. sanitize        trim strings before Zod sees them
//   7. routes          actual request handling (validate runs per-route)
//   8. errorHandler    must be LAST; Express detects it by 4-parameter arity
// ─────────────────────────────────────────────────────────────────────────────

export const createApp = (): Application => {
  const app = express();

  // ── DI Composition Root ────────────────────────────────────────────────────
  // All concrete dependencies are wired here and nowhere else.
  // Each class receives exactly what it needs via constructor injection.
  const conversationRepo = new ConversationRepository(prisma);
  const messageRepo = new MessageRepository(prisma);
  const knowledgeBase = new KnowledgeBaseService();
  const openaiProvider = new OpenAIProvider(config.llm);
  const llmService = new LLMService(openaiProvider, config.llm.model);
  const chatService = new ChatService(
    conversationRepo,
    messageRepo,
    llmService,
    knowledgeBase,
    config.llm.contextMessages,
  );
  const chatController = new ChatController(chatService);

  // Rate limiter scoped to POST /api/v1/chat only.
  // Uses the project's apiResponse envelope so the client receives the same
  // { success: false, error: { code, message } } shape as every other error.
  const chatRateLimiter = rateLimit({
    windowMs: config.rate.windowMs,
    max: config.rate.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      apiResponse.error(
        res,
        'RATE_LIMIT_EXCEEDED',
        'Too many requests. Please wait a moment and try again.',
        429,
      );
    },
  });

  // ── Observability ──────────────────────────────────────────────────────────
  app.use(correlationIdMiddleware);
  app.use(requestLoggerMiddleware);

  // ── Security headers ───────────────────────────────────────────────────────
  app.use(helmet());

  // CORS: Vite proxy handles cross-origin in development so no CORS headers are
  // needed or set. In production the frontend origin is explicitly allowed.
const allowedOrigins = [
  'http://localhost:5173',
  'http://spur-chat-aytul.s3-website.eu-north-1.amazonaws.com',
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Not allowed by CORS'));
    },
  }),
);

  // ── Body parsing ───────────────────────────────────────────────────────────
  // 50kb hard cap — rejects payloads before they reach route handlers.
  app.use(express.json({ limit: '50kb' }));

  // ── Input sanitization ─────────────────────────────────────────────────────
  // Trims all string fields. Runs before route-level validate() middleware so
  // Zod's min(1) correctly rejects "   " after trimming.
  app.use(sanitizeMiddleware);

  // ── Routes ─────────────────────────────────────────────────────────────────
  // validate() middleware is applied per-route, not globally, so each endpoint
  // uses its own schema without interfering with others.
  app.use('/api/v1', createRouter(chatController, chatRateLimiter));

  // ── Global error handler ───────────────────────────────────────────────────
  // Must be registered last. Express identifies it by the 4-parameter signature.
  app.use(errorHandler);

  return app;
};
