import type { NextFunction, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';
import { createUserClient } from '../config/supabase.js';
import { HttpError } from '../utils/http-error.js';

export type AuthenticatedResponse = Response & {
  locals: Response['locals'] & {
    supabase: ReturnType<typeof createUserClient>;
    userId: string;
    accessToken: string;
  };
};

export async function requireAuth(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = request.header('authorization');
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    next(new HttpError(401, 'A valid access token is required.'));
    return;
  }

  const supabase = createUserClient(match[1]);
  const { data, error } = await supabase.auth.getUser(match[1]);

  if (error || !data.user) {
    next(new HttpError(401, 'The access token is invalid or expired.'));
    return;
  }

  response.locals.supabase = supabase;
  response.locals.userId = data.user.id;
  response.locals.accessToken = match[1];
  response.locals.email = data.user.email;
  next();
}

export async function verifyToken(accessToken: string) {
  const authClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return authClient.auth.getUser(accessToken);
}
