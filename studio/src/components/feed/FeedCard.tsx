"use client";

import { BarChart3, Eye } from "lucide-react";
import type { FeedPost } from "@/types/feed";
import { PostMedia } from "./PostMedia";
import { PlatformBadge } from "./PlatformBadge";

function shortNumber(value?: number | null) {
  if (value === null || value === undefined) return "N/A";
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function FeedCard({ post, onOpen }: { post: FeedPost; onOpen: (post: FeedPost) => void }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <button type="button" onClick={() => onOpen(post)} className="block w-full text-left">
        <div className="relative">
          <PostMedia media={post.media} />
          <div className="absolute left-4 top-4"><PlatformBadge platform={post.platform} /></div>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-4">
            <h3 className="line-clamp-1 text-lg font-semibold text-slate-900">{post.brandName}</h3>
            {post.date ? <span className="shrink-0 text-xs text-slate-400">{new Date(post.date).toLocaleDateString()}</span> : null}
          </div>

          <p className="line-clamp-2 min-h-[44px] text-sm leading-6 text-slate-500">“{post.caption || "No caption available"}”</p>

          <div className="grid grid-cols-2 border-y border-slate-100 py-3 text-sm text-slate-500">
            <span className="flex items-center gap-2"><Eye className="h-4 w-4 text-blue-500" /> {shortNumber(post.views)}</span>
            <span className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-blue-500" /> {post.engagementRate ?? "N/A"}% er</span>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500">
            {post.creatorAvatarUrl ? <img src={post.creatorAvatarUrl} alt={post.creatorName} className="h-8 w-8 rounded-full object-cover" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold">{post.creatorName?.charAt(0) || "?"}</div>}
            <span className="line-clamp-1">{post.creatorName}</span>
            {post.creatorLocation ? <span className="line-clamp-1">• {post.creatorLocation}</span> : null}
          </div>
        </div>
      </button>
    </article>
  );
}