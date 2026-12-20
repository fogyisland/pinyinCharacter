import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { RowDataPacket } from 'mysql2';
import { withErrorHandling, badRequest, unauthorized, forbidden } from '@/lib/api-handler';
import { getCurrentUser } from '@/lib/auth';
import { hasFeature } from '@/lib/membership';
import { explainChar } from '@/lib/char-ai';
import { getPool } from '@/lib/db';
import { logAiCall, checkAiRateLimit } from '@/lib/ai-calls';
import { resolvePinyin } from '@/lib/pinyin-index';

const Schema = z.object({ char: z.string().length(1) });

interface PinyinRow extends RowDataPacket {
  pinyin: string | null;
}

export async function POST(req: NextRequest) {
  return withErrorHandling(async () => {
    const user = await getCurrentUser();
    if (!user) return unauthorized('unauthenticated', 'login required');
    const parsed = Schema.safeParse(await req.json());
    if (!parsed.success) return badRequest('validation', parsed.error.issues[0]?.message ?? '输入不合法');
    if (!(await hasFeature(user.id, 'ai_calls'))) {
      return forbidden('membership_required', '需要 AI 调用会员');
    }
    if (!(await checkAiRateLimit(user.id))) {
      return NextResponse.json(
        { ok: false, error: 'rate_limited', message: '今日 AI 调用次数已用完' },
        { status: 429 },
      );
    }
    const [rows] = await getPool().query<PinyinRow[]>(
      `SELECT pinyin FROM chars WHERE \`char\` = ? LIMIT 1`,
      [parsed.data.char],
    );
    if (rows.length === 0) return badRequest('char_not_found', 'char not in dictionary');
    // `chars.pinyin` is empty for every row since the 2026-06-17 content
    // migration — the prompt must not be built without a pronunciation.
    const pinyin = resolvePinyin(parsed.data.char, rows[0].pinyin);

    const start = Date.now();
    try {
      const explanation = await explainChar({ char: parsed.data.char, pinyin });
      await logAiCall({
        userId: user.id,
        feature: 'char-explain',
        model: 'unknown',
        status: 'ok',
        durationMs: Date.now() - start,
        metadata: { char: parsed.data.char },
      });
      return NextResponse.json({ ok: true, data: { explanation } });
    } catch (err) {
      await logAiCall({
        userId: user.id,
        feature: 'char-explain',
        model: 'unknown',
        status: 'error',
        durationMs: Date.now() - start,
        error: (err as Error).message,
        metadata: { char: parsed.data.char },
      });
      throw err;
    }
  });
}
