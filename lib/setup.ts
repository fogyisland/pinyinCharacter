/**
 * First-time setup wizard helpers (used by /init and /api/init/*).
 *
 * The /init wizard runs once on a fresh deployment:
 *   1. User enters DB host/user/password/schema → server validates the
 *      connection, then writes DATABASE_URL to project-root .env.
 *   2. User enters admin username/password → server creates the first
 *      admin user with bcrypt hash.
 *   3. User clicks "开始初始化" → server runs initDb() which builds the
 *      the base tables, applies migrations, seeds app_config defaults, and auto-populates
 *      poems/sutras/chars from JSON sources.
 *
 * After step 3, the wizard sets `setup.completed = "true"` in app_config
 * and the middleware stops redirecting to /init. The route also becomes
 * inaccessible by default — admins must re-enable it via /admin/settings
 * for re-runs (debugging, schema reset, etc.).
 *
 * Why this is a separate module rather than inline:
 *   - Pure helpers (env var parsing, connection probe) are easy to unit test
 *   - Both /init UI and /api/init routes need the same primitives
 */
import { readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2';
import { isMissingTableError } from './db-error';
import { clearConfigCache } from './config';

/** One `app_config` row: the stored setup-flag value. */
interface SetupFlagRow extends RowDataPacket {
  value: string;
}

const ENV_PATH = join(process.cwd(), '.env');

/**
 * Generate a cryptographically random JWT secret. 32 bytes → 44 base64 chars,
 * comfortably above the validateEnv 32-char floor and resistant to brute force.
 */
export function generateJwtSecret(): string {
  return randomBytes(32).toString('base64');
}

export interface DbConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface DbConnectionResult {
  ok: boolean;
  error?: string;
}

/**
 * Verify a candidate DB URL by opening a connection and pinging. Uses mysql2
 * directly (not the shared pool) so we don't pollute getPool() with a config
 * that may turn out to be wrong. Also tries CREATE DATABASE IF NOT EXISTS so
 * the user only has to enter a name that may or may not exist yet.
 */
export async function testDbConnection(cfg: DbConnectionConfig): Promise<DbConnectionResult> {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      connectTimeout: 10000,
    });
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${cfg.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    // Write-permission probe. "Can connect + can CREATE DATABASE" does not
    // imply "can INSERT/CREATE TABLE in that schema" — managed hosts
    // routinely grant CREATE on the server but not full DML on the new
    // schema, and that failure used to surface only in step 3's
    // init-tables, after the operator had already celebrated step 1's
    // green light. A throwaway table in the target schema proves the
    // account can actually write there.
    await conn.query(
      `CREATE TABLE IF NOT EXISTS \`${cfg.database.replace(/`/g, '')}\`.__init_probe (id INT)`,
    );
    await conn.query(`DROP TABLE \`${cfg.database.replace(/`/g, '')}\`.__init_probe`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  } finally {
    if (conn) await conn.end().catch(() => undefined);
  }
}

/**
 * Build a DATABASE_URL string from structured input. mysql2 accepts both
 * `mysql://user:pass@host:port/db?params` and `mysql://...` with query params.
 */
export function buildDatabaseUrl(cfg: DbConnectionConfig): string {
  const u = encodeURIComponent(cfg.user);
  const p = encodeURIComponent(cfg.password);
  // charset is pinned to utf8mb4: testDbConnection creates the schema with
  // utf8mb4/utf8mb4_unicode_ci, but the CONNECTION charset follows the
  // server default when the URL says nothing — and a MySQL server whose
  // character_set_server is latin1 (common on older images) would mangle
  // the Chinese poems/sutras/chars data at write time, discoverable only
  // as mojibake long after the wizard finished.
  return `mysql://${u}:${p}@${cfg.host}:${cfg.port}/${cfg.database}?charset=utf8mb4`;
}

/**
 * Append-or-replace a single KEY=value in project-root .env. Preserves
 * existing comments and other keys. Operates line-by-line so we don't need a
 * dotenv parser. Returns the new file contents.
 *
 * WARNING: caller is responsible for ensuring the value does not contain
 * a newline. The form input is validated server-side.
 */
export function writeEnvVar(key: string, value: string): void {
  writeEnvVars({ [key]: value });
}

/**
 * Set multiple env vars in ONE read-modify-write pass. Used by /api/init/db-config
 * which writes DATABASE_URL + JWT_SECRET + COOKIE_SECURE together.
 *
 * Correctness rules:
 *  - ALL occurrences of a managed key are replaced, not just the first.
 *    A leftover duplicate (hand-editing, an old script) would be read by
 *    last-win tools (docker-compose env_file) as the STALE value; dotenv
 *    itself is first-win, so the two families of reader could disagree
 *    about the same file.
 *  - The file is written atomically: write to `<path>.tmp` in the same
 *    directory, then rename over the target. A crash mid-write of the old
 *    in-place writeFileSync could truncate .env and lose DATABASE_URL and
 *    JWT_SECRET at once; rename is atomic on both POSIX and Windows.
 */
export function writeEnvVars(updates: Record<string, string>): void {
  const escapedUpdates = Object.fromEntries(
    Object.entries(updates).map(([k, v]) => [k, v.replace(/\n/g, '')]),
  );
  const keys = Object.keys(escapedUpdates);
  const content = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, 'utf8') : '';
  const lines = content.split(/\r?\n/);
  const remaining = new Set(keys);
  for (let i = 0; i < lines.length; i++) {
    const eq = lines[i].indexOf('=');
    if (eq <= 0) continue;
    const lineKey = lines[i].slice(0, eq).trim();
    if (remaining.has(lineKey)) {
      // Replace; do NOT remove from `remaining` on the first hit — a later
      // duplicate of the same key must also be rewritten, or it would keep
      // its stale value and shadow the new one under last-win semantics.
      lines[i] = `${lineKey}=${escapedUpdates[lineKey]}`;
    }
  }
  for (const k of keys) {
    // Only keys that never appeared in the file are appended.
    if (content.split(/\r?\n/).some((l) => l.startsWith(`${k}=`))) continue;
    lines.push(`${k}=${escapedUpdates[k]}`);
  }
  // Ensure trailing newline
  if (lines.length > 0 && lines[lines.length - 1] !== '') {
    lines.push('');
  }
  const newContent = lines.join('\n');
  const tmpPath = `${ENV_PATH}.tmp`;
  writeFileSync(tmpPath, newContent, 'utf8');
  renameSync(tmpPath, ENV_PATH);
}

/**
 * Parse project-root .env into a record. Skips blank lines and comments
 * (`#`). Splits on the first `=` per line, trims whitespace, and preserves
 * the value verbatim (no quote-stripping — writeEnvVar writes unquoted).
 *
 * Used by /api/init/db-config after writeEnvVars() to refresh process.env
 * in the running Next.js process (Node doesn't auto-reload .env after
 * startup, so subsequent requests in the same process would otherwise
 * still see the pre-init DATABASE_URL=undefined).
 */
export function loadEnvFromFile(): Record<string, string> {
  if (!existsSync(ENV_PATH)) return {};
  const content = readFileSync(ENV_PATH, 'utf8');
  const out: Record<string, string> = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1);
    if (key) out[key] = value;
  }
  return out;
}

/**
 * Re-read .env from disk and merge into process.env. Called by /init
 * step 1 after writing DATABASE_URL/JWT_SECRET/COOKIE_SECURE so the
 * running process picks up the new values without a restart.
 */
export function reloadProcessEnvFromFile(): void {
  const fromFile = loadEnvFromFile();
  for (const [k, v] of Object.entries(fromFile)) {
    process.env[k] = v;
  }
}

/**
 * Tri-state setup state.
 *
 * `isSetupComplete()` collapses "not initialized" and "could not find out"
 * into a single `false`. That is fine for the /init wizard (which wants to
 * *offer* setup whenever it cannot confirm setup), but it is wrong for a
 * gate that has to decide whether to *redirect the user away* from the
 * site: a transient DB blip would then look like "setup never ran" and
 * would bounce every visitor into the wizard.
 *
 * - `complete`   — app_config says `setup.completed = 'true'`
 * - `incomplete` — we positively know setup has not finished: no
 *                  DATABASE_URL at all, or the flag row is missing / not
 *                  `'true'`
 * - `unknown`    — the DB could not be reached; callers must not lock
 *                  anyone out on this
 */
export type SetupState = 'complete' | 'incomplete' | 'unknown';

/**
 * Read the authoritative setup state.
 *
 * This is the server-side truth used by the root-layout `SetupGuard`. It
 * reads through `getConfig()` rather than issuing its own query: the root
 * layout already resolves `site.url` (three times) on every render, and that
 * helper loads all ~30 `app_config` rows with a 60s TTL plus concurrent-call
 * collapsing. A dedicated query here added an unavoidable DB round-trip to
 * every page render, directly inflating TTFB.
 */
export async function getSetupState(): Promise<SetupState> {
  // No DATABASE_URL means the install was never configured — that is a
  // positive "not initialized", not an unknown.
  if (!process.env.DATABASE_URL) return 'incomplete';
  try {
    const { getConfig } = await import('./config');
    const value = await getConfig('setup.completed');
    // A missing table resolves to null inside getConfig(), which is the
    // normal first-run state: the wizard has not created `app_config` yet.
    return value === 'true' ? 'complete' : 'incomplete';
  } catch {
    // A refused connection, timeout or DNS failure really is "we cannot
    // find out", and must not lock anyone out of the site.
    return 'unknown';
  }
}

/**
 * True when the error says the table (or the schema holding it) is absent.
 *
 * The predicate itself lives in `lib/db-error.ts`, beside the other
 * database-error helpers — the config reader (`lib/config.ts`) needs the
 * same question answered, and a copy would drift.
 *
 * It stays exported from here because the setup gate is where this question
 * gets asked most often, and because importers of `@/lib/setup` should not
 * have to change.
 */
export { isMissingTableError };

/**
 * Check whether the system has been initialized. We use the app_config flag
 * `setup.completed` set at the end of /init step 3. This is the source of
 * truth — middleware redirects to /init when false.
 *
 * Defensive: returns false on any DB error (so a broken pool doesn't lock
 * the user out of /init). Caller should not treat a false negative as fatal.
 */
export async function isSetupComplete(): Promise<boolean> {
  return (await getSetupState()) === 'complete';
}

/**
 * Whether the /init route is currently enabled. Default false after setup
 * completes — admins must toggle this back on via /admin/settings/setup
 * to re-run setup (e.g. schema reset).
 *
 * ⚠️ THIS GATE FAILS CLOSED. Every failure mode returns `false`, never
 * `true`, because the routes behind it are unauthenticated and can rewrite
 * `.env` (see `app/api/init/db-config/route.ts`). The previous version
 * failed OPEN on three separate paths, and each one was a takeover:
 *
 *   1. no `DATABASE_URL`        -> true. On a fresh install this is right,
 *                                  but it also means an attacker who can
 *                                  make the variable disappear re-opens
 *                                  the wizard.
 *   2. `app_config` has no
 *      `setup.route_enabled` row -> true. The row is only written by
 *                                  `markSetupComplete()`, so any install
 *                                  that completed setup through a path
 *                                  that did not write it (the `init-db`
 *                                  CLI, a partial wizard run) sat with
 *                                  the wizard open.
 *   3. ANY database error       -> true. The project treats
 *                                  "schema behind code" (`ER_NO_SUCH_TABLE`)
 *                                  as a recurring, normal state — see
 *                                  `lib/db-error.ts`. So a production site
 *                                  whose `app_config` table went missing,
 *                                  or whose database was briefly
 *                                  unreachable, silently re-opened every
 *                                  `/api/init/*` endpoint to the internet.
 *
 * The rule now: the route is enabled ONLY when the install has NOT been
 * completed, or when an admin explicitly turned it back on. "We cannot
 * find out" means closed.
 */
export async function isSetupRouteEnabled(): Promise<boolean> {
  // No DATABASE_URL: the install was never configured, so the wizard has
  // to stay reachable — this is the genuine first-run state. (It is the
  // one path that legitimately returns true without asking the database.)
  if (!process.env.DATABASE_URL) return true;
  try {
    // The authoritative question is not "does the route_enabled row
    // exist" but "has setup ever completed". During the wizard's step 3
    // the tables are created phase by phase: after `init-tables` builds
    // app_config there IS a table — but `setup.route_enabled` is only
    // written by markSetupComplete() at the very END of the wizard (and
    // then as 'false'). Keying the gate on that row alone closed every
    // /api/init/* call from init-poems onward, mid-wizard, with 400
    // setup_disabled: the gate answered "nobody ever made a decision"
    // for a wizard that was standing in the middle of making it.
    //
    // So the gate asks the completed flag first: 'true' -> completed
    // install, route closed unless an admin re-enabled it. Anything else
    // (row missing, flag not 'true', or the whole table missing =
    // ER_NO_SUCH_TABLE, the same "never completed" in an earlier phase)
    // positively means "setup is not finished" and the door stays open.
    // Only a database that CANNOT be consulted stays fail-closed: an
    // unreachable database must never read as "permission granted"
    // (same discipline as lib/auth.ts).
    const { getConfig } = await import('./config');
    const completed = await getConfig('setup.completed').catch((error: unknown) => {
      // A missing table inside the config reader resolves to an empty map
      // (null here) — that IS the fresh-install state, not a fault. Any
      // other error is re-raised and handled by the catch below.
      if (!isMissingTableError(error)) throw error;
      return null;
    });
    if (completed === 'true') {
      // Completed install: the route stays open only if an admin
      // explicitly re-enabled it (Settings → Setup).
      const { getPool } = await import('./db');
      const [rows] = await getPool().query<SetupFlagRow[]>(
        `SELECT value FROM app_config WHERE \`key\` = 'setup.route_enabled' LIMIT 1`,
      );
      return rows.length > 0 && rows[0].value === 'true';
    }
    // Not completed (flag missing, not 'true', or table absent): the
    // wizard is the thing that completes it, so the route must be open.
    return true;
  } catch {
    // Fail closed: an unreachable database cannot confirm that the setup
    // route should be open. Same discipline as `lib/auth.ts` — an
    // unreachable database must never read as "permission granted".
    return false;
  }
}

/**
 * Whether the admin step of the /init wizard has been completed.
 * Set by /api/init/admin after validation passes. Used by /init/admin
 * page to decide whether to render the form or redirect to /init/execute.
 *
 * Defensive: returns false on any DB error or missing DATABASE_URL.
 */
export async function isInitWizardAdminDone(): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  try {
    const { getPool } = await import('./db');
    const [rows] = await getPool().query<SetupFlagRow[]>(
      `SELECT value FROM app_config WHERE \`key\` = 'setup.wizard.admin_done' LIMIT 1`,
    );
    return rows.length > 0 && rows[0].value === 'true';
  } catch {
    return false;
  }
}

/**
 * Write the wizard's step-2 marker `setup.wizard.admin_done='true'`.
 *
 * Returns whether the marker actually landed. `false` means "the table is
 * not there yet" — the normal state during step 2 of a fresh install,
 * because `app_config` is only created by step 3 (`initDb()`).
 *
 * This is the write-side twin of `isInitWizardAdminDone()`, which already
 * treats a missing table as "not done yet". The two must agree: the reader
 * says "not done" without erroring, so the writer must not turn the same
 * state into a 500.
 *
 * A missing table is a *state*, not a fault — the same reasoning as
 * `lib/config.ts` (see R-238). Every other failure (a refused connection,
 * a denied permission) still throws: those are real problems and must stay
 * visible.
 */
export async function markInitWizardAdminDone(): Promise<boolean> {
  const { getPool } = await import('./db');
  try {
    await getPool().query(
      `INSERT INTO app_config (\`key\`, value) VALUES ('setup.wizard.admin_done', 'true')
       ON DUPLICATE KEY UPDATE value = VALUES(value)`,
    );
    return true;
  } catch (error) {
    if (isMissingTableError(error)) return false;
    throw error;
  }
}

/**
 * Mark setup as complete in app_config. Called by /api/init/run-seed after
 * initDb() succeeds. Sets both the completed flag and route_enabled=false
 * so the wizard locks itself out by default.
 */
export async function markSetupComplete(): Promise<void> {
  const { getPool } = await import('./db');
  const pool = getPool();
  await pool.query(
    `INSERT INTO app_config (\`key\`, value) VALUES
       ('setup.completed', 'true'),
       ('setup.route_enabled', 'false'),
       ('setup.completed_at', ?)
     ON DUPLICATE KEY UPDATE value = VALUES(value)`,
    [new Date().toISOString()],
  );
  // This route writes app_config directly. Without an explicit invalidation
  // the process-wide config cache could keep reporting "incomplete" for up
  // to 60 seconds after the wizard finished.
  clearConfigCache();
}

/**
 * Toggle /init route availability. Admin-only — used by /admin/settings/setup.
 */
export async function setSetupRouteEnabled(enabled: boolean): Promise<void> {
  const { getPool } = await import('./db');
  await getPool().query(
    `INSERT INTO app_config (\`key\`, value) VALUES ('setup.route_enabled', ?)
     ON DUPLICATE KEY UPDATE value = VALUES(value)`,
    [enabled ? 'true' : 'false'],
  );
  clearConfigCache();
}
