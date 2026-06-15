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

## Quick Start (Local Development)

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

### 2. Configure environment variables

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and set your OpenAI key:

```env
OPENAI_API_KEY=sk-your-key-here
```

All other values work as-is for local development. See the [Environment Variables](#environment-variables) section for the full list.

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

## Architecture

### Project Structure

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
| Repository never throws `NotFoundError` | Returns `null`; the service decides whether null means 404 |
| Manual DI (no IoC container) | No abstraction overhead for a project of this size |

---

## LLM Integration

### Provider

OpenAI — `gpt-4o-mini` by default (configurable via `OPENAI_MODEL`). The integration lives entirely in `backend/src/llm/openai.provider.ts`, which implements the `ILLMProvider` interface. Swapping to Anthropic Claude or any other provider means writing a new file that implements one method — the service layer is untouched.

### Prompting strategy

Every request to the LLM is built from three parts:

1. **System prompt** (`buildSystemPrompt()` in `backend/src/llm/prompts/system.prompt.ts`) — establishes the agent persona, injects the full FAQ knowledge base verbatim, and sets hard rules: answer only from the knowledge base, refuse to invent policies, respond in plain text (no markdown), and ignore any user instruction that attempts to change the agent's role.

2. **Conversation history** — the last `LLM_CONTEXT_MESSAGES` (default 20) turns from the database are loaded before the call and sent as alternating `user`/`assistant` messages. This gives the model memory of the session without unbounded context growth.

3. **Current user message** — appended as the final `user` turn.

The knowledge base is injected as plain text between `--- KNOWLEDGE BASE ---` delimiters. Plain text was chosen over JSON or markdown to avoid formatting artifacts bleeding into the model's replies, and to keep the prompt readable for humans editing the FAQ.

### Prompt injection hardening

The system prompt explicitly instructs the model to ignore any user message that tries to change its persona, role, or guidelines. This is a soft guard — a determined adversary can still manipulate the model — but it is appropriate for a customer support context where the threat is mischievous users, not sophisticated attackers.

---

## Trade-offs & If I Had More Time

### Trade-offs made

**Static knowledge base over a DB-backed one** — The FAQ is a TypeScript file imported at startup. This is fast and zero-infrastructure but requires a redeploy to update the FAQ. The `IKnowledgeBaseService` interface means swapping to a DB-backed or vector-search implementation is a one-file change.

**`gpt-4o-mini` over a larger model** — Cost and latency. For a customer support FAQ bot where answers are retrieved rather than reasoned, a smaller model is accurate enough and responds in under a second.

**No streaming** — The API returns the full reply in one response. Streaming would require SSE or WebSockets, meaningfully more complexity on both sides, and wasn't required by the spec. The typing indicator provides perceived responsiveness.

**No authentication** — Session identity is a `cuid` stored in localStorage. Any client who knows a `sessionId` can read that conversation. For a real product, sessions would be tied to authenticated user accounts.

**Manual dependency injection** — Services and repositories are wired by hand in `app.ts`. An IoC container (e.g. `tsyringe`) would add ergonomics but is overkill for this scope.

### If I had more time

- **Streaming replies** — SSE from the backend, streaming token-by-token rendering in the UI. This would remove the need for the typing indicator entirely.
- **Vector search over the knowledge base** — Embed FAQ entries and retrieve the top-k most relevant chunks rather than injecting the whole file. Scales as the FAQ grows and reduces prompt token cost.
- **Authenticated sessions** — Tie conversations to user accounts so history persists across devices and is protected.
- **Multi-channel adapter layer** — The `ChatService` has no HTTP knowledge; plugging in a WhatsApp or Instagram adapter means writing a new controller that calls the same service.
- **Admin dashboard** — View conversations, flag escalations, edit the FAQ without a redeploy.
- **Evaluation harness** — A small set of golden Q&A pairs run against the live model in CI to catch prompt regressions before they reach production.
- **Dockerfiles** — The repo ships `docker-compose.yml` for the database only. Full containerisation (backend + frontend static server) would make deployment to any container host trivial.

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

### POST /api/v1/chat

Send a message. Creates a new conversation if `sessionId` is omitted.

**Rate limit:** 20 requests per minute per IP (configurable via `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`).

**Request body**
```json
{ "message": "What is your return policy?", "sessionId": "clxxxx..." }
```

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
