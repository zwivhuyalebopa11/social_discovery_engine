export type loginInput = {
    email: string;
    password: string;
};

export type registerInput = {
    name: string;
    email: string;
    password: string;
    role: "marketer" | "creator";
};

export type AuthUser = {
    userId: string;
    name: string;
    email: string;
    role: "marketer" | "creator";
    avatarUrl?: string | null;
};

export type AuthResponse = {
    success: boolean;
    user?: AuthUser;
    token?: string;
    error?: string;
};

export async function register(input: registerInput): Promise<AuthResponse> {
    const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
    });

    const result = await response.json();

    if (!response.ok) {
        return {
            success: false,
            error: result.error || "Sign up failed",
        };
    }

    return result;
}

export async function signIn(input: loginInput): Promise<AuthResponse> {
    const response = await fetch("/api/auth/signin", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
    });

    const result = await response.json();

    if (!response.ok) {
        return {
            success: false,
            error: result.error || "Sign in failed",
        };
    }

    return result;
}

export async function signOut(): Promise<{ success: boolean }> {
    const response = await fetch("/api/auth/signout", {
        method: "POST",
    });

    if (!response.ok) {
        return { success: false };
    }

    return { success: true };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
    const response = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
    });

    if (!response.ok) {
        return null;
    }

    const result = await response.json();
    return result.user || null;
}