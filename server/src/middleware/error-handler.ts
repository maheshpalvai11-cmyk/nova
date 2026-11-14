import type { ErrorRequestHandler } from 'express';
import { HttpError } from '../utils/http-error.js';

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.statusCode).json({
      success: false,
      error: { message: error.message },
    });
    return;
  }

  if (error instanceof SyntaxError && 'body' in error) {
    response.status(400).json({
      success: false,
      error: { message: 'The request body must be valid JSON.' },
    });
    return;
  }

  console.error('Unhandled API error:', error);
  response.status(500).json({
    success: false,
    error: { message: 'An unexpected server error occurred.' },
  });
};
