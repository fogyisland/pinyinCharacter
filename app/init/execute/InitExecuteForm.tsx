'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, X, Loader2 } from 'lucide-react';
import { InitHeader } from '@/components/init/InitHeader';
import { StepGroup } from '@/components/init/StepGroup';
import { formatNumber } from '@/lib/format';

const STORAGE_KEY = 'piyin.init.admin.creds';

interface SubStep {
  id:
    | 'tables'
    | 'app_config'
    | 'poems'
    | 'classics'
    | 'sutras'
    | 'chars'
    | 'rare_chars'
    | 'char_etymology'
    | 'create_admin'
    | 'activate'
    | 'migrations'
    | 'seed'
    | 'mark_complete';
  label: string;
  status: 'idle' | 'running' | 'done' | 'failed';
  detail?: string;
}

// Response types — mirror scripts/init-db.ts + scripts/migrate.ts return shapes.
interface InitTablesResponse {
  statementsRun: number;
  tablesNow: number;
}
interface InitAppConfigResponse {
  inserted: number;
  totalRows: number;
}
interface AutoPopulateResponse {
  inserted: number;
  skipped: boolean;
  failed?: string;
}
interface CreateAdminResponse {
  userId: number;
  username: string;
}
interface InitActivateResponse {
  seeded: boolean;
  shortName: string;
}
interface MigrateResponse {
  files: number;
  statements: number;
}
/**
 * One dataset's outcome from the seed engine.
 *
 * These mirror `lib/seed-runner.ts`'s `SeedOutcome` exactly. The status
 * values are the engine's own `SeedStatus`: 'ok' | 'pending' | 'skipped' |
 * 'failed'. Do NOT invent a different set here — a summary that looked
 * for a status the engine never returns would report "补齐 0 个数据集"
 * on a run that had just filled the whole database.
 */
interface SeedOutcome {
  datasetId: string;
  status: 'ok' | 'pending' | 'skipped' | 'failed';
  /** How many rows the database holds for this dataset after the run. */
  actual: number;
  /** How many rows this run wrote. */
  inserted: number;
  /** Why the dataset was skipped, when it was. */
  skippedReason?: string;
  /** Why the dataset is still incomplete, when it is. */
  message?: string;
  /** The failure text, when it failed. */
  error?: string;
}
interface SeedResponse {
  seeds: SeedOutcome[];
}

/** The union of every phase's success payload — the shape `okShape.data`
 *  narrows to before `phase.format` receives it. */
type InitExecuteFormResult =
  | InitTablesResponse
  | InitAppConfigResponse
  | AutoPopulateResponse
  | CreateAdminResponse
  | InitActivateResponse
  | MigrateResponse
  | SeedResponse;

/** Discriminated union: each phase pins its request body + response shape so a
 *  future API field rename surfaces as a tsc error, not a silent mis-format. */
type Phase =
  | {
      id: 'tables';
      endpoint: '/api/init/init-tables';
      body?: never;
      format: (d: InitTablesResponse) => string;
    }
  | {
      id: 'app_config';
      endpoint: '/api/init/init-app-config';
      body?: never;
      format: (d: InitAppConfigResponse) => string;
    }
  | {
      id: 'poems';
      endpoint: '/api/init/init-poems';
      body?: never;
      format: (d: AutoPopulateResponse) => string;
    }
  | {
      id: 'classics';
      endpoint: '/api/init/init-classics';
      body?: never;
      format: (d: AutoPopulateResponse) => string;
    }
  | {
      id: 'sutras';
      endpoint: '/api/init/init-sutras';
      body?: never;
      format: (d: AutoPopulateResponse) => string;
    }
  | {
      id: 'chars';
      endpoint: '/api/init/init-chars';
      body?: never;
      format: (d: AutoPopulateResponse) => string;
    }
  | {
      id: 'rare_chars';
      endpoint: '/api/init/init-rare-chars';
      body?: never;
      format: (d: AutoPopulateResponse) => string;
    }
  | {
      id: 'char_etymology';
      endpoint: '/api/init/init-char-etymology';
      body?: never;
      format: (d: AutoPopulateResponse) => string;
    }
  | {
      id: 'create_admin';
      endpoint: '/api/init/create-admin';
      body: { token: string };
      format: (d: CreateAdminResponse) => string;
    }
  | {
      id: 'activate';
      endpoint: '/api/init/init-activate';
      body?: never;
      format: (d: InitActivateResponse) => string;
    }
  | {
      id: 'migrations';
      endpoint: '/api/init/migrate';
      body?: never;
      format: (d: MigrateResponse) => string;
    }
  | {
      id: 'seed';
      endpoint: '/api/init/seed';
      body?: never;
      format: (d: SeedResponse) => string;
    };

const INITIAL: SubStep[] = [
  { id: 'tables', label: '创建表结构', status: 'idle' },
  { id: 'app_config', label: '写入 app_config 默认值', status: 'idle' },
  { id: 'poems', label: '导入古诗 (data/poems/)', status: 'idle' },
  { id: 'classics', label: '导入古籍 (data/classics/)', status: 'idle' },
  { id: 'sutras', label: '导入佛经 (data/sutras/)', status: 'idle' },
  { id: 'chars', label: '导入字典 (data/chars)', status: 'idle' },
  { id: 'rare_chars', label: '种子罕见字库 (data/content/)', status: 'idle' },
  { id: 'char_etymology', label: '回填字源行 (data/content/)', status: 'idle' },
  { id: 'create_admin', label: '创建管理员账号', status: 'idle' },
  { id: 'activate', label: '写入平台激活信息', status: 'idle' },
  { id: 'migrations', label: '应用迁移文件', status: 'idle' },
  { id: 'seed', label: '补齐缺失数据 (seed)', status: 'idle' },
  { id: 'mark_complete', label: '标记 setup.completed', status: 'idle' },
];

export function InitExecuteForm() {
  const router = useRouter();
  const [creds, setCreds] = useState<{ username: string; email?: string; token: string } | null>(
    null,
  );
  const [subSteps, setSubSteps] = useState<SubStep[]>(INITIAL);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // The admin token is one-shot and time-limited. When it expires the
  // create_admin phase fails with 401 token_expired — retrying would replay
  // the same dead token, so the form sends the user back to step 2 instead.
  const [credsExpired, setCredsExpired] = useState(false);

  useEffect(() => {
    const raw = typeof window !== 'undefined' ? sessionStorage.getItem(STORAGE_KEY) : null;
    if (!raw) {
      // No token in this browser: either step 2 was done in another
      // browser/tab, the sessionStorage was cleared, or the credentials
      // were already consumed by a create-admin run. Redirecting back to
      // /init/admin is NOT always safe — that page redirects forward to
      // here when its `setup.wizard.admin_done` marker is set, which
      // would turn the two pages into an infinite redirect loop. So the
      // redirect carries `?force=1`, and /init/admin skips its
      // marker-based skip when it sees it.
      router.replace('/init/admin?force=1');
      return;
    }
    try {
      setCreds(JSON.parse(raw));
    } catch {
      router.replace('/init/admin?force=1');
    }
  }, [router]);

  function update(id: SubStep['id'], patch: Partial<SubStep>) {
    setSubSteps((steps) => steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }

  function summarizeAutoPopulate(r: { inserted: number; skipped: boolean; failed?: string }) {
    if (r.failed) return `失败: ${r.failed}`;
    if (r.skipped) return '已跳过 (表内已有数据)';
    return `新增 ${formatNumber(r.inserted)} 行`;
  }

  /**
   * Summarize the seed engine's per-dataset outcomes.
   *
   * The engine's statuses are 'ok' (the dataset is at its expected count
   * now), 'pending' (it is still short), 'skipped' (it was left alone on
   * purpose) and 'failed'.
   *
   * A failure is called out by name, because it is the one the operator
   * has to act on. Otherwise the summary says how many rows this run
   * wrote — and, when nothing needed writing, that every dataset was
   * already complete.
   */
  function summarizeSeeds(seeds: SeedOutcome[]): string {
    const failed = seeds.filter((s) => s.status === 'failed');
    if (failed.length > 0) {
      return failed
        .map((s) => `${s.datasetId}: ${s.error ?? '失败'}`)
        .join('; ');
    }
    const pending = seeds.filter((s) => s.status === 'pending');
    if (pending.length > 0) {
      return pending
        .map((s) => `${s.datasetId}: ${s.message ?? '未补齐'}`)
        .join('; ');
    }
    const written = seeds.reduce((sum, s) => sum + s.inserted, 0);
    if (written > 0) {
      return `补齐 ${seeds.length} 个数据集,共 ${formatNumber(written)} 行`;
    }
    return `全部 ${seeds.length} 个数据集已完整`;
  }

  async function runPhases() {
    if (!creds) return;
    setBusy(true);
    setErr(null);
    setCredsExpired(false);
    // Resume, not restart: every phase already marked `done` keeps its
    // status. The previous version reset ALL steps to idle and replayed
    // from `tables`, which made the "重试失败步骤" button re-run — and
    // re-await — up to eleven long import phases to reach the one that
    // failed (the import routes are idempotent-skip, but the waits are
    // real minutes on a fresh database). The loop below skips `done`
    // phases; a retry after a partial run continues where it stopped.
    setSubSteps((steps) =>
      steps.map((s) => (s.status === 'failed' ? { ...s, status: 'idle', detail: undefined } : s)),
    );

    const phases: Phase[] = [
      {
        id: 'tables',
        endpoint: '/api/init/init-tables',
        format: (d) => `${d.statementsRun} 条 DDL 写入完成,当前 ${d.tablesNow} 张表`,
      },
      {
        id: 'app_config',
        endpoint: '/api/init/init-app-config',
        format: (d) => `${d.totalRows} 条配置 (era 默认 + ai/tts)`,
      },
      { id: 'poems', endpoint: '/api/init/init-poems', format: summarizeAutoPopulate },
      { id: 'classics', endpoint: '/api/init/init-classics', format: summarizeAutoPopulate },
      { id: 'sutras', endpoint: '/api/init/init-sutras', format: summarizeAutoPopulate },
      { id: 'chars', endpoint: '/api/init/init-chars', format: summarizeAutoPopulate },
      { id: 'rare_chars', endpoint: '/api/init/init-rare-chars', format: summarizeAutoPopulate },
      {
        id: 'char_etymology',
        endpoint: '/api/init/init-char-etymology',
        format: summarizeAutoPopulate,
      },
      {
        id: 'create_admin',
        endpoint: '/api/init/create-admin',
        body: { token: creds.token },
        format: (d) => `已创建 (id=${d.userId})`,
      },
      {
        id: 'activate',
        endpoint: '/api/init/init-activate',
        format: (d) => (d.seeded ? `已写入 (short_name=${d.shortName})` : '已存在,跳过'),
      },
      {
        id: 'migrations',
        endpoint: '/api/init/migrate',
        format: (d) => `${d.files} 个 SQL 文件 / ${d.statements} 条语句`,
      },
      {
        // The seed runs LAST, after the migrations: `chars.hsk_level` is a
        // column the migration adds, and the seed is what fills it. The
        // wizard's per-dataset phases are imports; this is the step that
        // leaves every dataset at its expected count.
        id: 'seed',
        endpoint: '/api/init/seed',
        format: (d) => summarizeSeeds(d.seeds),
      },
    ];

    for (const phase of phases) {
      // Resume semantics: a phase already completed in a previous attempt
      // is skipped, not re-run.
      if (subSteps.find((s) => s.id === phase.id)?.status === 'done') continue;
      update(phase.id, { status: 'running' });
      try {
        const res = await fetch(phase.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: phase.body ? JSON.stringify(phase.body) : undefined,
        });
        let data: unknown;
        try {
          data = await res.json();
        } catch {
          // A non-JSON body (a 502 gateway page, a bare proxy error) must
          // not crash on res.json(); report the HTTP status instead — it
          // is what the operator can act on anyway.
          data = null;
        }
        const okShape = data as {
          ok?: boolean;
          error?: { code?: string; message?: string };
          data?: InitExecuteFormResult;
        } | null;
        if (!res.ok || !okShape?.ok) {
          const detail = okShape?.error?.code
            ? `${okShape.error.code}: ${okShape.error.message ?? '失败'}`
            : (okShape?.error?.message ?? `HTTP ${res.status}`);
          update(phase.id, { status: 'failed', detail });
          // The admin token is one-shot: ANY create_admin failure invalidates
          // the stored credentials as far as this page is concerned. (Since
          // the server now restores the token on INSERT failure the token
          // may technically still be live, but the page cannot tell — and
          // directing the user back to step 2 is always a safe, working
          // path. The old code only did this for token_expired, which left
          // the retry button playing a dead token for every other failure.)
          if (phase.id === 'create_admin') {
            setCredsExpired(true);
          }
          setErr(`${phase.id} 失败: ${detail}`);
          setBusy(false);
          return;
        }
        if (!okShape?.data) {
          // A 200 with an empty payload would crash the formatter — treat
          // it as a phase failure with a status-derived message.
          const detail = `HTTP ${res.status}: empty response body`;
          update(phase.id, { status: 'failed', detail });
          if (phase.id === 'create_admin') setCredsExpired(true);
          setErr(`${phase.id} 失败: ${detail}`);
          setBusy(false);
          return;
        }
        update(phase.id, {
          status: 'done',
          detail: phase.format(okShape.data as never),
        });
      } catch (e) {
        const detail = (e as Error).message;
        update(phase.id, { status: 'failed', detail });
        if (phase.id === 'create_admin') {
          setCredsExpired(true);
        }
        setErr(`${phase.id} 失败: ${detail}`);
        setBusy(false);
        return;
      }
    }

    // mark-complete
    update('mark_complete', { status: 'running' });
    try {
      const r = await fetch('/api/init/mark-complete', { method: 'POST' });
      const d = await r.json();
      if (!d.ok) {
        const detail = d.error?.code
          ? `${d.error.code}: ${d.error.message ?? '失败'}`
          : (d.error?.message ?? '失败');
        update('mark_complete', { status: 'failed', detail });
        setErr(`mark-complete ${detail}`);
        setBusy(false);
        return;
      }
      update('mark_complete', { status: 'done', detail: 'setup.completed=true,cookie 已同步' });
      // Clean up sessionStorage — token is consumed server-side.
      sessionStorage.removeItem(STORAGE_KEY);
      // Bounce to /init orchestrator — it sets cookie + shows locked card.
      router.push('/init');
    } catch (e) {
      update('mark_complete', { status: 'failed', detail: (e as Error).message });
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!creds) {
    return <div className="text-sm text-ink-soft">加载中…</div>;
  }

  const groups: { title: string; ids: SubStep['id'][] }[] = [
    // The displayed order matches the EXECUTED order (the phases array in
    // runPhases). A previous grouping showed `migrations`/`seed` under
    // 数据库结构 even though they run after the admin/activate phases,
    // which made the page lie about dependencies during a failure.
    { title: '数据库结构', ids: ['tables', 'app_config'] },
    {
      title: '数据导入',
      ids: ['poems', 'classics', 'sutras', 'chars', 'rare_chars', 'char_etymology'],
    },
    { title: '账号与激活', ids: ['create_admin', 'activate'] },
    { title: '迁移与数据补齐', ids: ['migrations', 'seed', 'mark_complete'] },
  ];

  function statusClass(s: SubStep['status']) {
    return s === 'done'
      ? 'border-green-300 bg-green-50'
      : s === 'failed'
        ? 'border-red-300 bg-red-50'
        : s === 'running'
          ? 'border-blue-300 bg-blue-50'
          : 'border-ink/15 bg-paper-soft';
  }

  function renderCard(s: SubStep) {
    return (
      <div
        key={s.id}
        className={`flex items-center gap-3 rounded-md border-2 p-3 ${statusClass(s.status)}`}
      >
        <div className="flex h-6 w-6 items-center justify-center">
          {s.status === 'done' && <Check className="h-5 w-5 text-green-700" />}
          {s.status === 'failed' && <X className="h-5 w-5 text-red-700" />}
          {s.status === 'running' && <Loader2 className="h-5 w-5 animate-spin text-blue-600" />}
          {s.status === 'idle' && <span className="h-2 w-2 rounded-full bg-ink/20" />}
        </div>
        <div className="flex-1">
          <div
            className={`text-sm font-medium ${
              s.status === 'done'
                ? 'text-green-900'
                : s.status === 'failed'
                  ? 'text-red-900'
                  : s.status === 'running'
                    ? 'text-blue-900'
                    : 'text-ink-soft'
            }`}
          >
            {s.label}
          </div>
          {s.detail && (
            <div
              className={`mt-0.5 text-xs ${s.status === 'failed' ? 'text-red-700' : 'text-ink-faint'}`}
            >
              {s.detail}
            </div>
          )}
        </div>
        <span
          className={`text-xs ${
            s.status === 'done'
              ? 'text-green-700'
              : s.status === 'failed'
                ? 'text-red-700'
                : s.status === 'running'
                  ? 'text-blue-600'
                  : 'text-ink-faint'
          }`}
        >
          {s.status === 'done' && '完成'}
          {s.status === 'failed' && '失败'}
          {s.status === 'running' && '进行中'}
          {s.status === 'idle' && '等待'}
        </span>
      </div>
    );
  }

  const allIdle = subSteps.every((s) => s.status === 'idle');
  const someFailed = subSteps.some((s) => s.status === 'failed');
  const allDone = subSteps.every((s) => s.status === 'done');

  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold text-ink">首次部署 — 第 3 步 / 共 3 步</h1>
      <p className="mb-2 text-sm text-ink-soft">
        点击下方按钮开始初始化。系统会依次执行以下步骤,每步状态实时显示。
        <br />
        创建管理员:<code className="rounded bg-ink/5 px-1">{creds.username}</code>
        {creds.email ? (
          <>
            {' '}
            (<code>{creds.email}</code>)
          </>
        ) : null}
      </p>
      <div className="mb-6 flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-800">
        <Check className="h-3.5 w-3.5 text-green-700" />
        <span>
          步骤 0 已完成 — 管理员凭证已在{' '}
          <code className="rounded bg-green-100 px-1">/init/admin</code> 提交时缓存到服务端,token
          有效期 10 分钟(create-admin 阶段会消耗它)。
        </span>
      </div>
      <InitHeader currentStep={2} />
      {err && (
        <div className="my-4 rounded-md border border-seal/30 bg-seal/5 p-3 text-sm text-seal">
          {err}
          {credsExpired && (
            <p className="mt-2">
              管理员信息已过期(仅在服务端内存保存 10 分钟)。
              <a href="/init/admin" className="ml-1 underline">
                返回第 2 步重新填写
              </a>
              ,再回到本页点「开始初始化」。
            </p>
          )}
        </div>
      )}
      <div className="space-y-4">
        {groups.map((g) => {
          const items = g.ids.map((id) => subSteps.find((s) => s.id === id)!).filter(Boolean);
          const completed = items.filter((s) => s.status === 'done').length;
          return (
            <StepGroup
              key={g.title}
              title={g.title}
              completedCount={completed}
              total={items.length}
            >
              {items.map(renderCard)}
            </StepGroup>
          );
        })}
      </div>
      <div className="mt-6 flex justify-center">
        {allIdle && (
          <button
            type="button"
            onClick={runPhases}
            disabled={busy}
            className="rounded-md bg-seal px-6 py-2 text-white hover:bg-seal/80 disabled:opacity-50"
          >
            开始初始化
          </button>
        )}
        {someFailed && !credsExpired && (
          <button
            type="button"
            onClick={runPhases}
            disabled={busy}
            className="rounded-md bg-amber-600 px-6 py-2 text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {busy ? '重试中…' : '重试失败步骤'}
          </button>
        )}
        {someFailed && credsExpired && (
          <a
            href="/init/admin"
            className="rounded-md bg-amber-600 px-6 py-2 text-white hover:bg-amber-700"
          >
            返回第 2 步重新填写管理员信息 →
          </a>
        )}
        {allDone && (
          <a
            href="/login"
            className="rounded-md bg-green-700 px-6 py-2 text-white hover:bg-green-800"
          >
            完成 — 前往登录 →
          </a>
        )}
      </div>
    </>
  );
}
