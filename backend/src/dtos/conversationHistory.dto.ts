import { type MessageDto } from './message.dto';

// Outbound DTO: what ChatService.getHistory() returns to ChatController.
// The controller maps this into the standard API success envelope with
// meta.total populated from messages.length.
export interface ConversationHistoryDto {
  sessionId: string;
  messages: MessageDto[];
}
