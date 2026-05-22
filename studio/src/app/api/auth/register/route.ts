import { NextRequest, NextResponse } from "next/server";
import { getUserByEmail, createUser } from "@/server/users";
import { hashPassword, createSession } from "@/lib/auth";


// POST /api/auth/register
// Body: { fullName: string, email: string, password: string }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fullName, email, password } = body;

    // ── Validate input ──
    if (!fullName || !email || !password) {
      return NextResponse.json(
        { error: "Full name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    // ── Check if email already exists ──
    const existing = await getUserByEmail(email);

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // ── Hash password and create user ──
    const passwordHash = await hashPassword(password);

    const user = await createUser({
      fullName,
      email,
      passwordHash,
    });

    // ── Create session (DB row + signed JWT) ──
    const token = await createSession({
      id: user.id,
      email: user.email,
      role: user.role,   // defaults to 'user' from your DB default
    });

    // ── Set httpOnly cookie ──
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (err) {
    console.error("[Register] Error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}