"use client";
import Link from "next/link";
import type { Token } from "@/types";
import { formatMarketCap, percentChange, timeAgo, shortenAddress } from "@/lib/format";
import clsx from "clsx";

interface Props {
  token: Token;
}

export default function TokenCard({ token }: Props) {
  const m = token.metrics;
  const change = m?.priceChange24h ?? 0;

  return (
    <Link
      href={`/token/${token.tokenId}`}
      className="group block rounded-xl border border-dcc-border bg-dcc-card p-4 transition hover:border-dcc-primary hover:shadow-lg hover:shadow-dcc-primary/10 animate-fade-in"
    >
      {/* Header */}
      <div className="mb-3 flex items-center gap-3">
        {token.imageUrl ? (
          <img
            src={token.imageUrl}
            alt={token.name}
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-dcc-primary/20 text-lg font-bold text-dcc-primary">
            {token.symbol[0]}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-dcc-text group-hover:text-dcc-primary transition">
            {token.name}
          </h3>
          <p className="text-xs text-dcc-muted">${token.symbol}</p>
        </div>
        <span
          className={clsx(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            token.status === "GRADUATED"
              ? "bg-dcc-green/20 text-dcc-green"
              : "bg-dcc-primary/20 text-dcc-primary"
          )}
        >
          {token.status === "GRADUATED" ? "DEX" : "Curve"}
        </span>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-dcc-muted">MCap</span>
          <p className="font-medium text-dcc-text">
            {m ? `${formatMarketCap(m.marketCap)} DCC` : "—"}
          </p>
        </div>
        <div className="text-right">
          <span className="text-dcc-muted">24h</span>
          <p
            className={clsx(
              "font-medium",
              change >= 0 ? "text-dcc-green" : "text-dcc-red"
            )}
          >
            {m ? percentChange(change) : "—"}
          </p>
        </div>
        <div>
          <span className="text-dcc-muted">Trades</span>
          <p className="font-medium text-dcc-text">{m?.tradeCount ?? 0}</p>
        </div>
        <div className="text-right">
          <span className="text-dcc-muted">Created</span>
          <p className="font-medium text-dcc-text">{timeAgo(token.launchTimestamp)}</p>
        </div>
      </div>

      {/* Creator */}
      <p className="mt-3 truncate text-xs text-dcc-muted">
        by {shortenAddress(token.creatorAddress)}
      </p>
    </Link>
  );
}
