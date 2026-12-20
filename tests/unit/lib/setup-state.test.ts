import { describe, it, expect, vi, beforeEach } from 'vitest';

const getConfigMock = vi.fn();
vi.mock('@/lib/config', () => ({
  getConfig: (...args: unknown[]) => getConfigMock(...args),
  clearConfigCache: vi.fn(),
}));

const queryMock = vi.fn();
vi.mock('@/lib/db', () => ({
  getPool: () => ({ query: queryMock }),
}));

import { getSetupState, isSetupComplete, isMissingTableError } from '@/lib/setup';

beforeEach(() => {
  getConfigMock.mockReset();
  queryMock.mockReset();
  process.env.DATABASE_URL = 'mysql://test:test@localhost:3306/test';
});

/**
 * The tri-state setup state.
 *
 * `isSetupComplete()` alone cannot drive a redirect: it collapses "setup
 * never ran" and "the database is unreachable" into the same `false`, and
 * a gate that redirects on `false` would bounce every visitor into the
 * wizard whenever the database blinks. `getSetupState()` keeps the three
 * cases apart. It now reads through the cached `getConfig()` helper instead
 * of issuing its own query on every render.
 */
describe('getSetupState', () => {
  it('is "incomplete" when DATABASE_URL is not set (the install was never configured)', async () => {
    delete process.env.DATABASE_URL;
    expect(await getSetupState()).toBe('incomplete');
    expect(getConfigMock).not.toHaveBeenCalled();
  });

  it('is "complete" when setup.completed = "true"', async () => {
    getConfigMock.mockResolvedValueOnce('true');
    expect(await getSetupState()).toBe('complete');
    expect(getConfigMock).toHaveBeenCalledWith('setup.completed');
  });

  it('is "incomplete" when the setup.completed row is missing', async () => {
    getConfigMock.mockResolvedValueOnce(null);
    expect(await getSetupState()).toBe('incomplete');
  });

  it('is "incomplete" when setup.completed is set to anything but "true"', async () => {
    getConfigMock.mockResolvedValueOnce('false');
    expect(await getSetupState()).toBe('incomplete');
  });

  it('is "incomplete" when app_config does not exist yet (getConfig resolves null)', async () => {
    // A missing table is a normal first-run state; lib/config translates it
    // into "no value" rather than throwing.
    getConfigMock.mockResolvedValueOnce(null);
    expect(await getSetupState()).toBe('incomplete');
  });

  it('is "unknown" when the database cannot be reached (never "incomplete")', async () => {
    getConfigMock.mockRejectedValueOnce(new Error('pool gone'));
    expect(await getSetupState()).toBe('unknown');
  });

  it('is "unknown" for a refused connection, not a missing table', async () => {
    getConfigMock.mockRejectedValueOnce(new Error('Access denied'));
    expect(await getSetupState()).toBe('unknown');
  });

  it('is "unknown" for a timeout, not a missing table', async () => {
    getConfigMock.mockRejectedValueOnce(new Error('ETIMEDOUT'));
    expect(await getSetupState()).toBe('unknown');
  });
});

describe('isMissingTableError', () => {
  it('recognises the missing-table error by code, errno or sqlState', () => {
    expect(isMissingTableError({ code: 'ER_NO_SUCH_TABLE' })).toBe(true);
    expect(isMissingTableError({ errno: 1146 })).toBe(true);
    expect(isMissingTableError({ sqlState: '42S02' })).toBe(true);
  });

  it('rejects everything else, including non-objects', () => {
    expect(isMissingTableError({ code: 'ECONNREFUSED' })).toBe(false);
    expect(isMissingTableError({ errno: 1045 })).toBe(false);
    expect(isMissingTableError(new Error('pool gone'))).toBe(false);
    expect(isMissingTableError(null)).toBe(false);
    expect(isMissingTableError(undefined)).toBe(false);
    expect(isMissingTableError('ER_NO_SUCH_TABLE')).toBe(false);
  });
});

describe('isSetupComplete', () => {
  it('is true only for the "complete" state', async () => {
    getConfigMock.mockResolvedValueOnce('true');
    expect(await isSetupComplete()).toBe(true);
  });

  it('is false for "incomplete"', async () => {
    getConfigMock.mockResolvedValueOnce(null);
    expect(await isSetupComplete()).toBe(false);
  });

  it('is false for "unknown" (unchanged defensive behaviour)', async () => {
    getConfigMock.mockRejectedValueOnce(new Error('pool gone'));
    expect(await isSetupComplete()).toBe(false);
  });

  it('is false when DATABASE_URL is unset', async () => {
    delete process.env.DATABASE_URL;
    expect(await isSetupComplete()).toBe(false);
  });
});
