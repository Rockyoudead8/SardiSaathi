import type { ApiErrorCode } from '@sardisaathi/shared-contracts';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ApiErrorCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const Errors = {
  validation: (message: string, details?: Record<string, unknown>) =>
    new AppError(400, 'VALIDATION_ERROR', message, details),
  unauthorized: (message = 'Authentication required') =>
    new AppError(401, 'UNAUTHORIZED', message),
  forbidden: (message = 'Insufficient permissions for this action') =>
    new AppError(403, 'FORBIDDEN', message),
  notFound: (message = 'Requested resource was not found') =>
    new AppError(404, 'NOT_FOUND', message),
  conflict: (message: string, details?: Record<string, unknown>) =>
    new AppError(409, 'CONFLICT', message, details),
  rateLimited: (message = 'Too many requests; please try again shortly') =>
    new AppError(429, 'RATE_LIMITED', message),
  restrictedItem: (message: string, details?: Record<string, unknown>) =>
    new AppError(422, 'RESTRICTED_ITEM', message, details),
  invalidStateTransition: (message: string, details?: Record<string, unknown>) =>
    new AppError(409, 'INVALID_STATE_TRANSITION', message, details),
};
