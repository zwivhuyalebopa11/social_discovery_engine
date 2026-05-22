"use client";

import { useState } from "react";;
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function ConnectCreatorForm() {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState<
    "tiktok" | "instagram" | "x" | "youtube"
  >("tiktok");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim() || !handle.trim()) return;

    setLoading(true);

    try {
      const cleanHandle = handle.replace("@", "").trim().toLowerCase();
      const cleanName = name.trim();
      const creatorId = `${platform}_${cleanHandle}`;

      let profileUrl = "";
      if (platform === "tiktok") profileUrl = `https://www.tiktok.com/@${cleanHandle}`;
      else if (platform === "instagram") profileUrl = `https://www.instagram.com/${cleanHandle}/`;
      else if (platform === "x") profileUrl = `https://x.com/${cleanHandle}`;
      else if (platform === "youtube") profileUrl = `https://www.youtube.com/@${cleanHandle}`;

      // 1. Initialize creator record
      await createCreator({
        creatorId,
        name: cleanName,
        handle: cleanHandle,
        platform,
        profileUrl,
      });

      // 2. Trigger real-time scrape
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: profileUrl, creatorId }),
      });
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Failed to extract data");
      }

      toast({
        title: "Creator Connected!",
        description: `Successfully ingested ${result.count || 0} posts from ${cleanName}.`,
      });

      setName("");
      setHandle("");
    } catch (error: any) {
      console.error("Failed to connect creator:", error);
      toast({
        variant: "destructive",
        title: "Connection Failed",
        description: error.message || "Failed to scrape profile. Check the URL and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="creator-name">Creator Name</Label>
        <Input
          id="creator-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Lerato M"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="creator-handle">Handle (Username)</Label>
        <Input
          id="creator-handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="@username"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="creator-platform">Platform</Label>
        <Select
          value={platform}
          onValueChange={(value) =>
            setPlatform(value as "tiktok" | "instagram" | "x" | "youtube")
          }
        >
          <SelectTrigger id="creator-platform">
            <SelectValue placeholder="Select platform" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="tiktok">TikTok</SelectItem>
            <SelectItem value="instagram">Instagram</SelectItem>
            <SelectItem value="x">X</SelectItem>
            <SelectItem value="youtube">YouTube</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-semibold gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Scraping Profile...
          </>
        ) : (
          "Connect & Scrape Creator"
        )}
      </Button>
    </form>
  );
}
function createCreator(arg0: { creatorId: string; name: string; handle: string; platform: "tiktok" | "instagram" | "x" | "youtube"; profileUrl: string; }) {
  throw new Error("Function not implemented.");
}

