"use client";

import { SearchHero } from "@/components/search/SearchHero";
import { useState } from "react";
import AppNav from "@/components/nav/AppNav";

export default function Home() {
  const [searchResults, setSearchResults] = useState<any>(null);

  return (
    <div className="min-h-screen bg-background">
      <AppNav />
      <main className="container mx-auto px-4 pb-24 pt-8">
        <SearchHero onSearch={(results) => setSearchResults(results)} />
      </main>

      <footer className="border-t bg-white py-12">
        <div className="container mx-auto px-4 text-center space-y-4">
          <p className="text-slate-500 text-sm">
            © 2026 Simple Influence SA. Powered by Postgres, Redis, and real-time
            ingestion.
          </p>
          <div className="flex justify-center gap-8 text-xs font-medium text-slate-400">
            <a href="#" className="hover:text-primary">
              POPIA Compliance
            </a>
            <a href="#" className="hover:text-primary">
              Creator Terms
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}