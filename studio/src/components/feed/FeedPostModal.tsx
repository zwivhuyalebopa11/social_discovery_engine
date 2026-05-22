"use client";

import { X } from "lucide-react";
import type { FeedPost } from "@/types/feed";
import { PostMedia } from "./PostMedia";

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-full border border-slate-400 px-8 py-4 text-center"><p className="text-sm text-slate-600">{label}</p><strong className="text-lg text-slate-950">{value}</strong></div>;
}

function numberValue(value?: number | null) {
  return value === null || value === undefined ? "N/A" : value.toLocaleString();
}

export function FeedPostModal({ post, onClose }: { post: FeedPost; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="relative grid max-h-[94vh] w-full max-w-6xl grid-cols-1 overflow-y-auto bg-white shadow-2xl md:grid-cols-[1.05fr_0.95fr]">
        <button type="button" onClick={onClose} className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow"><X className="h-5 w-5" /></button>

        <PostMedia media={post.media} large />

        <section className="p-8 lg:p-10">
          <div className="flex justify-between text-sm text-slate-900">
            <span className="capitalize">{post.platform}</span>
            {post.date ? <span>{new Date(post.date).toLocaleDateString()}</span> : null}
          </div>

          <h2 className="mt-8 text-2xl font-bold text-slate-950 lg:text-3xl">{post.brandName}</h2>

          <div className="mt-8 flex items-center justify-between bg-slate-100 p-4">
            <div className="flex items-center gap-4">
              {post.creatorAvatarUrl ? <img src={post.creatorAvatarUrl} alt={post.creatorName} className="h-14 w-14 rounded-full object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-300 font-bold">{post.creatorName?.charAt(0) || "?"}</div>}
              <div><strong>{post.creatorName}</strong><p className="text-sm text-slate-700">{[post.creatorLocation, post.creatorNiche].filter(Boolean).join(" | ")}</p></div>
            </div>

            {post.profileUrl ? <a href={post.profileUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold underline">View Profile</a> : null}
          </div>

          <div className="mt-10 grid grid-cols-2 gap-8">
            <Metric label="Views" value={numberValue(post.views)} />
            <Metric label="Eng Rate" value={post.engagementRate !== null && post.engagementRate !== undefined ? `${post.engagementRate}%` : "N/A"} />
            <Metric label="Likes" value={numberValue(post.likes)} />
            <Metric label="Comments" value={numberValue(post.comments)} />
          </div>

          <div className="mt-12 flex items-center justify-between"><h3 className="font-semibold">AI Insights</h3><button className="rounded-full border px-4 py-1 text-sm">generate summary</button></div>

          <div className="mt-10"><h3 className="font-semibold">Caption Context</h3><p className="mt-3 leading-6 text-slate-800">“{post.caption || "No caption available"}”</p></div>

          {post.postUrl ? <a href={post.postUrl} target="_blank" rel="noreferrer" className="mt-5 inline-block text-sm font-semibold underline">Open original post</a> : null}

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2"><button className="rounded-full border border-slate-500 px-8 py-4 font-semibold underline">Invite to Campaign</button><button className="rounded-full border border-slate-500 px-8 py-4 font-semibold underline">Shortlist for Campaign</button></div>
        </section>
      </div>
    </div>
  );
}
