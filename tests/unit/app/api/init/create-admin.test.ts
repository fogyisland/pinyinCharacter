import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

vi.mock('@/lib/setup', () => ({
  isSetupRouteEnabled: vi.fn(),
}));

vi.mock('@/lib/init-credentials', () => ({
  consumeAdminCredentials: vi.fn(),
  peekAdminCredentials: vi.fn(),
  restoreAdminCredentials: vi.fn(),
  getStateEntry: vi.fn(),
}));

const createAdminUserMock = vi.fn();
const ensurePreflightMock = vi.fn();
vi.mock('@/scripts/init-db', () => ({
  createAdminUser: (...args: unknown[]) => createAdminUserMock(...args),
  ensurePreflightForAdminCreation: (...args: unknown[]) => ensurePreflightMock(...args),
}));

import { POST } from '@/app/api/init/create-admin/route';
import { isSetupRouteEnabled } from '@/lib/setup';
import {
  consumeAdminCredentials,
  peekAdminCredentials,
  getStateEntry,
  restoreAdminCredentials,
} from '@/lib/init-credentials';

const mockedRouteEnabled = vi.mocked(isSetupRouteEnabled);
const mockedConsume = vi.mocked(consumeAdminCredentials);
const mockedPeek = vi.mocked(peekAdminCredentials);
const mockedGetStateEntry = vi.mocked(getStateEntry);
const mockedRestore = vi.mocked(restoreAdminCredentials);

const TOKEN = 'a'.repeat(32);
const STORED = {
  username: 'admin',
  password: 'supersecret',
  email: 'a@b.com',
  expiresAt: Date.now() + 60_000,
};

beforeEach(() => {
  vi.clearAllMocks();
  process.env.DATABASE_URL = 'mysql://test:test@localhost/test';
  mockedRouteEnabled.mockResolvedValue(true);
  // Default happy path: token present, no preflight objection, insert OK.
  mockedPeek.mockReturnValue(true);
  mockedGetStateEntry.mockReturnValue(STORED);
  mockedConsume.mockReturnValue({
    username: 'admin',
    password: 'supersecret',
    email: 'a@b.com',
  });
  ensurePreflightMock.mockResolvedValue(null);
  createAdminUserMock.mockResolvedValue({ userId: 42, username: 'admin' });
});

function postReq(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/init/create-admin', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/init/create-admin (token-based)', () => {
  it('peeks, preflights, then consumes the token and creates the user', async () => {
    const res = await POST(postReq({ token: TOKEN }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.userId).toBe(42);
    // The peek runs BEFORE the consume: a token is one-shot, so the cheap
    // validity check must not be what destroys it.
    expect(mockedPeek).toHaveBeenCalledWith(TOKEN);
    expect(ensurePreflightMock).toHaveBeenCalled();
    expect(mockedConsume).toHaveBeenCalledWith(TOKEN);
    expect(createAdminUserMock).toHaveBeenCalledWith({
      username: 'admin',
      password: 'supersecret',
      email: 'a@b.com',
    });
    // Secret-bearing endpoint — must never be HTTP-cached
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('returns 400 invalid_input when token missing', async () => {
    const res = await POST(postReq({}));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('invalid_input');
    expect(mockedConsume).not.toHaveBeenCalled();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('returns 400 invalid_input when token wrong length', async () => {
    const res = await POST(postReq({ token: 'short' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('invalid_input');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('returns 401 token_expired without consuming when the peek fails', async () => {
    mockedPeek.mockReturnValueOnce(false);
    const res = await POST(postReq({ token: TOKEN }));
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('token_expired');
    // The token must not be touched at all on this path.
    expect(mockedConsume).not.toHaveBeenCalled();
    expect(createAdminUserMock).not.toHaveBeenCalled();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('returns 400 admin_already_exists from preflight WITHOUT consuming the token', async () => {
    ensurePreflightMock.mockResolvedValueOnce({
      code: 'admin_already_exists',
      message: 'This install already has an administrator.',
    });
    const res = await POST(postReq({ token: TOKEN }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('admin_already_exists');
    // ⚠️ The whole point of the preflight: the token survives, so the
    // operator can retry or act on the install instead of being sent back
    // to step 2 for credentials that no longer exist.
    expect(mockedConsume).not.toHaveBeenCalled();
    expect(createAdminUserMock).not.toHaveBeenCalled();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('restores the token when the INSERT fails after consumption', async () => {
    createAdminUserMock.mockRejectedValueOnce(new Error('transient db error'));
    const res = await POST(postReq({ token: TOKEN }));
    // withErrorHandling turns an unclaimed throw into a 500.
    expect(res.status).toBe(500);
    // The consumed token is handed back, expiry unchanged, so the wizard's
    // retry button still has credentials to work with.
    expect(mockedRestore).toHaveBeenCalledWith(TOKEN, STORED);
  });

  it('returns 400 setup_disabled when route locked', async () => {
    mockedRouteEnabled.mockResolvedValueOnce(false);
    const res = await POST(postReq({ token: TOKEN }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('setup_disabled');
    expect(mockedConsume).not.toHaveBeenCalled();
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
