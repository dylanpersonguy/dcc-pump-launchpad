import axios from "axios";
import type { Token, Trade, OHLCVBar, PaginatedResponse, LaunchFormData } from "@/types";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api",
  timeout: 15_000,
});

// ── Tokens ──────────────────────────────────────────────────────────────────
export async function fetchTokens(page = 1, limit = 20): Promise<PaginatedResponse<Token>> {
  const { data } = await api.get("/tokens", { params: { page, limit } });
  return data;
}

export async function fetchToken(tokenId: string): Promise<Token> {
  const { data } = await api.get(`/tokens/${tokenId}`);
  return data;
}

export async function fetchTrending(): Promise<Token[]> {
  const { data } = await api.get("/tokens/trending");
  return data;
}

export async function fetchNewTokens(): Promise<Token[]> {
  const { data } = await api.get("/tokens/new");
  return data;
}

// ── Trades ──────────────────────────────────────────────────────────────────
export async function fetchTrades(tokenId: string, page = 1): Promise<PaginatedResponse<Trade>> {
  const { data } = await api.get(`/trades/${tokenId}`, { params: { page } });
  return data;
}

export async function fetchChart(tokenId: string, hours = 24): Promise<OHLCVBar[]> {
  const { data } = await api.get(`/chart/${tokenId}`, { params: { hours } });
  return data;
}

// ── Launch ──────────────────────────────────────────────────────────────────
export async function submitLaunch(
  formData: LaunchFormData & { creatorAddress: string; launchTxId: string; tokenId: string }
): Promise<Token> {
  const { data } = await api.post("/launch", formData);
  return data.token;
}

export default api;
