import { NextRequest, NextResponse } from "next/server";
import { getUserByEmail } from "@/server/users";
import { comparePassword, createSession } from "@/lib/auth";

// POST /api/auth/login
// Body: { email: string, password: string }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    // ── Validate input ──

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    // ── Look up user ──
    const user = await getUserByEmail(email);

    if (!user) {
      // Return the same message as wrong password — don't leak which is wrong
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // ── Verify password ──
    const valid = await comparePassword(password, user.password_hash);

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    // ── Create session (DB row + signed JWT) ──
    const token = await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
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
    console.error("[Login] Error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}