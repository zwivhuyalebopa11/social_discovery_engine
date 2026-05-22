"use client";

import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FeedPost } from "@/types/feed";
import { FeedCard } from "@/components/feed/FeedCard";
import { FeedPostModal } from "@/components/feed/FeedPostModal";

export default function HomeSearch() {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [error, setError] = useState("");
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setError("");
    setPosts(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error || "Failed to execute search.");
      }

      const feedRes = await fetch(`/api/feed?q=${encodeURIComponent(query)}`);
      const feedData = await feedRes.json();
      setPosts(feedData.posts || []);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[1400px] mx-auto space-y-8 pb-12">
      <form onSubmit={handleSearch} className="flex relative w-full items-center space-x-2 max-w-4xl mx-auto">
        <div className="relative flex-1">
          <Search className="absolute left-6 top-[18px] h-5 w-5 text-slate-400" />
          <Input
            type="text"
            placeholder="Search for creators, niches, or keywords in SA..."
            className="pl-14 h-14 w-full text-base rounded-full border-slate-200 shadow-sm transition-all focus-visible:ring-offset-0 focus-visible:ring-1 focus-visible:ring-primary/50"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-14 rounded-full px-8 font-semibold shadow-md transition-all active:scale-95 bg-blue-600 hover:bg-blue-700"
          disabled={isLoading || !query.trim()}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Searching...
            </>
          ) : (
            "Search"
          )}
        </Button>
      </form>

      {error && (
        <div className="p-4 bg-red-50 text-red-600 border border-red-100 rounded-xl text-center max-w-4xl mx-auto">
          {error}
        </div>
      )}

      {posts && posts.length === 0 && (
        <div className="p-12 bg-slate-50/50 border border-slate-100 rounded-2xl text-center text-slate-500 max-w-4xl mx-auto">
          <p className="text-lg">No posts found for "{query}".</p>
          <p className="text-sm mt-2">Try a again in few minutes or search for a different niche, brand name, or keyword.</p>
        </div>
      )}

      {posts && posts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 text-left">
          {posts.map((post) => (
            <FeedCard key={post.id} post={post} onOpen={setSelectedPost} />
          ))}
        </div>
      )}

      {selectedPost && (
        <FeedPostModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  );
}
