import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import type { SessionUser } from "@/lib/auth";

const TOKEN_COOKIE_NAME = "token";

/**
 * Verifies the JWT cookie AND checks the session is still
 * active in Postgres (with Redis caching for speed).
 * Returns the user only if role === 'admin'.
 */
export async function requireAdmin(): Promise<SessionUser | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;

    if (!token) return null;

    const user = await verifySession(token);

    if (!user || user.role !== "admin") return null;

    return user;
}