// ─────────────────────────────────────────────────────────────────────────────
// Message domain types.
//
// SenderRole is defined here as a plain string literal union — not imported
// from @prisma/client — so the DTO layer has no runtime dependency on Prisma.
// Prisma's generated SenderType is structurally identical ('user' | 'ai'),
// making them mutually assignable without casts.
// ─────────────────────────────────────────────────────────────────────────────

export type SenderRole = 'user' | 'ai';

// The representation of a message returned by services to controllers.
// Controllers map this to the API response envelope — never the Prisma model.
export interface MessageDto {
  id: string;
  sender: SenderRole;
  text: string;
  timestamp: Date;
}

// Input type crossing the service → repository boundary.
// Repositories accept this shape and return Prisma models; the service
// is responsible for constructing this from inbound DTOs.
export interface CreateMessageData {
  conversationId: string;
  sender: SenderRole;
  text: string;
}
