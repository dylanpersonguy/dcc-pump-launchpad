import axios, { AxiosInstance } from "axios";
import { config } from "../config";
import { logger } from "../utils/logger";

/**
 * Service to interact with the DecentralChain node REST API.
 * Based on Waves-compatible API endpoints.
 */
export class DCCNodeService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: config.dccNodeUrl,
      timeout: 30_000,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── Node health ──────────────────────────────────────────────────────────
  async getNodeStatus(): Promise<any> {
    const { data } = await this.client.get("/node/status");
    return data;
  }

  async getHeight(): Promise<number> {
    const { data } = await this.client.get("/blocks/height");
    return data.height;
  }

  // ── Addresses / balances ─────────────────────────────────────────────────
  async getBalance(address: string): Promise<number> {
    const { data } = await this.client.get(`/addresses/balance/${address}`);
    return data.balance;
  }

  async getAssetBalance(address: string, assetId: string): Promise<number> {
    const { data } = await this.client.get(
      `/assets/balance/${address}/${assetId}`
    );
    return data.balance;
  }

  // ── Data entries on a dApp ───────────────────────────────────────────────
  async getDataByKey(address: string, key: string): Promise<any> {
    try {
      const { data } = await this.client.get(
        `/addresses/data/${address}/${key}`
      );
      return data;
    } catch {
      return null;
    }
  }

  async getAllData(address: string): Promise<any[]> {
    const { data } = await this.client.get(`/addresses/data/${address}`);
    return data;
  }

  async getDataByPattern(address: string, pattern: string): Promise<any[]> {
    const { data } = await this.client.get(
      `/addresses/data/${address}?matches=${encodeURIComponent(pattern)}`
    );
    return data;
  }

  // ── Transactions ─────────────────────────────────────────────────────────
  async broadcastTx(signedTx: any): Promise<any> {
    const { data } = await this.client.post("/transactions/broadcast", signedTx);
    return data;
  }

  async getTxById(txId: string): Promise<any> {
    const { data } = await this.client.get(`/transactions/info/${txId}`);
    return data;
  }

  async getUnconfirmedTxs(): Promise<any[]> {
    const { data } = await this.client.get("/transactions/unconfirmed");
    return data;
  }

  // ── Asset info ───────────────────────────────────────────────────────────
  async getAssetInfo(assetId: string): Promise<any> {
    const { data } = await this.client.get(`/assets/details/${assetId}`);
    return data;
  }

  // ── Invoke script helper ─────────────────────────────────────────────────
  async invokeScript(signedInvokeTx: any): Promise<any> {
    return this.broadcastTx(signedInvokeTx);
  }

  // ── Wait for confirmation ────────────────────────────────────────────────
  async waitForTx(
    txId: string,
    timeoutMs: number = 60_000,
    pollMs: number = 3_000
  ): Promise<any> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        return await this.getTxById(txId);
      } catch {
        await new Promise((r) => setTimeout(r, pollMs));
      }
    }
    throw new Error(`Tx ${txId} not confirmed within ${timeoutMs}ms`);
  }
}

export const dccNode = new DCCNodeService();
