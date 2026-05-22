import { Instagram, Youtube, Video } from "lucide-react";
import type { Platform } from "@/types/feed";

export function PlatformBadge({ platform }: { platform: Platform }) {
    const Icon = platform === "instagram" ? Instagram : platform === "youtube" ? Youtube : Video;

    return (
        <span className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold capitalize text-slate-700 shadow-sm ring-1 ring-slate-200">
            <Icon className={`h-4 w-4 ${platform === "youtube" ? "text-red-600" : ""}`} />
            {platform === "tiktok" ? "TikTok" : platform}
        </span>
    );
}