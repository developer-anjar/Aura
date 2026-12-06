import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';

const { getUser, prototypeAuthBypass } = vi.hoisted(() => ({
  getUser: vi.fn(),
  prototypeAuthBypass: { enabled: false },
}));
vi.mock('../src/config/supabase.js', () => ({
  getSupabaseAdmin: vi.fn(),
  getSupabaseAuth: () => ({ auth: { getUser } }),
}));
vi.mock('../src/config/env.js', () => ({
  getEnv: () => ({ PROTOTYPE_AUTH_BYPASS: prototypeAuthBypass.enabled }),
}));

import { requireAuth } from '../src/middleware/auth.middleware.js';

function runMiddleware(authorization?: string, remoteAddress?: string) {
  const req = {
    header: () => authorization,
    socket: { remoteAddress },
  } as unknown as Request;
  const res = { locals: {} } as Response;
  const next = vi.fn() as NextFunction;
  return { req, next, promise: requireAuth(req, res, next) };
}

describe('requireAuth', () => {
  beforeEach(() => {
    getUser.mockReset();
    prototypeAuthBypass.enabled = false;
  });

  it('attaches the Supabase-verified user', async () => {
    const user = { id: 'verified-user' };
    getUser.mockResolvedValue({ data: { user }, error: null });
    const { req, next, promise } = runMiddleware('Bearer access-token');
    await promise;

    expect(getUser).toHaveBeenCalledWith('access-token');
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects missing and invalid credentials', async () => {
    const missing = runMiddleware();
    await missing.promise;
    expect(missing.next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));

    getUser.mockResolvedValue({ data: { user: null }, error: new Error('expired') });
    const invalid = runMiddleware('Bearer expired-token');
    await invalid.promise;
    expect(invalid.next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('allows the prototype marker only for loopback requests when explicitly enabled', async () => {
    prototypeAuthBypass.enabled = true;
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';
    try {
      const local = runMiddleware('Bearer local-prototype', '::1');
      await local.promise;
      expect(local.req.user?.app_metadata.provider).toBe('local-prototype');
      expect(local.next).toHaveBeenCalledWith();

      getUser.mockResolvedValue({ data: { user: null }, error: new Error('invalid') });
      const remote = runMiddleware('Bearer local-prototype', '192.0.2.4');
      await remote.promise;
      expect(remote.next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
    } finally {
      if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousNodeEnv;
    }
  });
});
