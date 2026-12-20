import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const queryMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getPool: () => ({ query: queryMock }),
}));

const auditMock = vi.fn();
vi.mock('@/lib/audit', () => ({
  writeAudit: (...args: unknown[]) => auditMock(...args),
}));

const emailMock = vi.fn();
vi.mock('@/lib/email', () => ({
  sendEmail: (...args: unknown[]) => emailMock(...args),
}));

vi.mock('@/lib/email-verification', () => ({
  issueVerificationToken: vi.fn().mockResolvedValue({ rawToken: 'tok' }),
}));

vi.mock('@/lib/seo/config', () => ({
  getRuntimeSiteUrl: vi.fn().mockResolvedValue('https://example.com'),
}));

const signSessionMock = vi.fn();
const setSessionCookieMock = vi.fn();
vi.mock('@/lib/auth', () => ({
  hashPassword: vi.fn().mockResolvedValue('hashed'),
  signSession: (...args: unknown[]) => signSessionMock(...args),
  setSessionCookie: (...args: unknown[]) => setSessionCookieMock(...args),
}));

import { POST } from '@/app/api/auth/register/route';

beforeEach(() => {
  vi.clearAllMocks();
  queryMock.mockReset();
  auditMock.mockReset();
  emailMock.mockResolvedValue(undefined);
  signSessionMock.mockResolvedValue('token');
  setSessionCookieMock.mockResolvedValue(undefined);
});

/**
 * A distinct client IP per call site. The route rate limits registration
 * per IP (5 per hour) and the counter lives for the whole test file.
 */
let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return '198.51.100.' + ipCounter;
}

function postReq(body: unknown, ip = nextIp()): NextRequest {
  return new NextRequest('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

const VALID_BODY = {
  username: 'newcomer',
  email: 'newcomer@example.com',
  password: 'supersecret',
};

function mockInsert(insertId = 5): void {
  queryMock.mockResolvedValueOnce([{ insertId, affectedRows: 1 }]);
}

describe('POST /api/auth/register — privilege boundary', () => {
  it('never grants admin, even when the install has no administrator', async () => {
    mockInsert(5);

    const res = await POST(postReq(VALID_BODY));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; data: { user: { isAdmin: boolean } } };
    expect(body.data.user.isAdmin).toBe(false);
  });

  it('writes is_admin = 0 in a single INSERT with no admin-count query', async () => {
    mockInsert(6);

    await POST(postReq(VALID_BODY));

    expect(queryMock).toHaveBeenCalledTimes(1);
    const sql = String(queryMock.mock.calls[0][0]);
    expect(sql).toContain('INSERT INTO users');
    expect(sql).toContain('is_admin');
    expect(sql).not.toContain('SELECT COUNT');
  });

  it('does not hand admin rights to the first anonymous caller', async () => {
    // This is the regression the old "zero admins → promote" rule allowed:
    // an attacker registering during the setup wizard became the admin.
    mockInsert(7);

    const res = await POST(postReq(VALID_BODY));
    const body = (await res.json()) as { data: { user: { isAdmin: boolean } } };
    expect(body.data.user.isAdmin).toBe(false);
    const signedUser = signSessionMock.mock.calls[0][0] as { isAdmin: boolean };
    expect(signedUser.isAdmin).toBe(false);
  });
});

describe('POST /api/auth/register — rate limiting', () => {
  it('blocks the sixth registration from one IP', async () => {
    const ip = '192.0.2.77';
    let last: Response | null = null;
    for (let i = 0; i < 6; i++) {
      mockInsert(10 + i);
      last = await POST(postReq({ ...VALID_BODY, username: 'u' + i }, ip));
    }
    expect(last).not.toBeNull();
    expect(last!.status).toBe(429);
    const body = (await last!.json()) as { error: { code: string } };
    expect(body.error.code).toBe('rate_limited');
  });

  it('does not touch the database once the limit is reached', async () => {
    const ip = '192.0.2.78';
    for (let i = 0; i < 6; i++) {
      mockInsert(20 + i);
      await POST(postReq({ ...VALID_BODY, username: 'v' + i }, ip));
    }
    const callsBefore = queryMock.mock.calls.length;
    await POST(postReq({ ...VALID_BODY, username: 'w' }, ip));
    expect(queryMock.mock.calls.length).toBe(callsBefore);
  });
});
