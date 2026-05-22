"use client";

import { useEffect, useState } from "react";
import type { FeedPost } from "@/types/feed";
import AppNav from "@/components/nav/AppNav";
import { FeedCard } from "./FeedCard";
import { FeedPostModal } from "./FeedPostModal";

export function FeedPage() {
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadPosts(searchQuery = "") {
    setLoading(true);

    try {
      const res = await fetch(`/api/feed?q=${encodeURIComponent(searchQuery)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setPosts(data.posts || []);
    } catch (error) {
      console.error("Failed to load feed:", error);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  return (
    <main className="min-h-screen bg-slate-50">
      <AppNav />

      <section className="mx-auto max-w-[1500px] px-4 py-8 lg:px-8">
        <div className="mb-8 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <form
            className="flex flex-col gap-3 md:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              loadPosts(query);
            }}
          >
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search posts, creators, brands..."
              className="min-h-14 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-5 text-sm outline-none focus:border-blue-500 focus:bg-white"
            />

            <button
              type="submit"
              className="min-h-14 rounded-2xl bg-blue-600 px-8 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <p className="rounded-2xl border bg-white p-6 text-slate-500">Loading posts...</p>
        ) : posts.length === 0 ? (
          <p className="rounded-2xl border bg-white p-6 text-slate-500">No posts found yet. Run a creator search first, then come back to Feed.</p>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-4">
            {posts.map((post) => (
              <FeedCard key={post.id} post={post} onOpen={setSelectedPost} />
            ))}
          </div>
        )}
      </section>

      {selectedPost && (
        <FeedPostModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </main>
  );
}
