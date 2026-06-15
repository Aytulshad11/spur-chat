import { type Message } from '@prisma/client';
import { type CreateMessageData } from '@/dtos/message.dto';

// ─────────────────────────────────────────────────────────────────────────────
// Repository contract for Message persistence.
//
// Behavioural rules:
//
//   create(data)
//     - Persists the message AND bumps the parent Conversation.updatedAt in a
//       single database transaction. This maintains the invariant:
//         conversation.updatedAt always reflects the time of the most recent
//         write to that conversation.
//     - The transaction is an implementation detail — callers do not need to
//       wrap create() in their own transaction.
//
//   findByConversationId(conversationId, limit)
//     - Returns the LAST `limit` messages in CHRONOLOGICAL (ASC) order.
//     - Use case: LLM context window — most recent N turns of the conversation.
//     - Returns an empty array for conversations with no messages.
//     - Never throws for empty results.
//
//   findAllByConversationId(conversationId)
//     - Returns ALL messages in CHRONOLOGICAL (ASC) order.
//     - Use case: history display — full conversation replay.
//     - Returns an empty array for conversations with no messages.
// ─────────────────────────────────────────────────────────────────────────────

export interface IMessageRepository {
  /**
   * Persists a new message and updates the parent Conversation.updatedAt
   * in a single atomic transaction.
   * @returns The created Message persistence model.
   */
  create(data: CreateMessageData): Promise<Message>;

  /**
   * Returns the most recent `limit` messages for a conversation,
   * ordered chronologically (ASC). Used for LLM context window construction.
   */
  findByConversationId(conversationId: string, limit: number): Promise<Message[]>;

  /**
   * Returns all messages for a conversation ordered chronologically (ASC).
   * Used for conversation history display.
   */
  findAllByConversationId(conversationId: string): Promise<Message[]>;

  /**
   * Persists a user message and an AI reply in a single atomic transaction,
   * then bumps Conversation.updatedAt once for the pair.
   *
   * Use this instead of two separate create() calls when both messages must
   * succeed together. If LLM fails before this is called, nothing is written
   * and the conversation state is unchanged.
   *
   * Precondition: both messages must belong to the same conversationId.
   */
  createPair(userMessage: CreateMessageData, aiReply: CreateMessageData): Promise<void>;
}
