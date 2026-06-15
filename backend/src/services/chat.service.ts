import { NotFoundError } from '@/errors';
import { buildSystemPrompt } from '@/llm/prompts/system.prompt';
import type { LLMMessage } from '@/llm/interfaces/ILLMProvider';
import type { IConversationRepository } from '@/repositories/interfaces/IConversationRepository';
import type { IMessageRepository } from '@/repositories/interfaces/IMessageRepository';
import type { IKnowledgeBaseService } from '@/services/interfaces/IKnowledgeBaseService';
import type { LLMService } from '@/services/llm.service';
import type { SendMessageDto, SendMessageResponseDto } from '@/dtos/sendMessage.dto';
import type { ConversationHistoryDto } from '@/dtos/conversationHistory.dto';
import type { SenderRole } from '@/dtos/message.dto';

// Orchestration-only service. Owns the chat flow but no business rules.
// All heavy lifting is delegated: persistence → repositories,
// AI call → LLMService, FAQ content → IKnowledgeBaseService.
export class ChatService {
  constructor(
    private readonly conversationRepo: IConversationRepository,
    private readonly messageRepo: IMessageRepository,
    private readonly llmService: LLMService,
    private readonly knowledgeBase: IKnowledgeBaseService,
    private readonly contextMessages: number,
  ) {}

  async sendMessage(dto: SendMessageDto, correlationId: string): Promise<SendMessageResponseDto> {
    // 1. Resolve conversation — create on first turn, look up on subsequent turns.
    let conversationId: string;
    if (dto.sessionId !== undefined) {
      const conv = await this.conversationRepo.findById(dto.sessionId);
      if (!conv) {
        throw new NotFoundError('Conversation not found', 'CONVERSATION_NOT_FOUND');
      }
      conversationId = conv.id;
    } else {
      const conv = await this.conversationRepo.create();
      conversationId = conv.id;
    }

    // 2. Load context history — must happen before any new messages are added
    //    so the current user turn is not in the database yet. The current message
    //    is appended manually as the final element of the LLM array (step 4),
    //    ensuring it appears exactly once in the OpenAI payload.
    const pastMessages = await this.messageRepo.findByConversationId(
      conversationId,
      this.contextMessages,
    );

    // 3. Build the LLM message array: past turns + current user message.
    //    SenderType ('user'|'ai') maps to LLMRole by substituting 'ai' → 'assistant'.
    const history: LLMMessage[] = [
      ...pastMessages.map(m => ({
        role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.text,
      })),
      { role: 'user' as const, content: dto.message },
    ];

    // 4. Call LLM — no DB writes yet.
    //    If this throws, the conversation state is unchanged and the user can retry.
    const systemPrompt = buildSystemPrompt(this.knowledgeBase.getContext());
    const reply = await this.llmService.chat(history, systemPrompt, correlationId);

    // 5. Persist both messages atomically.
    //    createPair() wraps both inserts + updatedAt bump in one transaction.
    //    If the transaction fails, neither message is stored.
    await this.messageRepo.createPair(
      { conversationId, sender: 'user', text: dto.message },
      { conversationId, sender: 'ai', text: reply },
    );

    return { reply, sessionId: conversationId };
  }

  async getHistory(sessionId: string): Promise<ConversationHistoryDto> {
    const conv = await this.conversationRepo.findById(sessionId);
    if (!conv) {
      throw new NotFoundError('Conversation not found', 'CONVERSATION_NOT_FOUND');
    }

    const messages = await this.messageRepo.findAllByConversationId(sessionId);

    return {
      sessionId,
      messages: messages.map(m => ({
        id: m.id,
        sender: m.sender as SenderRole,
        text: m.text,
        timestamp: m.timestamp,
      })),
    };
  }
}
