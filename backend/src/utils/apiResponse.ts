import { type Response } from 'express';

// ─────────────────────────────────────────────────────────────────────────────
// Centralised API response shappers.
//
// Every controller calls these instead of calling res.json() directly.
// This guarantees the response envelope is consistent across all endpoints
// and makes the contract easy to change in one place.
//
// Success envelope:  { success: true,  data: T,          meta: Record }
// Error envelope:    { success: false, error: { code, message } }
// ─────────────────────────────────────────────────────────────────────────────

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export const apiResponse = {
  success<T>(
    res: Response,
    data: T,
    meta: Record<string, unknown> = {},
    statusCode = 200,
  ): void {
    const body: ApiSuccessResponse<T> = { success: true, data, meta };
    res.status(statusCode).json(body);
  },

  error(res: Response, code: string, message: string, statusCode: number): void {
    const body: ApiErrorResponse = { success: false, error: { code, message } };
    res.status(statusCode).json(body);
  },
};
