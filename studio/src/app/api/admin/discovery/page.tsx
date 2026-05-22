"use client";

import { useEffect, useState } from "react";
import AppNav from "@/components/nav/AppNav";
import { SearchHero } from "@/components/search/SearchHero";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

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

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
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

function FailedSearchRow({
  item,
  onScrape,
  onResolve,
  scraping,
}: {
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
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium shrink-0",
            badge.className
          )}
        >
          {badge.label}
        </span>
        <span className="font-medium text-slate-800 truncate">{item.query}</span>
      </div>

      <div className="flex items-center gap-4 shrink-0 ml-4">
        <span className="text-xs text-slate-400 hidden sm:block">
          {item.search_count}× searched
        </span>
        <span className="text-xs text-slate-400 hidden md:block">
          {timeAgo(item.last_searched_at)}
        </span>

        <div className="flex gap-2">
          {item.status !== "resolved" && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              disabled={isScraping || item.status === "scraping"}
              onClick={() => onScrape(item.query)}
            >
              {isScraping ? (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              ) : (
                <Zap className="h-3 w-3 mr-1" />
              )}
              Scrape
            </Button>
          )}
          {item.status !== "resolved" && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-slate-400"
              onClick={() => onResolve(item.query)}
            >
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Resolve
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminDiscoveryPage() {
  const [failedSearches, setFailedSearches] = useState<FailedSearch[]>([]);
  const [scrapeJobs, setScrapeJobs] = useState<ScrapeJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrapingQuery, setScrapingQuery] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  // ── Fetch failed searches & scrape jobs ──
  const fetchData = async () => {
    try {
      const [fsRes, jobsRes] = await Promise.all([
        fetch("/api/admin/failed-searches"),
        fetch("/api/admin/scrape-jobs"),
      ]);

      if (fsRes.ok) {
        const json = await fsRes.json();
        setFailedSearches(json.data ?? []);
      }

      if (jobsRes.ok) {
        const json = await jobsRes.json();
        setScrapeJobs(json.data ?? []);
      }
    } catch (err) {
      console.error("Admin data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll every 15s so job statuses stay fresh
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  // ── Trigger scrape ──
  const handleScrape = async (query: string) => {
    setScrapingQuery(query);
    try {
      const res = await fetch("/api/admin/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (res.ok) {
        // Optimistically update UI
        setFailedSearches((prev) =>
          prev.map((fs) =>
            fs.query === query ? { ...fs, status: "scraping" } : fs
          )
        );
        // Refresh jobs panel
        setTimeout(fetchData, 1000);
      }
    } catch (err) {
      console.error("Scrape trigger error:", err);
    } finally {
      setScrapingQuery(null);
    }
  };

  // ── Resolve a failed search manually ──
  const handleResolve = async (query: string) => {
    try {
      await fetch("/api/admin/failed-searches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      setFailedSearches((prev) =>
        prev.map((fs) =>
          fs.query === query ? { ...fs, status: "resolved" } : fs
        )
      );
    } catch (err) {
      console.error("Resolve error:", err);
    }
  };

  // ── Stats ──
  const pending = failedSearches.filter((f) => f.status === "pending").length;
  const scraping = failedSearches.filter((f) => f.status === "scraping").length;
  const resolved = failedSearches.filter((f) => f.status === "resolved").length;
  const hotQueries = failedSearches.filter((f) => f.search_count >= 5 && f.status === "pending");

  return (
    <div className="min-h-screen bg-slate-50">
      <AppNav />

      <main className="container mx-auto px-4 pt-8 pb-24 space-y-8">

        {/* ── Header ── */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-widest mb-1">
              <Sparkles className="h-3.5 w-3.5" /> Admin
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Discovery Dashboard
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Monitor failed searches, trigger scrapes, and manage the discovery engine.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            label="Total Failed"
            value={failedSearches.length}
            icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
            color="bg-amber-50"
          />
          <StatCard
            label="Pending"
            value={pending}
            icon={<Clock className="h-5 w-5 text-slate-500" />}
            color="bg-slate-100"
          />
          <StatCard
            label="Scraping"
            value={scraping}
            icon={<Loader2 className="h-5 w-5 text-blue-600" />}
            color="bg-blue-50"
          />
          <StatCard
            label="Resolved"
            value={resolved}
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
            color="bg-emerald-50"
          />
        </div>


        {/* ── Two-column panels ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Left: Failed Searches */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Failed Searches
              </h2>
              <span className="text-xs text-slate-400">
                {failedSearches.length} total
              </span>
            </div>

            {/* Hot queries alert */}
            {hotQueries.length > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
                <Zap className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                <span>
                  <strong>{hotQueries.length} queries</strong> searched 5+ times —
                  these are prime auto-scrape candidates.
                </span>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
              </div>
            ) : failedSearches.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No failed searches yet. 🎉
              </div>
            ) : (
              <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
                {failedSearches.map((fs) => (
                  <FailedSearchRow
                    key={fs.id}
                    item={fs}
                    onScrape={handleScrape}
                    onResolve={handleResolve}
                    scraping={scrapingQuery}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right: Scrape Jobs */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                Scrape Queue
              </h2>
              <span className="text-xs text-slate-400">
                {scrapeJobs.length} jobs
              </span>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
              </div>
            ) : scrapeJobs.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No scrape jobs yet. Trigger one from the left panel.
              </div>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {scrapeJobs.map((job) => {
                  const badge = statusBadge[job.status] ?? statusBadge.queued;
                  return (
                    <div
                      key={job.id}
                      className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-100 bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">
                          {job.source_url}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {job.platform ?? "All platforms"} ·{" "}
                          {timeAgo(job.created_at)}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "ml-4 shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                          badge.className
                        )}
                      >
                        {job.status === "running" && (
                          <Loader2 className="h-3 w-3 animate-spin mr-1" />
                        )}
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