import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth";
import { getUserById } from "@/server/users";



// GET /api/auth/me
// Returns the currently logged-in user based on the session cookie.
// Use this on the frontend to check auth state on page load.
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const session = await verifySession(token);

    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const user = await getUserById(session.userId);

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("[Me] Error:", err);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}