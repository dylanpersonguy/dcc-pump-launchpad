"use client";
import { useEffect, useState } from "react";
import TokenCard from "@/components/TokenCard";
import { fetchNewTokens, fetchTrending } from "@/lib/api";
import type { Token } from "@/types";
import Link from "next/link";
import clsx from "clsx";

type Tab = "new" | "trending";

export default function HomePage() {
  const [tab, setTab] = useState<Tab>("new");
  const [tokens, setTokens] = useState<Token[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fetcher = tab === "new" ? fetchNewTokens : fetchTrending;
    fetcher()
      .then((data) => {
        // trending returns metrics with nested token; normalize
        const normalized = data.map((item: any) => item.token ?? item);
        setTokens(normalized);
      })
      .catch(() => setTokens([]))
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div>
      {/* Hero */}
      <div className="mb-8 text-center">
        <h1 className="mb-2 text-4xl font-black text-dcc-text">
          Launch tokens <span className="text-dcc-primary">instantly</span>
        </h1>
        <p className="text-dcc-muted">
          Fair launch. Bonding curve liquidity. No presale. Powered by DecentralChain.
        </p>
        <Link
          href="/launch"
          className="mt-4 inline-block rounded-lg bg-dcc-primary px-8 py-3 font-semibold text-white transition hover:bg-dcc-secondary animate-pulse-glow"
        >
          Create a Token
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex items-center gap-4 border-b border-dcc-border pb-3">
        {(["new", "trending"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              "text-sm font-semibold capitalize transition",
              tab === t ? "text-dcc-primary" : "text-dcc-muted hover:text-dcc-text"
            )}
          >
            {t === "new" ? "🆕 New" : "🔥 Trending"}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-dcc-card" />
          ))}
        </div>
      ) : tokens.length === 0 ? (
        <div className="py-20 text-center text-dcc-muted">
          <p className="text-lg">No tokens yet.</p>
          <Link href="/launch" className="mt-2 inline-block text-dcc-primary hover:underline">
            Be the first to launch one!
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tokens.map((t) => (
            <TokenCard key={t.tokenId} token={t} />
          ))}
        </div>
      )}
    </div>
  );
}
