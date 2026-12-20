import { createHash, randomBytes } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getPool } from './db';

export const RESET_TTL_MINUTES = 15;
export const TOKEN_MIN_LENGTH = 32;

export function generateResetToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashResetToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

export interface ResetRow {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  used_at: Date | null;
}

/** A row of `password_resets` as mysql2 returns it. */
interface PasswordResetRow extends RowDataPacket {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  used_at: Date | null;
}

/** The columns `findUserByUsername` selects. */
interface UserIdRow extends RowDataPacket {
  id: number;
}

export async function createResetRow(userId: number, rawToken: string): Promise<number> {
  const pool = getPool();
  const hash = hashResetToken(rawToken);
  // Invalidate any outstanding reset tokens for this user before issuing
  // the new one.
  //
  // Without this, a user who requested a reset twice held TWO
  // independently valid tokens. Each was individually single-use, but the
  // OLD one stayed usable for its full 15 minutes — so an attacker who
  // had obtained an earlier reset email (a leaked inbox, a shared
  // mailbox, a Referer leak) kept a working password-reset capability
  // long after the user had asked for a new one. Users rely on "I asked
  // for a new link" to cut off a compromised link; without this, that
  // did nothing.
  //
  // This mirrors `issueVerificationToken` in `lib/email-verification.ts`,
  // which has always enforced one live token per user.
  await pool.query(
    `UPDATE password_resets SET used_at = NOW()
     WHERE user_id = ? AND used_at IS NULL`,
    [userId],
  );
  const [res] = await pool.query<ResultSetHeader>(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [userId, hash, RESET_TTL_MINUTES],
  );
  return Number(res.insertId);
}

export async function findValidResetRow(rawToken: string): Promise<ResetRow | null> {
  const pool = getPool();
  const hash = hashResetToken(rawToken);
  const [rows] = await pool.query<PasswordResetRow[]>(
    `SELECT id, user_id, token_hash, expires_at, used_at
     FROM password_resets
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1`,
    [hash],
  );
  return rows.length > 0 ? rows[0] : null;
}

export async function markResetUsed(id: number): Promise<void> {
  const pool = getPool();
  await pool.query(`UPDATE password_resets SET used_at = NOW() WHERE id = ?`, [id]);
}

/**
 * Atomically claim a reset token. The SELECT and the conditional UPDATE run
 * in one transaction, so two concurrent requests with the same token cannot
 * both pass validation and then fight over the new password hash. The token
 * is consumed even if the subsequent password UPDATE fails — the safe side
 * of the race: the user simply requests a new link.
 */
export async function consumeResetToken(rawToken: string): Promise<ResetRow | null> {
  const pool = getPool();
  const hash = hashResetToken(rawToken);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<PasswordResetRow[]>(
      `SELECT id, user_id, token_hash, expires_at, used_at
         FROM password_resets
        WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
        ORDER BY id DESC LIMIT 1
        FOR UPDATE`,
      [hash],
    );
    if (rows.length === 0) {
      await connection.rollback();
      return null;
    }
    const row = rows[0];
    const [claimed] = await connection.query<ResultSetHeader>(
      `UPDATE password_resets SET used_at = NOW() WHERE id = ? AND used_at IS NULL`,
      [row.id],
    );
    if (claimed.affectedRows !== 1) {
      await connection.rollback();
      return null;
    }
    await connection.commit();
    return row;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function findUserByUsername(username: string): Promise<{ id: number } | null> {
  // v1: 表里没有 email 字段；SMTP mode 下需要把用户的真实 email 路径在 v2 加进 schema
  const pool = getPool();
  const [rows] = await pool.query<UserIdRow[]>(
    `SELECT id FROM users WHERE username = ? LIMIT 1`,
    [username],
  );
  if (rows.length === 0) return null;
  return { id: Number(rows[0].id) };
}
