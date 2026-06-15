// ─────────────────────────────────────────────────────────────────────────────
// Knowledge base service interface.
//
// ChatService receives this interface via constructor injection — it never
// depends on the concrete implementation. Today the backing store is a static
// TypeScript constant; tomorrow it can be a database table, CMS, or vector
// store without touching ChatService or LLMService.
// ─────────────────────────────────────────────────────────────────────────────

export interface IKnowledgeBaseService {
  /**
   * Returns the full knowledge base content as a plain text string,
   * ready to be injected into the LLM system prompt.
   */
  getContext(): string;
}
