import { Request, Response, NextFunction } from 'express';
import { APIResponse, ErrorResponse } from '../types';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal server error';

  // Handle known application errors
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  }

  // Handle validation errors
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation error: ' + error.message;
  }

  // Handle database errors
  if (error.message.includes('SQLITE_')) {
    statusCode = 500;
    message = 'Database error occurred';
  }

  // Handle Google Maps API errors
  if (error.message.includes('GOOGLE_MAPS')) {
    statusCode = 503;
    message = 'External service temporarily unavailable';
  }

  // Log error details
  console.error('Error occurred:', {
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method,
    statusCode,
    message: error.message,
    stack: error.stack,
    body: req.body,
    query: req.query,
    params: req.params,
  });

  // Send error response
  const errorResponse: ErrorResponse = {
    success: false,
    error: message,
    message: statusCode >= 500 ? 'An unexpected error occurred' : message,
    timestamp: new Date(),
    requestId: req.headers['x-request-id'] as string,
  };

  res.status(statusCode).json(errorResponse);
};

export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

export const createSuccessResponse = <T>(
  data: T,
  message?: string
): APIResponse<T> => {
  return {
    success: true,
    data,
    message,
    timestamp: new Date(),
  };
};

export const createErrorResponse = (
  error: string,
  message?: string
): ErrorResponse => {
  return {
    success: false,
    error,
    message: message || error,
    timestamp: new Date(),
  };
};