'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, X, Check, AlertTriangle } from 'lucide-react';
import {
  grantAdminMembershipRequest,
  listAdminPlansRequest,
  type AdminPlanRow,
} from '@/lib/api-admin';
import { formatDate } from '@/lib/format';
import { FormField } from '@/components/admin/FormField';
import { AdminButton } from '@/components/admin/AdminButton';
import { useDialogEscape } from '@/components/common/useDialogEscape';

export function ManualGrantDrawer() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState('');
  const [planKey, setPlanKey] = useState('');
  const [note, setNote] = useState('');
  const [plans, setPlans] = useState<AdminPlanRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const closeDrawer = useCallback(() => setOpen(false), []);
  useDialogEscape(open, closeDrawer);

  useEffect(() => {
    if (!open) return;
    listAdminPlansRequest().then((r) => {
      if (r.ok) {
        setPlans(r.data.items);
        const first = r.data.items.find((p) => p.enabled) ?? r.data.items[0];
        if (first) setPlanKey(first.planKey);
      }
    });
  }, [open]);

  const onGrant = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true);
      setErr(null);
      setMsg(null);
      const uid = Number(userId);
      if (!Number.isInteger(uid) || uid <= 0) {
        setBusy(false);
        setErr('userId 必须是正整数');
        return;
      }
      if (!planKey) {
        setBusy(false);
        setErr('请选择套餐');
        return;
      }
      const r = await grantAdminMembershipRequest({
        userId: uid,
        planKey,
        note: note || undefined,
      });
      setBusy(false);
      if (!r.ok) {
        setErr(r.error.message);
        return;
      }
      setMsg(`已开通,到期 ${formatDate(r.data.expiresAt)}`);
      setUserId('');
      setNote('');
      router.refresh();
    },
    [userId, planKey, note, router],
  );

  return (
    <>
      <AdminButton
        variant="primary"
        size="md"
        onClick={() => setOpen(true)}
        icon={<UserPlus className="h-4 w-4" />}
      >
        手动开通
      </AdminButton>
      {open && (
        <div className="fixed inset-0 z-30">
          <button
            type="button"
            aria-label="关闭手动开通面板"
            className="absolute inset-0 bg-ink/40"
            onClick={() => setOpen(false)}
          />
          <form
            onSubmit={onGrant}
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-grant-title"
            className="absolute right-0 top-0 h-full w-80 bg-paper-soft p-5 shadow-paper-lg overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-5">
              <h2 id="manual-grant-title" className="font-kai text-lg text-ink">
                手动开通会员
              </h2>
              <AdminButton
                variant="ghost"
                size="sm"
                onClick={() => setOpen(false)}
                aria-label="关闭"
                icon={<X className="h-5 w-5" />}
              />
            </div>
            {err && (
              <p className="text-sm text-danger mb-3 inline-flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                {err}
              </p>
            )}
            {msg && (
              <p className="text-sm text-success mb-3 inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5" />
                {msg}
              </p>
            )}
            <div className="mb-3">
              <FormField label="用户 ID" htmlFor="grant-user-id">
                <input
                  id="grant-user-id"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  type="number"
                  min="1"
                  className="adm-input"
                />
              </FormField>
            </div>
            <div className="mb-3">
              <FormField label="套餐" htmlFor="grant-plan">
                <select
                  id="grant-plan"
                  value={planKey}
                  onChange={(e) => setPlanKey(e.target.value)}
                  className="adm-input"
                >
                  {plans.map((p) => (
                    <option key={p.planKey} value={p.planKey}>
                      {p.displayName} · {p.currency === 'USD' ? '$' : '¥'}
                      {p.amount} · {p.durationDays} 天 {p.enabled ? '' : '(未启用)'}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <div className="mb-4">
              <FormField label="备注 (可选)" htmlFor="grant-note">
                <input
                  id="grant-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  type="text"
                  maxLength={255}
                  className="adm-input"
                />
              </FormField>
            </div>
            <AdminButton
              type="submit"
              variant="primary"
              size="md"
              disabled={busy}
              className="w-full"
            >
              {busy ? '开通中…' : '确认开通'}
            </AdminButton>
          </form>
        </div>
      )}
    </>
  );
}
