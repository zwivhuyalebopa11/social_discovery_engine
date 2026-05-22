"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const perks = [
    "Access 12,400+ verified SA creators",
    "Filter by province, niche & platform",
    "Real-time engagement data",
    "POPIA-compliant data handling",
];

export default function RegisterPage() {
    const router = useRouter();
    const { toast } = useToast();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [focused, setFocused] = useState<string | null>(null);

    // Password strength
    const strength = (() => {
        if (password.length === 0) return 0;
        let s = 0;
        if (password.length >= 8) s++;
        if (/[A-Z]/.test(password)) s++;
        if (/[0-9]/.test(password)) s++;
        if (/[^A-Za-z0-9]/.test(password)) s++;
        return s;
    })();

    const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
    const strengthColor = ["", "bg-red-400", "bg-amber-400", "bg-blue-400", "bg-emerald-400"][strength];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!fullName || !email || !password) {
            toast({ variant: "destructive", title: "Missing fields", description: "Please fill in all fields." });
            return;
        }

        if (password.length < 8) {
            toast({ variant: "destructive", title: "Password too short", description: "Password must be at least 8 characters." });
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ fullName, email, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                toast({ variant: "destructive", title: "Registration failed", description: data.error ?? "Something went wrong." });
                return;
            }

            toast({ title: "Account created! 🎉", description: "Welcome to Simple Influence SA." });
            router.push("/");
        } catch (err) {
            toast({ variant: "destructive", title: "Network error", description: "Could not reach the server." });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex">

            {/* ── Left panel — branding ── */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex-col justify-between p-12 overflow-hidden">

                {/* Grid texture */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:3rem_3rem]" />

                {/* Glow orbs */}
                <div className="absolute top-1/3 -left-20 w-80 h-80 bg-primary/20 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />

                {/* Logo */}
                <div className="relative flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
                        <Sparkles className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-white font-bold text-xl tracking-tight">
                        Simple Influence
                    </span>
                </div>

                {/* Centre copy */}
                <div className="relative space-y-8">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white/70 font-medium backdrop-blur-sm">
                        🇿🇦 Built for Mzansi Marketers
                    </div>

                    <h2 className="text-4xl font-bold text-white leading-tight">
                        Start finding the<br />
                        <span className="bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">
                            perfect creators.
                        </span>
                    </h2>

                    {/* Perks list */}
                    <ul className="space-y-4">
                        {perks.map((perk) => (
                            <li key={perk} className="flex items-center gap-3">
                                <div className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <span className="text-slate-300 text-sm">{perk}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Footer */}
                <div className="relative text-xs text-slate-600">
                    © 2026 Simple Influence SA · POPIA Compliant
                </div>
            </div>

            {/* ── Right panel — form ── */}
            <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
                <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

                    {/* Mobile logo */}
                    <div className="flex lg:hidden items-center gap-3 mb-2">
                        <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center">
                            <Sparkles className="h-4 w-4 text-white" />
                        </div>
                        <span className="font-bold text-slate-900 text-lg tracking-tight">Simple Influence</span>
                    </div>

                    {/* Heading */}
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                            Create your account
                        </h1>
                        <p className="text-slate-500">
                            Free to start. No credit card required.
                        </p>
                    </div>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">

                        {/* Full name */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Full name</label>
                            <div className={cn(
                                "flex items-center rounded-2xl border bg-white px-4 transition-all duration-200",
                                focused === "name"
                                    ? "border-primary ring-4 ring-primary/10"
                                    : "border-slate-200"
                            )}>
                                <Input
                                    type="text"
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                    onFocus={() => setFocused("name")}
                                    onBlur={() => setFocused(null)}
                                    placeholder="Thabo Nkosi"
                                    autoComplete="name"
                                    className="border-none shadow-none bg-transparent focus-visible:ring-0 py-3 px-0"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Email address</label>
                            <div className={cn(
                                "flex items-center rounded-2xl border bg-white px-4 transition-all duration-200",
                                focused === "email"
                                    ? "border-primary ring-4 ring-primary/10"
                                    : "border-slate-200"
                            )}>
                                <Input
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    onFocus={() => setFocused("email")}
                                    onBlur={() => setFocused(null)}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    className="border-none shadow-none bg-transparent focus-visible:ring-0 py-3 px-0"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Password</label>
                            <div className={cn(
                                "flex items-center rounded-2xl border bg-white px-4 transition-all duration-200",
                                focused === "password"
                                    ? "border-primary ring-4 ring-primary/10"
                                    : "border-slate-200"
                            )}>
                                <Input
                                    type={showPass ? "text" : "password"}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    onFocus={() => setFocused("password")}
                                    onBlur={() => setFocused(null)}
                                    placeholder="Min. 8 characters"
                                    autoComplete="new-password"
                                    className="border-none shadow-none bg-transparent focus-visible:ring-0 py-3 px-0 flex-1"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPass(v => !v)}
                                    className="text-slate-400 hover:text-slate-600 transition-colors ml-2"
                                    tabIndex={-1}
                                >
                                    {showPass
                                        ? <EyeOff className="h-4 w-4" />
                                        : <Eye className="h-4 w-4" />}
                                </button>
                            </div>

                            {/* Password strength bar */}
                            {password.length > 0 && (
                                <div className="space-y-1.5 animate-in fade-in duration-200">
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4].map((level) => (
                                            <div
                                                key={level}
                                                className={cn(
                                                    "h-1 flex-1 rounded-full transition-all duration-300",
                                                    strength >= level ? strengthColor : "bg-slate-100"
                                                )}
                                            />
                                        ))}
                                    </div>
                                    <p className="text-xs text-slate-400">
                                        Password strength:{" "}
                                        <span className={cn(
                                            "font-medium",
                                            strength <= 1 && "text-red-500",
                                            strength === 2 && "text-amber-500",
                                            strength === 3 && "text-blue-500",
                                            strength === 4 && "text-emerald-500",
                                        )}>
                                            {strengthLabel}
                                        </span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Submit */}
                        <Button
                            type="submit"
                            disabled={loading}
                            className="w-full h-12 rounded-2xl font-semibold text-base mt-2 group"
                        >
                            {loading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <>
                                    Create account
                                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </Button>
                    </form>

                    {/* Divider */}
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-slate-100" />
                        </div>
                        <div className="relative flex justify-center">
                            <span className="bg-slate-50 px-4 text-xs text-slate-400">
                                Already have an account?
                            </span>
                        </div>
                    </div>

                    {/* Login link */}
                    <Link
                        href="/auth/login"
                        className="flex items-center justify-center w-full h-12 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold text-sm hover:border-primary hover:text-primary transition-colors"
                    >
                        Sign in instead
                    </Link>

                    {/* POPIA note */}
                    <p className="text-center text-xs text-slate-400">
                        By creating an account you agree to our{" "}
                        <a href="#" className="underline hover:text-primary">Creator Terms</a>
                        {" "}and{" "}
                        <a href="#" className="underline hover:text-primary">POPIA Policy</a>.
                    </p>
                </div>
            </div>
        </div>
    );
}