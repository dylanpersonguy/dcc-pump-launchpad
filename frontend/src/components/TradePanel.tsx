"use client";
import { useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { dccWallet, buildBuyTx, buildSellTx } from "@/lib/wallet";
import { formatDCC } from "@/lib/format";
import toast from "react-hot-toast";
import clsx from "clsx";

interface Props {
  tokenId: string;
  tokenSymbol: string;
  currentPrice: number;
}

export default function TradePanel({ tokenId, tokenSymbol, currentPrice }: Props) {
  const { isConnected, balance, connect } = useWallet();
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [slippage, setSlippage] = useState(2); // %
  const [loading, setLoading] = useState(false);

  const bondingCurve = process.env.NEXT_PUBLIC_BONDING_CURVE || "";

  async function handleTrade() {
    if (!isConnected) {
      await connect();
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    setLoading(true);
    try {
      let txId: string;
      if (mode === "buy") {
        const dccAmount = Math.floor(numAmount * 1e8);
        const minTokens = Math.floor((dccAmount / currentPrice) * (1 - slippage / 100));
        const tx = buildBuyTx({ bondingCurveAddress: bondingCurve, tokenId, dccAmount, minTokensOut: minTokens });
        txId = await dccWallet.signAndBroadcast(tx);
      } else {
        const tokenAmount = Math.floor(numAmount * 1e8);
        const minDcc = Math.floor(tokenAmount * currentPrice * (1 - slippage / 100));
        const tx = buildSellTx({ bondingCurveAddress: bondingCurve, tokenId, tokenAmount, minDccOut: minDcc });
        txId = await dccWallet.signAndBroadcast(tx);
      }
      toast.success(`${mode === "buy" ? "Buy" : "Sell"} tx submitted: ${txId.slice(0, 8)}...`);
      setAmount("");
    } catch (err: any) {
      toast.error(err?.message || "Transaction failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-dcc-border bg-dcc-card p-5">
      {/* Mode toggle */}
      <div className="mb-4 flex rounded-lg bg-dcc-dark p-1">
        {(["buy", "sell"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={clsx(
              "flex-1 rounded-md py-2 text-sm font-semibold capitalize transition",
              mode === m
                ? m === "buy"
                  ? "bg-dcc-green text-white"
                  : "bg-dcc-red text-white"
                : "text-dcc-muted hover:text-dcc-text"
            )}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Amount input */}
      <div className="mb-3">
        <label className="mb-1 block text-xs text-dcc-muted">
          {mode === "buy" ? "DCC Amount" : `${tokenSymbol} Amount`}
        </label>
        <div className="flex items-center rounded-lg border border-dcc-border bg-dcc-dark px-3 py-2">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="flex-1 bg-transparent text-lg text-dcc-text outline-none"
          />
          <span className="text-sm text-dcc-muted">
            {mode === "buy" ? "DCC" : tokenSymbol}
          </span>
        </div>
        {isConnected && mode === "buy" && (
          <p className="mt-1 text-xs text-dcc-muted">
            Balance: {formatDCC(balance)} DCC
          </p>
        )}
      </div>

      {/* Slippage */}
      <div className="mb-4 flex items-center justify-between text-xs">
        <span className="text-dcc-muted">Slippage tolerance</span>
        <div className="flex gap-1">
          {[1, 2, 5].map((s) => (
            <button
              key={s}
              onClick={() => setSlippage(s)}
              className={clsx(
                "rounded px-2 py-0.5 transition",
                slippage === s
                  ? "bg-dcc-primary text-white"
                  : "bg-dcc-dark text-dcc-muted hover:text-dcc-text"
              )}
            >
              {s}%
            </button>
          ))}
        </div>
      </div>

      {/* Action button */}
      <button
        onClick={handleTrade}
        disabled={loading}
        className={clsx(
          "w-full rounded-lg py-3 text-sm font-bold text-white transition",
          mode === "buy"
            ? "bg-dcc-green hover:bg-dcc-green/80"
            : "bg-dcc-red hover:bg-dcc-red/80",
          loading && "opacity-50 cursor-not-allowed"
        )}
      >
        {!isConnected
          ? "Connect Wallet"
          : loading
          ? "Processing..."
          : mode === "buy"
          ? `Buy ${tokenSymbol}`
          : `Sell ${tokenSymbol}`}
      </button>

      {/* Price info */}
      <p className="mt-3 text-center text-xs text-dcc-muted">
        Current price: ~{(currentPrice / 1e8).toFixed(8)} DCC
      </p>
    </div>
  );
}
