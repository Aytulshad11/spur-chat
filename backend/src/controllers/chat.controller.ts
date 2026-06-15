import { type NextFunction, type Request, type Response } from 'express';
import { apiResponse } from '@/utils/apiResponse';
import { type ChatService } from '@/services/chat.service';
import { type SendMessageInput } from '@/validators/chat.validator';

// Arrow-function properties bind `this` at construction time.
// Passing controller.sendMessage directly to the router is safe — no .bind() needed.
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  sendMessage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // req.body is validated by validate(SendMessageSchema) before this handler runs.
      const body = req.body as SendMessageInput;
      const result = await this.chatService.sendMessage(
        { message: body.message, sessionId: body.sessionId },
        req.correlationId,
      );
      apiResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  };

  getHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // req.params.sessionId validated by validate(SessionIdParamSchema, 'params').
      const params = req.params as { sessionId: string };
      const result = await this.chatService.getHistory(params.sessionId);
      apiResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  };
}
