import { type Conversation } from '@prisma/client';

// ─────────────────────────────────────────────────────────────────────────────
// Repository contract for Conversation persistence.
//
// Behavioural rules:
//
//   create()
//     - Always succeeds for domain reasons (no uniqueness constraints on
//       the generated cuid). Failures are infrastructure failures (DB down,
//       connection exhausted) and surface as unhandled exceptions that the
//       global error handler converts to INTERNAL_ERROR.
//
//   findById(id)
//     - Returns null when no conversation with the given ID exists.
//     - NEVER throws NotFoundError — that is the caller's (service's) decision.
//       This separation allows the repository to be reused in contexts where
//       a missing record is acceptable (e.g. existence checks, migrations).
// ─────────────────────────────────────────────────────────────────────────────

export interface IConversationRepository {
  /**
   * Creates a new empty conversation.
   * @returns The created Conversation persistence model.
   */
  create(): Promise<Conversation>;

  /**
   * Finds a conversation by its cuid.
   * @returns The Conversation, or null if it does not exist.
   */
  findById(id: string): Promise<Conversation | null>;
}
