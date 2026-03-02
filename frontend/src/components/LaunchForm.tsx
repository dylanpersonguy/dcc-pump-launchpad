"use client";
import { useState } from "react";
import { useWallet } from "@/hooks/useWallet";
import { dccWallet, buildLaunchTx } from "@/lib/wallet";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import type { LaunchFormData } from "@/types";

const FACTORY = process.env.NEXT_PUBLIC_TOKEN_FACTORY || "";
const LAUNCH_FEE = 1_00000000; // 1 DCC

export default function LaunchForm() {
  const router = useRouter();
  const { isConnected, connect, address } = useWallet();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<LaunchFormData>({
    name: "",
    symbol: "",
    description: "",
    imageUrl: "",
    totalSupply: 1_000_000,
  });

  const update = (field: keyof LaunchFormData, value: string | number) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  async function handleLaunch() {
    if (!isConnected) {
      await connect();
      return;
    }

    if (!form.name || !form.symbol) {
      toast.error("Name and symbol are required");
      return;
    }

    setLoading(true);
    try {
      const tx = buildLaunchTx({
        factoryAddress: FACTORY,
        name: form.name,
        symbol: form.symbol.toUpperCase(),
        description: form.description,
        imageUrl: form.imageUrl,
        totalSupply: form.totalSupply,
        fee: LAUNCH_FEE,
      });

      const txId = await dccWallet.signAndBroadcast(tx);
      toast.success(`Token launched! TX: ${txId.slice(0, 10)}...`);

      // Redirect to discover page — the indexer will pick it up
      setTimeout(() => router.push("/"), 2000);
    } catch (err: any) {
      toast.error(err?.message || "Launch failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg animate-fade-in">
      <h1 className="mb-2 text-2xl font-bold text-dcc-text">Launch a Token</h1>
      <p className="mb-6 text-sm text-dcc-muted">
        Deploy your token instantly on DecentralChain with automatic bonding curve
        liquidity. Cost: 1 DCC launch fee.
      </p>

      <div className="space-y-4 rounded-xl border border-dcc-border bg-dcc-card p-6">
        {/* Name */}
        <Field label="Token Name" maxLength={64}>
          <input
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="My Awesome Token"
            className="input-field"
          />
        </Field>

        {/* Symbol */}
        <Field label="Symbol" maxLength={10}>
          <input
            value={form.symbol}
            onChange={(e) => update("symbol", e.target.value.toUpperCase())}
            placeholder="MAT"
            className="input-field"
          />
        </Field>

        {/* Description */}
        <Field label="Description (optional)" maxLength={1000}>
          <textarea
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="What is this token about?"
            rows={3}
            className="input-field resize-none"
          />
        </Field>

        {/* Image URL */}
        <Field label="Image URL (optional)">
          <input
            value={form.imageUrl}
            onChange={(e) => update("imageUrl", e.target.value)}
            placeholder="https://example.com/logo.png"
            className="input-field"
          />
        </Field>

        {/* Total supply */}
        <Field label="Total Supply">
          <input
            type="number"
            value={form.totalSupply}
            onChange={(e) => update("totalSupply", parseInt(e.target.value) || 0)}
            min={1000}
            max={1_000_000_000}
            className="input-field"
          />
          <span className="mt-1 text-xs text-dcc-muted">Min 1,000 — Max 1,000,000,000</span>
        </Field>

        {/* Launch button */}
        <button
          onClick={handleLaunch}
          disabled={loading}
          className="mt-2 w-full rounded-lg bg-dcc-primary py-3 text-sm font-bold text-white transition hover:bg-dcc-secondary disabled:opacity-50"
        >
          {!isConnected ? "Connect Wallet to Launch" : loading ? "Launching..." : "Launch Token 🚀"}
        </button>

        <p className="text-center text-xs text-dcc-muted">
          100% of supply goes to the bonding curve. No presale. Fair launch.
        </p>
      </div>

      <style jsx>{`
        .input-field {
          @apply w-full rounded-lg border border-dcc-border bg-dcc-dark px-3 py-2 text-dcc-text outline-none focus:border-dcc-primary transition;
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  maxLength,
  children,
}: {
  label: string;
  maxLength?: number;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 flex items-center justify-between text-xs text-dcc-muted">
        {label}
        {maxLength && <span>max {maxLength}</span>}
      </label>
      {children}
    </div>
  );
}
