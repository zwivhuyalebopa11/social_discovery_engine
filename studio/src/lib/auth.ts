import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "@/lib/db";
import { redis } from "@/lib/redis";

const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) throw new Error("Missing JWT_SECRET");

// ─── Types ────────────────────────────────────────────────────────────────────

export type SessionUser = {
  userId: string;
  email: string;
  role: string;
  sessionId: string; // ← added: links JWT to a DB session row
};

// ─── Password ─────────────────────────────────────────────────────────────────

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

// ─── Token ────────────────────────────────────────────────────────────────────

export function signToken(user: SessionUser) {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): SessionUser | null {
  try {
    return jwt.verify(token, JWT_SECRET) as SessionUser;
  } catch {
    return null;
  }
}

// ─── Session management ───────────────────────────────────────────────────────

/**
 * Creates a session row in Postgres and returns a signed JWT.
 * Call this in your login route instead of signToken() directly.
 */
export async function createSession(user: {
  id: string;
  email: string;
  role: string;
}): Promise<string> {
  const result = await db.query(
    `INSERT INTO user_sessions (user_id)
     VALUES ($1)
     RETURNING id`,
    [user.id]
  );

  const sessionId = result.rows[0].id;

  const payload: SessionUser = {
    userId: user.id,
    email: user.email,
    role: user.role,
    sessionId,
  };

  return signToken(payload);
}

/**
 * Verifies the JWT AND checks the session is still valid in the DB.
 * Uses Redis to cache the check for 60s to avoid a DB hit on every request.
 */
export async function verifySession(
  token: string
): Promise<SessionUser | null> {
  const user = verifyToken(token);
  if (!user?.sessionId) return null;

  const cacheKey = `session:valid:${user.sessionId}`;

  // Check Redis cache first
  try {
    const cached = await redis.get(cacheKey);
    if (cached === "0") return null; // explicitly revoked
    if (cached === "1") return user; // known good
  } catch {
    // Redis unavailable — fall through to DB check
  }

  // Check Postgres
  const result = await db.query(
    `SELECT revoked, expires_at
     FROM user_sessions
     WHERE id = $1`,
    [user.sessionId]
  );

  const session = result.rows[0];

  if (!session || session.revoked || new Date(session.expires_at) < new Date()) {
    // Cache the invalid state for 60s
    try { await redis.setex(cacheKey, 60, "0"); } catch { }
    return null;
  }

  // Cache the valid state for 60s
  try { await redis.setex(cacheKey, 60, "1"); } catch { }

  return user;
}

/**
 * Revokes a session immediately — use on logout or security events.
 */
export async function revokeSession(sessionId: string): Promise<void> {
  await db.query(
    `UPDATE user_sessions SET revoked = TRUE WHERE id = $1`,
    [sessionId]
  );

  // Immediately invalidate Redis cache
  try {
    await redis.setex(`session:valid:${sessionId}`, 60, "0");
  } catch { }
}

/**
 * Revokes ALL sessions for a user — use when password changes or compromise.
 */
export async function revokeAllSessions(userId: string): Promise<void> {
  await db.query(
    `UPDATE user_sessions SET revoked = TRUE WHERE user_id = $1`,
    [userId]
  );
}