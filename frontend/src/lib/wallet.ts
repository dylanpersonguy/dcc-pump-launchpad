/**
 * DecentralChain wallet integration helper.
 *
 * In production this would interface with the DCC Keeper browser extension
 * or the DCCGUI embedded wallet. This module provides the abstraction layer.
 */

declare global {
  interface Window {
    // DCC Keeper extension injects this (Waves Keeper compatible)
    WavesKeeper?: {
      initialPromise: Promise<any>;
      publicState: () => Promise<{
        account: { address: string; publicKey: string; balance: { available: string } };
        network: { code: string };
      }>;
      signAndPublishTransaction: (tx: any) => Promise<string>;
      signTransaction: (tx: any) => Promise<string>;
    };
  }
}

export interface WalletAPI {
  connect(): Promise<{ address: string; publicKey: string }>;
  disconnect(): void;
  getBalance(): Promise<number>;
  signAndBroadcast(tx: any): Promise<string>;
}

class DCCWallet implements WalletAPI {
  private keeper() {
    if (!window.WavesKeeper) {
      throw new Error("DCC Keeper extension not found. Please install it.");
    }
    return window.WavesKeeper;
  }

  async connect() {
    const keeper = this.keeper();
    await keeper.initialPromise;
    const state = await keeper.publicState();
    return {
      address: state.account.address,
      publicKey: state.account.publicKey,
    };
  }

  disconnect() {
    // Keeper doesn't have explicit disconnect — clear local state only
  }

  async getBalance(): Promise<number> {
    const state = await this.keeper().publicState();
    return parseInt(state.account.balance.available, 10);
  }

  async signAndBroadcast(tx: any): Promise<string> {
    const result = await this.keeper().signAndPublishTransaction(tx);
    // result is stringified JSON; parse to get id
    const parsed = typeof result === "string" ? JSON.parse(result) : result;
    return parsed.id;
  }
}

export const dccWallet = new DCCWallet();

// ── Transaction builders ────────────────────────────────────────────────────

const CHAIN_ID = process.env.NEXT_PUBLIC_DCC_CHAIN_ID || "D";

export function buildLaunchTx(params: {
  factoryAddress: string;
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  totalSupply: number;
  fee: number;
}) {
  return {
    type: 16, // InvokeScript
    data: {
      dApp: params.factoryAddress,
      call: {
        function: "launchToken",
        args: [
          { type: "string", value: params.name },
          { type: "string", value: params.symbol },
          { type: "string", value: params.description },
          { type: "string", value: params.imageUrl },
          { type: "integer", value: params.totalSupply * 1e8 },
        ],
      },
      payment: [{ assetId: null, amount: params.fee }],
      fee: { tokens: "0.05", assetId: null },
      chainId: CHAIN_ID.charCodeAt(0),
    },
  };
}

export function buildBuyTx(params: {
  bondingCurveAddress: string;
  tokenId: string;
  dccAmount: number;
  minTokensOut: number;
}) {
  return {
    type: 16,
    data: {
      dApp: params.bondingCurveAddress,
      call: {
        function: "buyTokens",
        args: [
          { type: "string", value: params.tokenId },
          { type: "integer", value: params.minTokensOut },
        ],
      },
      payment: [{ assetId: null, amount: params.dccAmount }],
      fee: { tokens: "0.05", assetId: null },
      chainId: CHAIN_ID.charCodeAt(0),
    },
  };
}

export function buildSellTx(params: {
  bondingCurveAddress: string;
  tokenId: string;
  tokenAmount: number;
  minDccOut: number;
}) {
  return {
    type: 16,
    data: {
      dApp: params.bondingCurveAddress,
      call: {
        function: "sellTokens",
        args: [
          { type: "string", value: params.tokenId },
          { type: "integer", value: params.minDccOut },
        ],
      },
      payment: [{ assetId: params.tokenId, amount: params.tokenAmount }],
      fee: { tokens: "0.05", assetId: null },
      chainId: CHAIN_ID.charCodeAt(0),
    },
  };
}
