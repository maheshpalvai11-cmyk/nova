import type { ZodType } from 'zod';
import { HttpError } from './http-error.js';

export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, result.error.issues.map((issue) => issue.message).join(' '));
  }
  return result.data;
}

export function unwrapDatabaseResult<T = Record<string, unknown>>(result: {
  data: unknown;
  error: { code?: string; message: string } | null;
}): T {
  if (result.error) {
    console.error('Database operation failed:', result.error.message);
    if (result.error.code === '23505') {
      throw new HttpError(409, 'A record with these details already exists.');
    }
    if (result.error.code === 'PGRST116') {
      throw new HttpError(404, 'The requested record was not found.');
    }
    throw new HttpError(500, 'The database request could not be completed.');
  }
  if (result.data === null || result.data === undefined) {
    throw new HttpError(404, 'The requested record was not found.');
  }
  return result.data as T;
}
