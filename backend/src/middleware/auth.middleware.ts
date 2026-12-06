import type { NextFunction, Request, Response } from 'express';
import { getFirebaseAdminAuth } from '../config/firebase.js';
import { getEnv } from '../config/env.js';
import { getSupabaseAdmin, getSupabaseAuth } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type { User } from '@supabase/supabase-js';

interface FirebaseTokenClaims {
  aud?: unknown;
  iss?: unknown;
}

const prototypeUser: User = {
  id: '00000000-0000-4000-8000-000000000001',
  app_metadata: { provider: 'local-prototype', providers: ['local-prototype'] },
  user_metadata: { name: 'Local Prototype' },
  aud: 'authenticated',
  email: 'prototype@localhost',
  created_at: '1970-01-01T00:00:00.000Z',
  is_anonymous: true,
};

function isLoopbackRequest(req: Request): boolean {
  const address = req.socket?.remoteAddress;
  return address === '::1' || address === '127.0.0.1' || address === '::ffff:127.0.0.1';
}

function isFirebaseIdToken(token: string): boolean {
  const payload = token.split('.')[1];
  if (!payload) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as FirebaseTokenClaims;
    return typeof claims.iss === 'string' && claims.iss.startsWith('https://securetoken.google.com/');
  } catch {
    return false;
  }
}

async function authenticateFirebaseToken(token: string, req: Request, res: Response, next: NextFunction): Promise<void> {
  let decoded: DecodedIdToken;
  try {
    decoded = await getFirebaseAdminAuth().verifyIdToken(token, true);
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(401, 'UNAUTHENTICATED', 'The Firebase access token is invalid or expired.'));
    return;
  }

  if (decoded.firebase?.sign_in_provider !== 'google.com' || decoded.email_verified !== true || !decoded.email) {
    next(new AppError(401, 'UNAUTHENTICATED', 'Sign in with a verified Google account to continue.'));
    return;
  }

  const email = decoded.email.trim().toLowerCase();
  const admin = getSupabaseAdmin();
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();
  if (profileError) {
    next(new AppError(500, 'AUTH_LOOKUP_FAILED', 'Could not resolve this Google account to an AURA user.'));
    return;
  }
  if (!profile) {
    next(new AppError(403, 'AURA_ACCOUNT_NOT_FOUND', 'No AURA account matches this verified Google email. Create an AURA account with this email first.'));
    return;
  }

  const { data: userData, error: userError } = await admin.auth.admin.getUserById(profile.id);
  if (userError || !userData.user) {
    next(new AppError(403, 'AURA_ACCOUNT_NOT_FOUND', 'No active AURA account matches this verified Google email.'));
    return;
  }

  req.user = userData.user;
  req.accessToken = token;
  res.locals.authProvider = 'firebase';
  next();
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = req.header('authorization');
  if (
    getEnv().PROTOTYPE_AUTH_BYPASS &&
    process.env.NODE_ENV === 'development' &&
    isLoopbackRequest(req) &&
    authorization === 'Bearer local-prototype'
  ) {
    try {
      req.user = prototypeUser;
      req.accessToken = 'local-prototype';
      res.locals.authProvider = 'local-prototype';
      next();
    } catch (error) {
      next(error);
    }
    return;
  }

  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1];
  if (!token) {
    next(new AppError(401, 'UNAUTHENTICATED', 'A valid access token is required.'));
    return;
  }

  if (isFirebaseIdToken(token)) {
    const projectId = getEnv().FIREBASE_PROJECT_ID;
    if (!projectId) {
      next(new AppError(503, 'FIREBASE_AUTH_NOT_CONFIGURED', 'Firebase authentication is not configured on the server.'));
      return;
    }
    try {
      const claims = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8')) as FirebaseTokenClaims;
      if (claims.aud !== projectId || claims.iss !== `https://securetoken.google.com/${projectId}`) {
        next(new AppError(401, 'UNAUTHENTICATED', 'The Firebase access token is for a different project.'));
        return;
      }
    } catch {
      next(new AppError(401, 'UNAUTHENTICATED', 'The Firebase access token is invalid.'));
      return;
    }
    await authenticateFirebaseToken(token, req, res, next);
    return;
  }

  try {
    const { data, error } = await getSupabaseAuth().auth.getUser(token);
    if (error || !data.user) {
      next(new AppError(401, 'UNAUTHENTICATED', 'The access token is invalid or expired.'));
      return;
    }
    req.user = data.user;
    req.accessToken = token;
    next();
  } catch {
    next(new AppError(401, 'UNAUTHENTICATED', 'The access token could not be verified.'));
  }
}
