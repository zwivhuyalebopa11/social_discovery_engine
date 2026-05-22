"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Grid2X2, Search, User } from "lucide-react";

const tabs = [
    { href: "/", label: "Discover", icon: Search },
    { href: "/campaigns", label: "Campaigns", icon: Briefcase },
    { href: "/feed", label: "Feed", icon: Grid2X2 },
    { href: "/profile", label: "Profile", icon: User },
];

export default function AppNav() {
    const pathname = usePathname();

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
            <div className="mx-auto flex max-w-[1500px] items-center justify-between px-4 py-3 lg:px-8">
                <Link href="/" className="flex h-14 w-40 items-center justify-center border border-slate-200 text-3xl font-light leading-none tracking-wide text-slate-800">
                    <span>SIMPLE<br /><span className="text-2xl">INFLUENCE</span></span>
                </Link>

                <nav className="hidden items-center rounded-2xl bg-slate-50 p-1 shadow-sm md:flex">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

                        return (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition ${active ? "bg-blue-600 text-white shadow" : "text-slate-500 hover:bg-white hover:text-slate-900"
                                    }`}
                            >
                                <Icon className="h-4 w-4" />
                                {tab.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex items-center gap-4">
                    <span className="hidden rounded-xl border px-4 py-2 text-sm text-slate-500 sm:inline">Role: Marketer</span>
                    <Link href="/login" className="text-sm text-slate-600">Sign in</Link>
                    <Link href="/dashboard" className="rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white">Dashboard</Link>
                </div>
            </div>
        </header>
    );
}
