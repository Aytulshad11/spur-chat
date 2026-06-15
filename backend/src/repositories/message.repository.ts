import { type Message, type PrismaClient } from '@prisma/client';
import { type IMessageRepository } from './interfaces/IMessageRepository';
import { type CreateMessageData } from '@/dtos/message.dto';

// ─────────────────────────────────────────────────────────────────────────────
// Prisma implementation of IMessageRepository.
// ─────────────────────────────────────────────────────────────────────────────

export class MessageRepository implements IMessageRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(data: CreateMessageData): Promise<Message> {
    // An interactive transaction atomically:
    //   1. Creates the message record.
    //   2. Bumps conversation.updatedAt so it always reflects the last write.
    //
    // Without the update, conversation.updatedAt would only change when the
    // conversation row itself was modified — never when messages were added.
    // This invariant is owned here so no service or caller needs to remember it.
    return this.prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: {
          conversationId: data.conversationId,
          sender: data.sender, // SenderRole is structurally identical to Prisma's SenderType
          text: data.text,
        },
      });

      await tx.conversation.update({
        where: { id: data.conversationId },
        // Explicit value rather than relying on @updatedAt implicit behaviour,
        // keeping the intent visible to readers of this code.
        data: { updatedAt: new Date() },
      });

      return message;
    });
  }

  async findByConversationId(conversationId: string, limit: number): Promise<Message[]> {
    // Fetch the LAST `limit` messages (DESC) then reverse to chronological
    // order. This is more efficient than ASC + large offset for recent-N
    // queries because the database can stop scanning after `limit` rows.
    // The compound index [conversationId, timestamp] supports both scan directions.
    const messages = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });

    return messages.reverse();
  }

  async findAllByConversationId(conversationId: string): Promise<Message[]> {
    return this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { timestamp: 'asc' },
    });
  }

  async createPair(userMessage: CreateMessageData, aiReply: CreateMessageData): Promise<void> {
    // Single transaction: create both messages and bump updatedAt once.
    // If either insert fails the whole transaction rolls back — no orphaned
    // user messages and no AI replies without a corresponding user turn.
    await this.prisma.$transaction(async (tx) => {
      await tx.message.create({
        data: {
          conversationId: userMessage.conversationId,
          sender: userMessage.sender,
          text: userMessage.text,
        },
      });
      await tx.message.create({
        data: {
          conversationId: aiReply.conversationId,
          sender: aiReply.sender,
          text: aiReply.text,
        },
      });
      await tx.conversation.update({
        where: { id: userMessage.conversationId },
        data: { updatedAt: new Date() },
      });
    });
  }
}
