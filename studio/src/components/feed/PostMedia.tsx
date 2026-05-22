"use client";

import { useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { FeedMedia } from "@/types/feed";

export function PostMedia({ media, large = false }: { media: FeedMedia[]; large?: boolean }) {
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const current = media[index];
  const heightClass = large ? "h-[78vh] min-h-[620px]" : "h-[520px]";

  if (!current) {
    return <div className={`${heightClass} flex w-full items-center justify-center bg-slate-100 text-slate-400`}>No media available</div>;
  }

  const goPrev = () => setIndex((currentIndex) => (currentIndex === 0 ? media.length - 1 : currentIndex - 1));
  const goNext = () => setIndex((currentIndex) => (currentIndex === media.length - 1 ? 0 : currentIndex + 1));

  return (
    <div className={`relative ${heightClass} w-full overflow-hidden bg-black`}>
      {current.type === "video" ? (
        <video src={current.url} poster={current.thumbnailUrl || undefined} controls playsInline muted={muted} className="h-full w-full object-cover" />
      ) : (
        <img src={current.url} alt="Post media" className="h-full w-full object-cover" />
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/55 to-transparent" />

      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-8 text-white/90">
        <button type="button" onClick={goPrev} className="rounded-full p-1 hover:bg-white/15"><SkipBack className="h-7 w-7" /></button>
        <button type="button" className="rounded-full p-1 hover:bg-white/15"><Pause className="h-8 w-8" /></button>
        <button type="button" onClick={goNext} className="rounded-full p-1 hover:bg-white/15"><SkipForward className="h-7 w-7" /></button>
      </div>

      <button type="button" onClick={() => setMuted((value) => !value)} className="absolute bottom-6 right-6 text-white/90 hover:text-white">
        {muted ? <VolumeX className="h-8 w-8" /> : <Volume2 className="h-8 w-8" />}
      </button>

      {media.length > 1 && <div className="absolute right-5 top-5 rounded-full bg-black/55 px-3 py-1 text-sm text-white">{index + 1} / {media.length}</div>}
    </div>
  );
}
