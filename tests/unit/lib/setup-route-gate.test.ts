import { describe, it, expect, vi, beforeEach } from 'vitest';

const queryMock = vi.fn();
const getConfigMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getPool: () => ({ query: queryMock }),
}));
vi.mock('@/lib/config', () => ({
  getConfig: (key: string) => getConfigMock(key),
}));

import { isSetupRouteEnabled } from '@/lib/setup';

beforeEach(() => {
  queryMock.mockReset();
  getConfigMock.mockReset();
  process.env.DATABASE_URL = 'mysql://test:test@localhost:3306/test';
});

/**
 * The /init route gate.
 *
 * Every route behind this gate is unauthenticated, and one of them
 * (`POST /api/init/db-config`) rewrites `.env` — including `JWT_SECRET`.
 *
 * The gate's ONE question is: "has setup ever completed?" — read from the
 * authoritative `setup.completed` flag (through the shared config reader,
 * so the answer comes from the same 60s-TTL cache the rest of the app
 * uses). A completed install keeps the route closed unless an admin
 * re-enabled it. An install that has NOT completed — flag missing, flag
 * not 'true', or the whole app_config table absent because init-tables
 * has not run yet — positively means "the wizard is the thing that
 * completes setup", and the route must stay OPEN through every phase of
 * the wizard.
 *
 * The previous version keyed on the `setup.route_enabled` ROW, which is
 * only written at the very end of the wizard — so from init-poems onward
 * (right after init-tables created the app_config table) every /api/init/*
 * call was answered 400 setup_disabled mid-wizard. And an earlier version
 * still failed CLOSED on ER_NO_SUCH_TABLE, which 400'd step 2 outright.
 *
 * Only a database that CANNOT be consulted stays fail-closed: "we cannot
 * check right now" is never "permission granted" (same discipline as
 * lib/auth.ts).
 */
describe('isSetupRouteEnabled — keyed on setup.completed, not on the route_enabled row', () => {
  it('is open before setup, when there is no DATABASE_URL at all', async () => {
    // The genuine first-run state: the wizard has to be reachable, and
    // its first step is the form that fills DATABASE_URL in.
    delete process.env.DATABASE_URL;
    expect(await isSetupRouteEnabled()).toBe(true);
    expect(getConfigMock).not.toHaveBeenCalled();
    expect(queryMock).not.toHaveBeenCalled();
  });

  it('is OPEN mid-wizard: flag missing (row absent, setup not finished)', async () => {
    // The state AFTER init-tables has created app_config but BEFORE
    // mark-complete writes setup.completed — exactly the window every
    // phase from init-poems to mark-complete runs in.
    getConfigMock.mockResolvedValueOnce(null);
    expect(await isSetupRouteEnabled()).toBe(true);
  });

  it('is OPEN mid-wizard: flag holds a value that is not "true"', async () => {
    // Anything that is not the literal "true" means setup has not been
    // proven complete. The wizard must still be reachable.
    getConfigMock.mockResolvedValueOnce('false');
    expect(await isSetupRouteEnabled()).toBe(true);
  });

  it('is OPEN when the whole app_config table is absent (step-2 window)', async () => {
    // Step 1 has written DATABASE_URL; init-tables has not run yet; the
    // config reader surfaces a missing table as "no value" (null). This
    // is the state /init/stash-admin and /init/admin run in.
    getConfigMock.mockResolvedValueOnce(null);
    expect(await isSetupRouteEnabled()).toBe(true);
  });

  it('is CLOSED on a completed install when the route_enabled row is absent', async () => {
    // The regression that mattered historically: an install that completed
    // setup through a path that did not write the row (the init-db CLI, a
    // partial wizard run) must NOT have the wizard open. The completed
    // flag is authoritative; the row only matters for re-enabling.
    getConfigMock.mockResolvedValueOnce('true');
    queryMock.mockResolvedValueOnce([[]]);
    expect(await isSetupRouteEnabled()).toBe(false);
  });

  it('is CLOSED on a completed install when the row says "false"', async () => {
    // The state markSetupComplete() leaves behind: the default for every
    // healthy production install.
    getConfigMock.mockResolvedValueOnce('true');
    queryMock.mockResolvedValueOnce([[{ value: 'false' }]]);
    expect(await isSetupRouteEnabled()).toBe(false);
  });

  it('is OPEN on a completed install when an admin re-enabled the route', async () => {
    // The one legitimate re-entry: Settings → Setup toggled it back on.
    getConfigMock.mockResolvedValueOnce('true');
    queryMock.mockResolvedValueOnce([[{ value: 'true' }]]);
    expect(await isSetupRouteEnabled()).toBe(true);
  });

  it('is CLOSED on a completed install when the row holds an unknown value', async () => {
    // A typo in the flag must not open the door.
    getConfigMock.mockResolvedValueOnce('true');
    queryMock.mockResolvedValueOnce([[{ value: 'TRUE' }]]);
    expect(await isSetupRouteEnabled()).toBe(false);
  });

  it('is CLOSED when the database cannot be reached', async () => {
    // An unreachable database cannot confirm that the route should be
    // open. Same discipline as `lib/auth.ts`: "we cannot check right now"
    // is never "permission granted".
    getConfigMock.mockRejectedValueOnce(new Error('pool gone'));
    expect(await isSetupRouteEnabled()).toBe(false);
  });
});
