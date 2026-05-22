import { NextRequest, NextResponse } from "next/server";
import { verifyToken, revokeSession } from "@/lib/auth";

// POST /api/auth/logout
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;

    if (token) {
      // Decode the JWT to get the sessionId and revoke it in Postgres
      const user = verifyToken(token);
      if (user?.sessionId) {
        await revokeSession(user.sessionId);
      }
    }

    // Clear the cookie regardless
    const response = NextResponse.json({ success: true });

    response.cookies.set("token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0, // immediately expire
    });

    return response;
  } catch (err) {
    console.error("[Logout] Error:", err);
    return NextResponse.json(
      { error: "Logout failed." },
      { status: 500 }
    );
  }
}