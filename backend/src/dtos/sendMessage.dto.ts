// Inbound DTO: what ChatController constructs from validated request body
// and passes to ChatService.sendMessage().
export interface SendMessageDto {
  message: string;    // already trimmed by sanitize middleware + Zod .trim()
  sessionId?: string; // undefined → create new conversation
}

// Outbound DTO: what ChatService.sendMessage() returns to ChatController.
// The controller maps this into the standard API success envelope.
export interface SendMessageResponseDto {
  reply: string;
  sessionId: string;
}
