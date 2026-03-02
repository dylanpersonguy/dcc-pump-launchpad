// Types for the DCC Pump Launchpad

export interface Token {
  id: string;
  tokenId: string;
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  totalSupply: string; // serialized bigint
  decimals: number;
  creatorAddress: string;
  launchTxId: string | null;
  status: "ACTIVE" | "GRADUATED" | "PAUSED";
  launchTimestamp: string;
  graduatedAt: string | null;
  metrics: TokenMetrics | null;
}

export interface TokenMetrics {
  currentPrice: number;
  marketCap: number;
  reserveBalance: number;
  circulatingSupply: string;
  holderCount: number;
  tradeCount: number;
  volume24h: number;
  priceChange24h: number;
}

export interface Trade {
  id: string;
  tokenId: string;
  trader: string;
  type: "BUY" | "SELL";
  dccAmount: string;
  tokenAmount: string;
  price: number;
  txId: string;
  blockHeight: number;
  timestamp: string;
}

export interface OHLCVBar {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PaginatedResponse<T> {
  tokens?: T[];
  trades?: T[];
  total: number;
  page: number;
  limit: number;
}

export interface LaunchFormData {
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  totalSupply: number;
}

export interface WalletState {
  address: string | null;
  publicKey: string | null;
  isConnected: boolean;
  balance: number;
}
