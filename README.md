# Spur Chat

AI-powered customer support live chat. Customers ask questions about orders, shipping, returns, and support hours. An LLM answers from a structured FAQ knowledge base. Conversations are persisted per session; returning to the page resumes the same conversation.

---

## Features

- **Persistent sessions** — conversation history stored in PostgreSQL; localStorage token reconnects on reload
- **Optimistic UI** — user message appears instantly; AI typing indicator shows while awaiting the response
- **FAQ-grounded answers** — LLM answers only from the knowledge base; refuses to invent policies
- **Full error surface** — LLM rate limit, timeout, and auth failures mapped to typed errors and user-friendly messages
- **Rate limiting** — configurable per-IP limit on the chat endpoint
- **Structured logging** — pino JSON logs with correlation IDs on every line
- **Strict TypeScript** — `strict`, `noUncheckedIndexedAccess`, no `any` on both frontend and backend

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript 5, Vite 5, TailwindCSS 3 |
| Backend | Node.js, Express 4, TypeScript 5 |
| Database | PostgreSQL 16 (Docker), Prisma 5 ORM |
| LLM | OpenAI SDK (`gpt-4o-mini` default) |
| Validation | Zod |
| Logging | Pino + pino-pretty |
| Security | helmet, cors, express-rate-limit |

---

## Quick Start (Development)

### Prerequisites

- Node.js 20+
- Docker Desktop (for PostgreSQL)
- An OpenAI API key

### 1. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure the backend environment

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and set your OpenAI key:

```env
OPENAI_API_KEY=sk-your-key-here
```

All other values work as-is for local development.

### 3. Start PostgreSQL

```bash
# From the project root
docker compose up -d
```

The container is healthy when `docker compose ps` shows `(healthy)`.

### 4. Run the database migration

```bash
cd backend
npm run db:migrate
```

When prompted for a migration name, enter anything (e.g. `init`).

### 5. Start the backend

```bash
cd backend
npm run dev
```

Expected output:
```
{"level":"info","msg":"Database connected"}
{"level":"info","port":3000,"env":"development","msg":"Server started"}
```

### 6. Start the frontend

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The Vite dev server proxies all `/api/*` requests to `http://localhost:3000` — no CORS configuration required.

---

## Project Structure

```
spur-chat/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # DB schema: Conversation, Message
│   └── src/
│       ├── config/                # Zod env validation; typed AppConfig
│       ├── controllers/           # Thin HTTP layer — constructs DTOs, calls services
│       ├── db/                    # Prisma singleton with hot-reload guard
│       ├── dtos/                  # Data transfer objects (no Prisma models cross this boundary)
│       ├── errors/                # Typed error hierarchy: AppError → LLMError subclasses
│       ├── knowledge/             # Static FAQ knowledge base
│       ├── llm/
│       │   ├── interfaces/        # ILLMProvider — swap providers without changing services
│       │   ├── prompts/           # buildSystemPrompt() — single source of truth
│       │   └── openai.provider.ts # OpenAI SDK; maps SDK errors → domain errors
│       ├── middleware/            # correlationId, requestLogger, sanitize, validate, errorHandler
│       ├── repositories/          # Prisma queries; return models (never throw NotFoundError)
│       ├── routes/                # Express routers; validate() applied per-route
│       ├── services/              # Business logic; orchestrates repos + LLM; returns DTOs
│       ├── types/                 # express.d.ts: req.correlationId augmentation
│       ├── utils/                 # apiResponse envelope; pino logger
│       ├── app.ts                 # Express factory + DI composition root
│       └── server.ts              # dotenv first; DB connect; graceful shutdown
├── frontend/
│   └── src/
│       ├── types/chat.ts          # Shared types + ChatStatus discriminated union
│       ├── lib/api.ts             # Typed fetch wrapper; ApiError with code field
│       ├── hooks/
│       │   ├── useSession.ts      # localStorage sessionId CRUD
│       │   └── useChat.ts         # State machine: loading-history | ready | sending | error
│       └── components/
│           ├── ChatPage.tsx       # Layout: header + MessageList + ErrorMessage + ChatInput
│           ├── MessageList.tsx    # Scrollable list; auto-scroll on new messages
│           ├── MessageBubble.tsx  # User (right/blue) and AI (left/white) bubbles
│           ├── ChatInput.tsx      # Textarea; Enter sends; char counter; auto-resize
│           ├── TypingIndicator.tsx# Three-dot bounce animation while AI responds
│           └── ErrorMessage.tsx   # Dismissible error banner
└── docker-compose.yml             # PostgreSQL 16
```

---

## API Reference

All responses use the envelope:

```json
{ "success": true,  "data": { ... }, "meta": {} }
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

### GET /api/v1/health

Returns server and database health.

**Response 200**
```json
{ "success": true, "data": { "status": "ok", "uptime": 42.3, "timestamp": "...", "db": "ok" } }
```

---

### POST /api/v1/chat

Send a message. Creates a new conversation if `sessionId` is omitted.

**Rate limit:** 20 requests per minute per IP (configurable via `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`).

**Request body**
```json
{ "message": "What is your return policy?", "sessionId": "clxxxx..." }
```

| Field | Type | Rules |
|---|---|---|
| `message` | string | required; 1–2000 chars |
| `sessionId` | string | optional; must be a valid cuid if present |

**Response 200**
```json
{ "success": true, "data": { "reply": "Items may be returned within 30 days...", "sessionId": "clxxxx..." } }
```

**Error codes**

| Code | HTTP | Condition |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid message or sessionId format |
| `CONVERSATION_NOT_FOUND` | 404 | sessionId provided but no matching conversation |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests from this IP |
| `LLM_RATE_LIMIT` | 429 | OpenAI returned HTTP 429 |
| `LLM_TIMEOUT` | 504 | OpenAI call exceeded `OPENAI_TIMEOUT_MS` |
| `LLM_AUTH_ERROR` | 502 | Invalid OpenAI API key |
| `LLM_PROVIDER_ERROR` | 502 | Other OpenAI API error |
| `INTERNAL_ERROR` | 500 | Unhandled exception |

---

### GET /api/v1/chat/:sessionId/history

Returns all messages for a session in chronological order.

**Response 200**
```json
{
  "success": true,
  "data": {
    "sessionId": "clxxxx...",
    "messages": [
      { "id": "claaaa...", "sender": "user", "text": "...", "timestamp": "2026-06-09T10:00:00.000Z" },
      { "id": "clbbbb...", "sender": "ai",   "text": "...", "timestamp": "2026-06-09T10:00:01.000Z" }
    ]
  }
}
```

**Error codes**

| Code | HTTP | Condition |
|---|---|---|
| `VALIDATION_ERROR` | 400 | sessionId is not a valid cuid |
| `CONVERSATION_NOT_FOUND` | 404 | No conversation with that ID |

---

## Environment Variables

All variables are validated with Zod at startup. Missing required variables exit the process immediately with a descriptive error.

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | | `development` | `development` \| `production` \| `test` |
| `PORT` | | `3000` | HTTP port |
| `DATABASE_URL` | ✓ | — | PostgreSQL connection string |
| `OPENAI_API_KEY` | ✓ | — | OpenAI secret key |
| `OPENAI_MODEL` | | `gpt-4o-mini` | Model ID passed to the Completions API |
| `OPENAI_MAX_TOKENS` | | `512` | Max tokens in each completion |
| `OPENAI_TEMPERATURE` | | `0.7` | Sampling temperature (0–2) |
| `OPENAI_TIMEOUT_MS` | | `30000` | Milliseconds before aborting an OpenAI call |
| `LLM_CONTEXT_MESSAGES` | | `20` | Number of prior messages sent to the LLM |
| `RATE_LIMIT_WINDOW_MS` | | `60000` | Rate limit window in milliseconds (1 minute) |
| `RATE_LIMIT_MAX` | | `20` | Max chat requests per IP per window |
| `FRONTEND_ORIGIN` | | `http://localhost:5173` | Allowed CORS origin in production |

---

## Production Deployment

### Build

```bash
# Backend — compiles TypeScript and resolves path aliases
cd backend
npm run build          # outputs to backend/dist/

# Frontend — bundles to static files
cd ../frontend
npm run build          # outputs to frontend/dist/
```

### Run the backend

```bash
cd backend
NODE_ENV=production \
DATABASE_URL=postgresql://user:pass@host:5432/spurchat \
OPENAI_API_KEY=sk-... \
FRONTEND_ORIGIN=https://your-frontend-domain.com \
node dist/server.js
```

### Serve the frontend

The `frontend/dist/` directory contains static HTML/JS/CSS. Serve it from any static host:

- **nginx** — point `root` at `frontend/dist/`; proxy `/api` to the backend
- **Vercel / Netlify** — deploy `frontend/` directly; set `VITE_` env vars if needed
- **Express static** — serve from the backend process with `express.static('frontend/dist')`

**nginx example (single-host)**

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /app/frontend/dist;
    index index.html;

    # Frontend routes — return index.html for all non-file paths
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API reverse proxy
    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Database migrations in production

```bash
cd backend
DATABASE_URL=postgresql://... npx prisma migrate deploy
```

`migrate deploy` applies pending migrations without prompting — safe for CI/CD.

### Docker (optional)

The repository includes `docker-compose.yml` for PostgreSQL only. For a fully containerised deployment, add `Dockerfile`s for the backend and a static file server for the frontend (not included — see "If I had more time" below).

---

## Development Commands

### Backend

```bash
npm run dev          # tsx watch — restarts on file changes
npm run build        # tsc + tsc-alias → dist/
npm run typecheck    # tsc --noEmit (no output files)
npm run db:migrate   # prisma migrate dev
npm run db:generate  # regenerate Prisma client after schema changes
npm run db:studio    # Prisma Studio GUI at http://localhost:5555
npm run db:reset     # drop + re-migrate (destructive)
```

### Frontend

```bash
npm run dev          # Vite dev server at http://localhost:5173
npm run build        # tsc + vite build → dist/
npm run typecheck    # tsc --noEmit
```

---

## Architecture

### Backend request flow

```
HTTP Request
  ↓ correlationIdMiddleware   stamps req.correlationId; echoes X-Request-ID header
  ↓ requestLoggerMiddleware   logs arrival + completion with durationMs
  ↓ helmet()                  security headers
  ↓ cors()                    production origin gate
  ↓ express.json({ 50kb })    body parsing + size cap
  ↓ sanitizeMiddleware        trim all string fields
  ↓ chatRateLimiter           per-IP rate limit (POST /chat only)
  ↓ validate(Schema)          Zod; 400 on failure
  ↓ Controller                constructs DTO; calls service
  ↓ Service                   orchestrates; returns DTOs
  ↓ Repository                Prisma queries; returns models
  ↓ PostgreSQL
```

### Frontend state machine

```
loading-history  ──success──►  ready
                 ──404──►      ready (session cleared)

ready  ──send──►  sending (optimistic message added)
                  ──success──►  ready (AI reply added)
                  ──failure──►  error (failed message kept visible)

error  ──dismiss──►  ready
```

### Key design decisions

| Decision | Rationale |
|---|---|
| `ILLMProvider` interface | Swap OpenAI for any provider by implementing the interface; zero service changes |
| `IKnowledgeBaseService` interface | Swap static FAQ for a DB-backed store without touching any other layer |
| `createPair()` atomic persistence | User message + AI reply committed together; LLM failure leaves the DB unchanged |
| Load history before persisting | Prevents the current user turn appearing twice in the LLM context window |
| Discriminated `ChatStatus` union | Eliminates impossible UI states (e.g. `isLoading=true` and `error` set simultaneously) |
| `crypto.randomUUID()` for optimistic IDs | No `Date.now()` collision risk under rapid submissions |
| Repository never throws `NotFoundError` | Returns `null`; the service decides whether null means 404 |
| Manual DI (no IoC container) | No abstraction overhead for a project of this size |

---

## Security

| Control | Implementation |
|---|---|
| Security headers | `helmet()` — sets CSP, HSTS, X-Frame-Options, and 12 others |
| CORS | Production-only; `FRONTEND_ORIGIN` env var controls allowed origin |
| Body size cap | `express.json({ limit: '50kb' })` — rejects oversized payloads before routing |
| Input validation | Zod on all endpoints; `.strict()` rejects unknown fields |
| Rate limiting | `express-rate-limit` on `POST /api/v1/chat`; configurable window and max |
| Log injection prevention | `X-Request-ID` validated against `/^[a-zA-Z0-9-]{1,64}$/` before writing to logs |
| SQL injection | Prisma parameterised queries; no raw SQL in the application |
| Prompt injection hardening | System prompt instructs the model to ignore role-change attempts |
| XSS | React escapes all rendered content by default; no `dangerouslySetInnerHTML` |
| Stack traces | Never sent to clients; only appear in server logs |
| Secrets | `.env` is in `.gitignore`; only `.env.example` (no secrets) is committed |

---

## Submission Readiness Checklist

### Backend
- [x] `cd backend && npm run typecheck` → 0 errors
- [x] `docker compose up -d` starts PostgreSQL
- [x] `npm run dev` logs `Database connected` + `Server started`
- [x] `GET /api/v1/health` → 200 `{ status: 'ok', db: 'ok' }`
- [x] `POST /api/v1/chat` with no sessionId creates a conversation and returns `reply` + `sessionId`
- [x] `POST /api/v1/chat` with existing sessionId continues the conversation
- [x] `POST /api/v1/chat` with nonexistent sessionId → 404 `CONVERSATION_NOT_FOUND`
- [x] `POST /api/v1/chat` with empty message → 400 `VALIDATION_ERROR`
- [x] `POST /api/v1/chat` with invalid sessionId format → 400 `VALIDATION_ERROR`
- [x] `POST /api/v1/chat` with unknown field → 400 `VALIDATION_ERROR`
- [x] `GET /api/v1/chat/:id/history` → 200 with messages array
- [x] `GET /api/v1/chat/not-a-cuid/history` → 400 `VALIDATION_ERROR`
- [x] pino logs include `correlationId` on every line
- [x] `X-Request-ID` response header present on all responses
- [x] LLM token usage logged per request
- [x] Rate limiter returns `RATE_LIMIT_EXCEEDED` (429) after threshold

### Frontend
- [x] `cd frontend && npm run typecheck` → 0 errors
- [x] Chat window renders at `http://localhost:5173`
- [x] First message creates session; `spur-session-id` appears in localStorage
- [x] Page reload resumes the existing conversation
- [x] "New Chat" prompts for confirmation; clears session and resets UI
- [x] User messages right-aligned (blue); AI messages left-aligned (white)
- [x] Typing indicator visible while waiting for AI response
- [x] Auto-scroll to latest message
- [x] Input disabled while loading
- [x] Failed message stays visible on error; error banner with dismiss button
- [x] Empty message cannot be sent (button disabled)
- [x] Message over 2000 chars: counter turns red; send blocked
- [x] Enter sends; Shift+Enter inserts newline

### End-to-end
- [x] Multi-turn conversation works without errors
- [x] History matches messages displayed in UI
- [x] LLM rate limit surfaces as a user-friendly message (not a 500)
