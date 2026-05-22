"use client";

import { useEffect, useState, useRef } from "react";
import AppNav from "@/components/nav/AppNav";
import {
    Search, Loader2, Link as LinkIcon, MapPin, Sparkles, TrendingUp,
    BadgeCheck, Users, ChevronDown, BarChart3, AlertTriangle,
    CheckCircle2, Clock, RefreshCw, Zap,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAdminNotifications } from "@/hooks/useAdminNotifications";
import { useToast } from "@/hooks/use-toast";


// ─── Types ────────────────────────────────────────────────────────────────────

type FailedSearch = {
    id: string;
    query: string;
    search_count: number;
    status: "pending" | "scraping" | "resolved";
    last_searched_at: string;
    resolved_at: string | null;
};

type ScrapeJob = {
    id: string;
    source_url: string;
    platform: string | null;
    status: string;
    created_at: string;
};

type CreatorResult = {
    name: string;
    handle: string;
    platform: string;
    profileUrl: string;
    followerCount?: string;
    bio?: string;
    imageUrl?: string;
};

// ─── Quick filters — same list as SearchHero ──────────────────────────────────

const quickFilters = [
    { id: "location", label: "Location", icon: MapPin },
    { id: "niche", label: "Niche", icon: Sparkles },
    { id: "platform", label: "Platform", icon: TrendingUp },
    { id: "verified-only", label: "Verified Only", icon: BadgeCheck },
    { id: "audience-size", label: "Audience Size", icon: Users },
    { id: "engagement-rate", label: "Engagement Rate", icon: BarChart3 },
    { id: "content-types", label: "Content Types", icon: Users },
    { id: "age-range", label: "Age Range", icon: Users },
    { id: "gender-majority", label: "Gender Majority", icon: Users },
    { id: "language", label: "Language", icon: Users },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

const statusBadge: Record<string, { label: string; className: string }> = {
    pending: { label: "Pending", className: "bg-amber-100 text-amber-700" },
    scraping: { label: "Scraping", className: "bg-blue-100 text-blue-700" },
    resolved: { label: "Resolved", className: "bg-emerald-100 text-emerald-700" },
    queued: { label: "Queued", className: "bg-slate-100 text-slate-600" },
    running: { label: "Running", className: "bg-blue-100 text-blue-700" },
    completed: { label: "Done", className: "bg-emerald-100 text-emerald-700" },
    failed: { label: "Failed", className: "bg-red-100 text-red-700" },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, icon, color }: {
    label: string; value: number; icon: React.ReactNode; color: string;
}) {
    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
            <div className={cn("p-3 rounded-xl", color)}>{icon}</div>
            <div>
                <p className="text-2xl font-bold text-slate-800">{value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
        </div>
    );
}

function FailedSearchRow({ item, onScrape, onResolve, scraping }: {
    item: FailedSearch;
    onScrape: (q: string) => void;
    onResolve: (q: string) => void;
    scraping: string | null;
}) {
    const badge = statusBadge[item.status] ?? statusBadge.pending;
    const isScraping = scraping === item.query;
    return (
        <div className="flex items-center justify-between py-3 px-4 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
                <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shrink-0", badge.className)}>
                    {badge.label}
                </span>
                <span className="font-medium text-slate-800 truncate">{item.query}</span>
            </div>
            <div className="flex items-center gap-4 shrink-0 ml-4">
                <span className="text-xs text-slate-400 hidden sm:block">{item.search_count}× searched</span>
                <span className="text-xs text-slate-400 hidden md:block">{timeAgo(item.last_searched_at)}</span>
                <div className="flex gap-2">
                    {item.status !== "resolved" && (
                        <Button size="sm" variant="outline" className="h-7 text-xs"
                            disabled={isScraping || item.status === "scraping"}
                            onClick={() => onScrape(item.query)}>
                            {isScraping
                                ? <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                : <Zap className="h-3 w-3 mr-1" />}
                            Scrape
                        </Button>
                    )}
                    {item.status !== "resolved" && (
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-slate-400"
                            onClick={() => onResolve(item.query)}>
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Resolve
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}

function CreatorCard({ creator }: { creator: CreatorResult }) {
    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
            {creator.imageUrl ? (
                <img src={creator.imageUrl} alt={creator.name}
                    className="h-12 w-12 rounded-full object-cover shrink-0 border border-slate-100" />
            ) : (
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Users className="h-5 w-5 text-primary" />
                </div>
            )}
            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-800 truncate">{creator.name}</p>
                    <span className="shrink-0 text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        {creator.platform}
                    </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">@{creator.handle}</p>
                {creator.followerCount && (
                    <p className="text-xs text-slate-400 mt-1">{creator.followerCount} followers</p>
                )}
                {creator.bio && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{creator.bio}</p>
                )}
            </div>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminDiscoveryPage() {
    const { toast } = useToast();


    // ── Search state (own copy — SearchHero.tsx is untouched) ──
    const [query, setQuery] = useState("");
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<CreatorResult[]>([]);
    const [hasSearched, setHasSearched] = useState(false);
    const [activeQuickFilters, setActiveQuickFilters] = useState<string[]>(["location"]);
    const [openQuickMenu, setOpenQuickMenu] = useState<string | null>(null);
    const [selectedPlatform, setSelectedPlatform] = useState("");
    const [selectedNiche, setSelectedNiche] = useState("");
    const [selectedAudienceSize, setSelectedAudienceSize] = useState("");
    const [selectedEngagementRate, setSelectedEngagementRate] = useState("");
    const [selectedContentTypes, setSelectedContentTypes] = useState<string[]>([]);
    const filtersRef = useRef<HTMLDivElement>(null);

    // ── Admin panel state ──
    const [failedSearches, setFailedSearches] = useState<FailedSearch[]>([]);
    const [scrapeJobs, setScrapeJobs] = useState<ScrapeJob[]>([]);
    const [adminLoading, setAdminLoading] = useState(true);
    const [scrapingQuery, setScrapingQuery] = useState<string | null>(null);

    // ── Close filter menus on outside click ──
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (filtersRef.current && !filtersRef.current.contains(e.target as Node))
                setOpenQuickMenu(null);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // ── Fetch admin data (polls every 15s) ──
    const fetchAdminData = async () => {
        try {
            const [fsRes, jobsRes] = await Promise.all([
                fetch("/api/admin/failed-searches"),
                fetch("/api/admin/scrape-jobs"),
            ]);
            if (fsRes.ok) setFailedSearches((await fsRes.json()).data ?? []);
            if (jobsRes.ok) setScrapeJobs((await jobsRes.json()).data ?? []);
        } catch (err) {
            console.error("Admin data fetch error:", err);
        } finally {
            setAdminLoading(false);
        }
    };
    
    useAdminNotifications({ onNotification: fetchAdminData });

    useEffect(() => {
        fetchAdminData();
        const interval = setInterval(fetchAdminData, 15000);
        return () => clearInterval(interval);
    }, []);

    // ── Helpers ──
    const isUrl = (str: string) => {
        try { const u = new URL(str); return u.protocol === "http:" || u.protocol === "https:"; }
        catch { return false; }
    };

    const toggleQuickFilter = (id: string) =>
        setActiveQuickFilters(prev => prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]);

    const toggleContentType = (type: string) =>
        setSelectedContentTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);

    // ── Search ──
    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        setIsSearching(true);
        setHasSearched(true);
        try {
            const res = await fetch("/api/search", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    query,
                    filters: {
                        platform: selectedPlatform, niche: selectedNiche,
                        audienceSize: selectedAudienceSize, engagementRate: selectedEngagementRate
                    },
                }),
            });
            const result = await res.json();
            if (!res.ok) throw new Error(result.error || "Search failed");
            setSearchResults(result?.data ?? result ?? []);
        } catch (err: any) {
            toast({ variant: "destructive", title: "Search Error", description: err.message });
        } finally {
            setIsSearching(false);
        }
    };

    // ── Admin actions ──
    const handleScrape = async (q: string) => {
        setScrapingQuery(q);
        try {
            const res = await fetch("/api/admin/scrape", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ query: q }),
            });
            if (res.ok) {
                setFailedSearches(prev => prev.map(fs => fs.query === q ? { ...fs, status: "scraping" } : fs));
                toast({ title: "Scrape queued", description: `"${q}" has been queued.` });
                setTimeout(fetchAdminData, 1500);
            }
        } catch {
            toast({ variant: "destructive", title: "Scrape failed", description: "Could not queue scrape job." });
        } finally {
            setScrapingQuery(null);
        }
    };

    const handleResolve = async (q: string) => {
        await fetch("/api/admin/failed-searches", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: q }),
        });
        setFailedSearches(prev => prev.map(fs => fs.query === q ? { ...fs, status: "resolved" } : fs));
    };

    // ── Derived stats ──
    const pending = failedSearches.filter(f => f.status === "pending").length;
    const scraping = failedSearches.filter(f => f.status === "scraping").length;
    const resolved = failedSearches.filter(f => f.status === "resolved").length;
    const hotQueries = failedSearches.filter(f => f.search_count >= 5 && f.status === "pending");

    const placeholderText = isUrl(query)
        ? "Paste profile link to scrape directly..."
        : "Search creators by name, niche, or keyword...";

    return (
        <div className="min-h-screen bg-slate-50">
            <AppNav />

            <main className="container mx-auto px-4 pb-24 space-y-10">

                {/* ── Hero Search Section ── */}
                <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white py-16 md:py-20">
                    <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)] opacity-40" />

                    <div className="relative mx-auto max-w-5xl px-4">

                        {/* Admin badge */}
                        <div className="mb-6 flex justify-center">
                            <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-700">
                                <BadgeCheck className="h-4 w-4" />
                                Admin · Discovery Engine
                            </div>
                        </div>

                        {/* Title */}
                        <div className="mb-6 text-center">
                            <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
                                Search &amp;{" "}
                                <span className="bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                                    Scrape Creators
                                </span>
                            </h1>
                        </div>

                        <p className="mx-auto mb-10 max-w-2xl text-center text-lg text-slate-600">
                            Preview live database results. If coverage is weak, trigger a scrape directly from here to populate missing data.
                        </p>

                        {/* Search bar */}
                        <form onSubmit={handleSearch} className="mx-auto mb-8 max-w-3xl">
                            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/50 transition-all focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
                                <div className="pl-4 text-slate-400">
                                    {isUrl(query) ? <LinkIcon className="h-5 w-5 text-primary" /> : <Search className="h-5 w-5" />}
                                </div>
                                <Input
                                    value={query}
                                    onChange={e => setQuery(e.target.value)}
                                    placeholder={placeholderText}
                                    className="flex-1 border-none bg-transparent text-base shadow-none focus-visible:ring-0 md:text-lg"
                                />
                                <button type="submit" disabled={isSearching}
                                    className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-all hover:bg-primary/90 disabled:opacity-50">
                                    {isSearching
                                        ? <Loader2 className="h-5 w-5 animate-spin" />
                                        : <><Search className="h-4 w-4" /><span>Search</span></>}
                                </button>
                            </div>
                        </form>

                        {/* Quick filters */}
                        <div ref={filtersRef} className="mb-8">
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <span className="text-sm font-medium text-slate-500">Quick Filters:</span>
                                {quickFilters.map(filter => {
                                    const Icon = filter.icon;
                                    const isActive = activeQuickFilters.includes(filter.id);
                                    return (
                                        <div key={filter.id} className="relative">
                                            <button type="button"
                                                onClick={() => { toggleQuickFilter(filter.id); setOpenQuickMenu(openQuickMenu === filter.id ? null : filter.id); }}
                                                className={cn(
                                                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all",
                                                    isActive ? "border-primary bg-primary text-white" : "border-slate-200 bg-white text-slate-700 hover:border-primary hover:text-primary"
                                                )}>
                                                <Icon className="h-4 w-4" />
                                                <span>{filter.label}</span>
                                                <ChevronDown className={cn("h-4 w-4 transition-transform", openQuickMenu === filter.id && "rotate-180")} />
                                            </button>

                                            {filter.id === "platform" && openQuickMenu === "platform" && (
                                                <div className="absolute left-0 top-14 z-10 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Platform</label>
                                                    <select value={selectedPlatform} onChange={e => setSelectedPlatform(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Platform</option>
                                                        <option value="instagram">Instagram</option>
                                                        <option value="tiktok">TikTok</option>
                                                        <option value="youtube">YouTube</option>
                                                        <option value="x">X / Twitter</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "niche" && openQuickMenu === "niche" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Niche</label>
                                                    <select value={selectedNiche} onChange={e => setSelectedNiche(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Niche</option>
                                                        <option value="fashion">Fashion</option>
                                                        <option value="beauty">Beauty</option>
                                                        <option value="food">Food</option>
                                                        <option value="travel">Travel</option>
                                                        <option value="fitness">Fitness</option>
                                                        <option value="tech">Tech</option>
                                                        <option value="lifestyle">Lifestyle</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "audience-size" && openQuickMenu === "audience-size" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Audience Size</label>
                                                    <select value={selectedAudienceSize} onChange={e => setSelectedAudienceSize(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Audience Size</option>
                                                        <option value="10k-50k">10k–50k</option>
                                                        <option value="50k-100k">50k–100k</option>
                                                        <option value="100k-500k">100k–500k</option>
                                                        <option value="500k-1m">500k–1m</option>
                                                        <option value="1m+">1m+</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "engagement-rate" && openQuickMenu === "engagement-rate" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Engagement Rate</label>
                                                    <select value={selectedEngagementRate} onChange={e => setSelectedEngagementRate(e.target.value)}
                                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Engagement Rate</option>
                                                        <option value="1-3">1% – 3%</option>
                                                        <option value="3-5">3% – 5%</option>
                                                        <option value="5-10">5% – 10%</option>
                                                        <option value="10-20">10% – 20%</option>
                                                        <option value="20+">20%+</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "content-types" && openQuickMenu === "content-types" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Content Types</label>
                                                    <div className="flex flex-wrap gap-2">
                                                        {["Reels", "Stories", "Posts", "Videos", "Shorts", "Podcasts", "Blogs"].map(type => (
                                                            <button key={type} type="button" onClick={() => toggleContentType(type)}
                                                                className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-all",
                                                                    selectedContentTypes.includes(type)
                                                                        ? "border-primary bg-primary text-white"
                                                                        : "border-slate-200 bg-white text-slate-700 hover:border-primary hover:text-primary"
                                                                )}>{type}</button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {filter.id === "location" && openQuickMenu === "location" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Province</label>
                                                    <select className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm">
                                                        <option>All South Africa</option>
                                                        <option>Gauteng</option>
                                                        <option>Western Cape</option>
                                                        <option>KwaZulu-Natal</option>
                                                        <option>Eastern Cape</option>
                                                        <option>Limpopo</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "verified-only" && openQuickMenu === "verified-only" && (
                                                <div className="absolute left-0 top-14 z-10 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Verified Creators Only</label>
                                                    <p className="text-xs text-slate-500">Only show creators verified by Simple Influence.</p>
                                                </div>
                                            )}

                                            {filter.id === "gender-majority" && openQuickMenu === "gender-majority" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Gender</label>
                                                    <select className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Gender</option>
                                                        <option value="male">Male</option>
                                                        <option value="female">Female</option>
                                                        <option value="other">Other</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "age-range" && openQuickMenu === "age-range" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Age Range</label>
                                                    <select className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Age Range</option>
                                                        <option value="13-17">13–17</option>
                                                        <option value="18-24">18–24</option>
                                                        <option value="25-34">25–34</option>
                                                        <option value="35-44">35–44</option>
                                                        <option value="45+">45+</option>
                                                    </select>
                                                </div>
                                            )}

                                            {filter.id === "language" && openQuickMenu === "language" && (
                                                <div className="absolute left-0 top-14 z-10 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
                                                    <label className="mb-2 block text-sm font-medium text-slate-700">Select Language</label>
                                                    <select className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                                                        <option value="">Choose Language</option>
                                                        <option value="english">English</option>
                                                        <option value="zulu">Zulu</option>
                                                        <option value="xhosa">Xhosa</option>
                                                        <option value="afrikaans">Afrikaans</option>
                                                        <option value="sotho">Sotho</option>
                                                        <option value="tswana">Tswana</option>
                                                        <option value="venda">Venda</option>
                                                        <option value="tsonga">Tsonga</option>
                                                        <option value="ndebele">Ndebele</option>
                                                        <option value="swati">Swati</option>
                                                    </select>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Search results preview */}
                        {hasSearched && (
                            <div className="mt-2">
                                {isSearching ? (
                                    <div className="flex items-center justify-center py-12 text-slate-400">
                                        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Searching database...
                                    </div>
                                ) : searchResults.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {searchResults.map((creator, i) => (
                                            <CreatorCard key={i} creator={creator} />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-amber-100 bg-amber-50 px-6 py-8 text-center space-y-3">
                                        <AlertTriangle className="h-8 w-8 text-amber-400 mx-auto" />
                                        <p className="font-semibold text-slate-800">No results for &quot;{query}&quot;</p>
                                        <p className="text-sm text-slate-500">This query has been logged as a failed search.</p>
                                        <Button size="sm" onClick={() => handleScrape(query)} disabled={!!scrapingQuery} className="mt-2">
                                            {scrapingQuery === query
                                                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Queuing...</>
                                                : <><Zap className="h-4 w-4 mr-2" />Scrape This Query</>}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                {/* ── Stat Cards ── */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatCard label="Total Failed" value={failedSearches.length} icon={<AlertTriangle className="h-5 w-5 text-amber-600" />} color="bg-amber-50" />
                    <StatCard label="Pending" value={pending} icon={<Clock className="h-5 w-5 text-slate-500" />} color="bg-slate-100" />
                    <StatCard label="Scraping" value={scraping} icon={<Loader2 className="h-5 w-5 text-blue-600" />} color="bg-blue-50" />
                    <StatCard label="Resolved" value={resolved} icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} color="bg-emerald-50" />
                </div>

                {/* ── Two-column admin panels ── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Failed Searches */}
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                                <AlertTriangle className="h-4 w-4 text-amber-500" /> Failed Searches
                            </h2>
                            <Button variant="ghost" size="sm" onClick={fetchAdminData} disabled={adminLoading}>
                                <RefreshCw className={cn("h-4 w-4", adminLoading && "animate-spin")} />
                            </Button>
                        </div>

                        {hotQueries.length > 0 && (
                            <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
                                <Zap className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                                <span><strong>{hotQueries.length} queries</strong> searched 5+ times — prime auto-scrape candidates.</span>
                            </div>
                        )}

                        {adminLoading ? (
                            <div className="flex items-center justify-center py-12 text-slate-400">
                                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
                            </div>
                        ) : failedSearches.length === 0 ? (
                            <div className="text-center py-12 text-slate-400 text-sm">No failed searches yet. 🎉</div>
                        ) : (
                            <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
                                {failedSearches.map(fs => (
                                    <FailedSearchRow key={fs.id} item={fs}
                                        onScrape={handleScrape} onResolve={handleResolve} scraping={scrapingQuery} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Scrape Queue */}
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                                <Zap className="h-4 w-4 text-primary" /> Scrape Queue
                            </h2>
                            <span className="text-xs text-slate-400">{scrapeJobs.length} jobs</span>
                        </div>

                        {adminLoading ? (
                            <div className="flex items-center justify-center py-12 text-slate-400">
                                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
                            </div>
                        ) : scrapeJobs.length === 0 ? (
                            <div className="text-center py-12 text-slate-400 text-sm">
                                No scrape jobs yet. Trigger one from the failed searches panel above.
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                                {scrapeJobs.map(job => {
                                    const badge = statusBadge[job.status] ?? statusBadge.queued;
                                    return (
                                        <div key={job.id} className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-100 bg-slate-50">
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-slate-700 truncate">{job.source_url}</p>
                                                <p className="text-xs text-slate-400 mt-0.5">{job.platform ?? "All platforms"} · {timeAgo(job.created_at)}</p>
                                            </div>
                                            <span className={cn("ml-4 shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", badge.className)}>
                                                {job.status === "running" && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                                                {badge.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}