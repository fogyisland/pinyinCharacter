import { NextRequest, NextResponse } from 'next/server';
import { findValidVerifyRow, markVerified } from '@/lib/email-verification';
import { writeAudit } from '@/lib/audit';
import { getRuntimeSiteUrl } from '@/lib/seo/config';
import { checkAttemptLimit } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function verify(token: string): Promise<'ok' | 'invalid' | 'expired'> {
  const row = await findValidVerifyRow(token);
  if (!row) return 'expired';
  await markVerified(row.user_id);
  await writeAudit({
    userId: row.user_id,
    event: 'email_verified',
    metadata: { verify_id: row.id },
  });
  return 'ok';
}

function validToken(token: unknown): token is string {
  return typeof token === 'string' && token.length >= 32 && token.length <= 256;
}

/**
 * POST is the preferred path: the token arrives in the request body instead
 * of a GET URL, so it is not written into browser history, proxy logs or a
 * Referer header on the next navigation.
 */
export async function POST(req: NextRequest) {
  let token: unknown;
  try {
    const body = (await req.json()) as { token?: unknown };
    token = body?.token;
  } catch (error) {
    console.warn('[verify-email] invalid JSON body:', error);
    return NextResponse.json(
      { ok: false, error: { code: 'bad_json', message: '请求体不是合法 JSON' } },
      { status: 400 },
    );
  }
  if (!validToken(token)) {
    return NextResponse.json(
      { ok: false, error: { code: 'invalid', message: '验证链接无效' } },
      { status: 400 },
    );
  }
  const ip = req.headers.get('x-forwarded-for')?.trim() ?? 'unknown';
  const limit = checkAttemptLimit(`verify-email:post:${ip}`, 30, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: 'rate_limited', message: '尝试过多，请稍后再试' } },
      { status: 429 },
    );
  }
  const result = await verify(token);
  return NextResponse.json({
    ok: result === 'ok',
    data: { status: result },
  });
}

/** GET is kept for verification links issued before the POST flow shipped. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  const base = await getRuntimeSiteUrl();
  if (!validToken(token)) {
    return NextResponse.redirect(`${base}/login?verify=invalid`, { status: 303 });
  }
  // Even though guessing a 32-byte token is infeasible, cap blind probing.
  const limit = checkAttemptLimit('verify-email:ip', 30, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.redirect(`${base}/login?verify=invalid`, { status: 303 });
  }
  const result = await verify(token);
  return NextResponse.redirect(`${base}/login?verify=${result}`, { status: 303 });
}
