import { type IKnowledgeBaseService } from './interfaces/IKnowledgeBaseService';
import { FAQ_KNOWLEDGE } from '@/knowledge/faq';

// ─────────────────────────────────────────────────────────────────────────────
// Knowledge base service — static FAQ implementation.
//
// This is intentionally thin. The value is in the IKnowledgeBaseService
// interface, which allows ChatService to be injected with any implementation:
//
//   Today:    KnowledgeBaseService        → returns FAQ_KNOWLEDGE constant
//   Tomorrow: DbKnowledgeBaseService      → queries knowledge_entries table
//   Future:   VectorKnowledgeBaseService  → semantic search over embeddings
//
// None of those future implementations require changes to ChatService or
// LLMService — only the DI binding in app.ts changes.
// ─────────────────────────────────────────────────────────────────────────────

export class KnowledgeBaseService implements IKnowledgeBaseService {
  getContext(): string {
    return FAQ_KNOWLEDGE;
  }
}
