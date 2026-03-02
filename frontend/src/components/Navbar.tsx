"use client";
import Link from "next/link";
import { useWallet } from "@/hooks/useWallet";
import { shortenAddress, formatDCC } from "@/lib/format";

export default function Navbar() {
  const { address, isConnected, balance, connect, disconnect } = useWallet();

  return (
    <nav className="sticky top-0 z-50 border-b border-dcc-border bg-dcc-dark/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 text-xl font-bold">
          <span className="rounded-lg bg-dcc-primary px-2 py-1 text-sm font-black text-white">
            DCC
          </span>
          <span className="text-dcc-text">Pump</span>
        </Link>

        {/* Nav links */}
        <div className="hidden items-center gap-6 md:flex">
          <Link href="/" className="text-dcc-muted hover:text-dcc-text transition">
            Discover
          </Link>
          <Link href="/launch" className="text-dcc-muted hover:text-dcc-text transition">
            Launch
          </Link>
        </div>

        {/* Wallet */}
        <div className="flex items-center gap-3">
          {isConnected ? (
            <>
              <span className="hidden text-sm text-dcc-muted md:inline">
                {formatDCC(balance)} DCC
              </span>
              <button
                onClick={disconnect}
                className="rounded-lg border border-dcc-border bg-dcc-card px-4 py-2 text-sm text-dcc-text hover:border-dcc-primary transition"
              >
                {shortenAddress(address || "")}
              </button>
            </>
          ) : (
            <button
              onClick={connect}
              className="rounded-lg bg-dcc-primary px-5 py-2 text-sm font-semibold text-white hover:bg-dcc-secondary transition"
            >
              Connect Wallet
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
