"use client";
import { create } from "zustand";
import type { WalletState } from "@/types";
import { dccWallet } from "@/lib/wallet";

interface WalletStore extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
  refreshBalance: () => Promise<void>;
}

export const useWallet = create<WalletStore>((set, get) => ({
  address: null,
  publicKey: null,
  isConnected: false,
  balance: 0,

  connect: async () => {
    try {
      const { address, publicKey } = await dccWallet.connect();
      const balance = await dccWallet.getBalance();
      set({ address, publicKey, isConnected: true, balance });
    } catch (err) {
      console.error("Wallet connect failed:", err);
      throw err;
    }
  },

  disconnect: () => {
    dccWallet.disconnect();
    set({ address: null, publicKey: null, isConnected: false, balance: 0 });
  },

  refreshBalance: async () => {
    if (!get().isConnected) return;
    const balance = await dccWallet.getBalance();
    set({ balance });
  },
}));
