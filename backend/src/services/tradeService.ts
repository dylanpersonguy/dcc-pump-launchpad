import prisma from "../utils/prisma";
import redis from "../utils/redis";
import { logger } from "../utils/logger";
import { TradeType } from "@prisma/client";

export interface RecordTradeInput {
  tokenId: string;
  trader: string;
  type: TradeType;
  dccAmount: bigint;
  tokenAmount: bigint;
  price: number;
  txId: string;
  blockHeight: number;
}

export class TradeService {
  async recordTrade(input: RecordTradeInput) {
    const trade = await prisma.trade.create({ data: input });

    // Invalidate caches
    await redis.del(`token:${input.tokenId}`, "tokens:trending");

    return trade;
  }

  async getTradesForToken(
    tokenId: string,
    page: number = 1,
    limit: number = 50
  ) {
    const [trades, total] = await Promise.all([
      prisma.trade.findMany({
        where: { tokenId },
        orderBy: { timestamp: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.trade.count({ where: { tokenId } }),
    ]);
    return { trades, total, page, limit };
  }

  async getTradesForTrader(trader: string, page: number = 1, limit: number = 50) {
    const [trades, total] = await Promise.all([
      prisma.trade.findMany({
        where: { trader },
        orderBy: { timestamp: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { token: { select: { name: true, symbol: true } } },
      }),
      prisma.trade.count({ where: { trader } }),
    ]);
    return { trades, total, page, limit };
  }

  // Price history for charts (aggregated by hour)
  async getPriceHistory(tokenId: string, hours: number = 24) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    const trades = await prisma.trade.findMany({
      where: { tokenId, timestamp: { gte: since } },
      orderBy: { timestamp: "asc" },
      select: { price: true, timestamp: true, dccAmount: true, type: true },
    });

    // Group by hour
    const buckets: Record<string, { open: number; high: number; low: number; close: number; volume: number }> = {};
    for (const t of trades) {
      const hour = new Date(t.timestamp).toISOString().slice(0, 13);
      if (!buckets[hour]) {
        buckets[hour] = { open: t.price, high: t.price, low: t.price, close: t.price, volume: 0 };
      }
      const b = buckets[hour];
      b.high = Math.max(b.high, t.price);
      b.low = Math.min(b.low, t.price);
      b.close = t.price;
      b.volume += Number(t.dccAmount);
    }

    return Object.entries(buckets).map(([time, ohlcv]) => ({ time, ...ohlcv }));
  }
}

export const tradeService = new TradeService();
