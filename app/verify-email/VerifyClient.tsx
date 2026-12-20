'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

type State = 'pending' | 'ok' | 'expired' | 'invalid' | 'error';

const MESSAGES: Record<State, string> = {
  pending: '正在验证邮箱…',
  ok: '邮箱验证成功，请登录。',
  expired: '验证链接已失效，请重新申请。',
  invalid: '验证链接无效。',
  error: '验证服务暂时不可用，请稍后重试。',
};

export function VerifyClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [state, setState] = useState<State>('pending');
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;
    if (!token || token.length < 32) {
      setState('invalid');
      return;
    }
    void fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (response: Response) => {
        if (!response.ok) {
          setState(response.status === 429 ? 'error' : 'invalid');
          return;
        }
        const data = (await response.json()) as { data?: { status?: State } };
        setState(data.data?.status === 'ok' ? 'ok' : 'expired');
      })
      .catch((error: unknown) => {
        console.error('[verify-email] request failed:', error);
        setState('error');
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md card-paper p-8 text-center">
      <h1 className="font-serif text-2xl text-ink mb-3">邮箱验证</h1>
      <p role="status" aria-live="polite" className="text-sm text-ink-soft">
        {MESSAGES[state]}
      </p>
      <Link href="/login" className="btn-seal mt-6 inline-block">
        前往登录
      </Link>
    </div>
  );
}
