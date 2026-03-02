"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { fetchToken, fetchChart, fetchTrades } from "@/lib/api";
import type { Token, Trade, OHLCVBar } from "@/types";
import PriceChart from "@/components/PriceChart";
import TradePanel from "@/components/TradePanel";
import GraduationProgress from "@/components/GraduationProgress";
import { formatDCC, formatMarketCap, shortenAddress, timeAgo, formatTokenAmount } from "@/lib/format";
import clsx from "clsx";

const GRADUATION_MC = 100_000; // DCC

export default function TokenPage() {
  const { id } = useParams<{ id: string }>();
  const [token, setToken] = useState<Token | null>(null);
  const [chart, setChart] = useState<OHLCVBar[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([fetchToken(id), fetchChart(id), fetchTrades(id)])
      .then(([t, c, tr]) => {
        setToken(t);
        setChart(c);
        setTrades(tr.trades || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-dcc-primary border-t-transparent" />
      </div>
    );
  }

  if (!token) {
    return <p className="py-20 text-center text-dcc-muted">Token not found.</p>;
  }

  const m = token.metrics;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        {token.imageUrl ? (
          <img src={token.imageUrl} alt={token.name} className="h-14 w-14 rounded-full object-cover" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-dcc-primary/20 text-2xl font-bold text-dcc-primary">
            {token.symbol[0]}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-dcc-text">{token.name}</h1>
          <p className="text-sm text-dcc-muted">${token.symbol}</p>
        </div>
        <span
          className={clsx(
            "rounded-full px-3 py-1 text-xs font-semibold",
            token.status === "GRADUATED"
              ? "bg-dcc-green/20 text-dcc-green"
              : "bg-dcc-primary/20 text-dcc-primary"
          )}
        >
          {token.status === "GRADUATED" ? "Graduated to DEX" : "Bonding Curve Active"}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Chart + info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Price" value={m ? `${(m.currentPrice).toFixed(8)} DCC` : "—"} />
            <Stat label="Market Cap" value={m ? `${formatMarketCap(m.marketCap)} DCC` : "—"} />
            <Stat label="Reserve" value={m ? `${formatMarketCap(m.reserveBalance)} DCC` : "—"} />
            <Stat label="Trades" value={String(m?.tradeCount ?? 0)} />
          </div>

          {/* Chart */}
          <PriceChart data={chart} />

          {/* Graduation progress */}
          {token.status === "ACTIVE" && m && (
            <GraduationProgress
              label="Graduation Progress (Market Cap)"
              current={m.marketCap}
              target={GRADUATION_MC}
            />
          )}

          {/* Description */}
          {token.description && (
            <div className="rounded-xl border border-dcc-border bg-dcc-card p-4">
              <h3 className="mb-2 text-sm font-semibold text-dcc-muted">About</h3>
              <p className="text-sm text-dcc-text">{token.description}</p>
            </div>
          )}

          {/* Recent trades */}
          <div className="rounded-xl border border-dcc-border bg-dcc-card p-4">
            <h3 className="mb-3 text-sm font-semibold text-dcc-muted">Recent Trades</h3>
            {trades.length === 0 ? (
              <p className="text-xs text-dcc-muted">No trades yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-dcc-muted">
                      <th className="pb-2">Type</th>
                      <th className="pb-2">DCC</th>
                      <th className="pb-2">Tokens</th>
                      <th className="pb-2">Trader</th>
                      <th className="pb-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.slice(0, 20).map((t) => (
                      <tr key={t.id} className="border-t border-dcc-border">
                        <td className={clsx("py-2 font-semibold", t.type === "BUY" ? "text-dcc-green" : "text-dcc-red")}>
                          {t.type}
                        </td>
                        <td className="py-2 text-dcc-text">{formatDCC(t.dccAmount)}</td>
                        <td className="py-2 text-dcc-text">{formatTokenAmount(t.tokenAmount)}</td>
                        <td className="py-2 text-dcc-muted">{shortenAddress(t.trader)}</td>
                        <td className="py-2 text-dcc-muted">{timeAgo(t.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Trade panel */}
        <div className="space-y-4">
          <TradePanel
            tokenId={token.tokenId}
            tokenSymbol={token.symbol}
            currentPrice={m?.currentPrice ?? 0}
          />
          {/* Token info card */}
          <div className="rounded-xl border border-dcc-border bg-dcc-card p-4 text-xs space-y-2">
            <InfoRow label="Token ID" value={shortenAddress(token.tokenId, 10)} />
            <InfoRow label="Creator" value={shortenAddress(token.creatorAddress)} />
            <InfoRow label="Total Supply" value={formatTokenAmount(token.totalSupply)} />
            <InfoRow label="Launched" value={timeAgo(token.launchTimestamp)} />
            <InfoRow label="Holders" value={String(m?.holderCount ?? 0)} />
            <InfoRow label="24h Volume" value={m ? `${formatMarketCap(m.volume24h)} DCC` : "—"} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-dcc-border bg-dcc-card p-3">
      <p className="text-xs text-dcc-muted">{label}</p>
      <p className="text-sm font-semibold text-dcc-text">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-dcc-muted">{label}</span>
      <span className="text-dcc-text font-mono">{value}</span>
    </div>
  );
}
