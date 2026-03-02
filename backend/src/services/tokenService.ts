import prisma from "../utils/prisma";
import redis from "../utils/redis";
import { dccNode } from "./dccNode";
import { config } from "../config";
import { logger } from "../utils/logger";
import { TokenStatus } from "@prisma/client";

const DECIMALS = 1e8;
const CACHE_TTL = 30; // seconds

export interface LaunchTokenInput {
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  totalSupply: number; // human-readable (without decimals)
  creatorAddress: string;
  launchTxId: string;
  tokenId: string;
}

export class TokenService {
  // ── Record a new token launch into the DB ───────────────────────────────
  async recordLaunch(input: LaunchTokenInput) {
    const token = await prisma.token.create({
      data: {
        tokenId: input.tokenId,
        name: input.name,
        symbol: input.symbol,
        description: input.description,
        imageUrl: input.imageUrl,
        totalSupply: BigInt(input.totalSupply) * BigInt(DECIMALS),
        creatorAddress: input.creatorAddress,
        launchTxId: input.launchTxId,
        status: "ACTIVE",
      },
    });

    // Initialize metrics row
    await prisma.tokenMetrics.create({
      data: {
        tokenId: input.tokenId,
        currentPrice: 0,
        marketCap: 0,
        reserveBalance: 0,
        circulatingSupply: BigInt(0),
        holderCount: 0,
        tradeCount: 0,
      },
    });

    // Invalidate cache
    await redis.del("tokens:new", "tokens:trending");

    return token;
  }

  // ── Get token by chain asset ID ─────────────────────────────────────────
  async getToken(tokenId: string) {
    const cacheKey = `token:${tokenId}`;
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const token = await prisma.token.findUnique({
      where: { tokenId },
      include: { metrics: true },
    });
    if (token) {
      await redis.set(cacheKey, JSON.stringify(token, bigIntReplacer), "EX", CACHE_TTL);
    }
    return token;
  }

  // ── List tokens (paginated) ─────────────────────────────────────────────
  async listTokens(page: number = 1, limit: number = 20, status?: TokenStatus) {
    const where = status ? { status } : {};
    const [tokens, total] = await Promise.all([
      prisma.token.findMany({
        where,
        include: { metrics: true },
        orderBy: { launchTimestamp: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.token.count({ where }),
    ]);
    return { tokens, total, page, limit };
  }

  // ── Trending tokens (by volume24h) ──────────────────────────────────────
  async getTrending(limit: number = 20) {
    const cacheKey = "tokens:trending";
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const metrics = await prisma.tokenMetrics.findMany({
      orderBy: { volume24h: "desc" },
      take: limit,
      include: { token: true },
    });

    await redis.set(cacheKey, JSON.stringify(metrics, bigIntReplacer), "EX", CACHE_TTL);
    return metrics;
  }

  // ── New tokens ──────────────────────────────────────────────────────────
  async getNew(limit: number = 20) {
    const cacheKey = "tokens:new";
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const tokens = await prisma.token.findMany({
      orderBy: { launchTimestamp: "desc" },
      take: limit,
      include: { metrics: true },
    });

    await redis.set(cacheKey, JSON.stringify(tokens, bigIntReplacer), "EX", CACHE_TTL);
    return tokens;
  }

  // ── Sync on-chain metrics for a single token ───────────────────────────
  async syncMetrics(tokenId: string) {
    try {
      const bc = config.bondingCurveAddress;
      const [reserveData, circData, tradeCountData] = await Promise.all([
        dccNode.getDataByKey(bc, `curve_${tokenId}_reserve`),
        dccNode.getDataByKey(bc, `curve_${tokenId}_circulating`),
        dccNode.getDataByKey(bc, `curve_${tokenId}_tradeCount`),
      ]);

      const reserve = reserveData?.value ?? 0;
      const circulating = circData?.value ?? 0;
      const tradeCount = tradeCountData?.value ?? 0;

      // Linear bonding curve price estimation
      const BASE_PRICE = 1000;
      const SLOPE = 1;
      const price = BASE_PRICE + SLOPE * (circulating / DECIMALS);
      const token = await prisma.token.findUnique({ where: { tokenId } });
      const totalSupply = token ? Number(token.totalSupply) : 0;
      const marketCap = (price * totalSupply) / DECIMALS;

      await prisma.tokenMetrics.upsert({
        where: { tokenId },
        update: {
          currentPrice: price / DECIMALS,
          marketCap: marketCap / DECIMALS,
          reserveBalance: reserve / DECIMALS,
          circulatingSupply: BigInt(circulating),
          tradeCount,
          lastUpdated: new Date(),
        },
        create: {
          tokenId,
          currentPrice: price / DECIMALS,
          marketCap: marketCap / DECIMALS,
          reserveBalance: reserve / DECIMALS,
          circulatingSupply: BigInt(circulating),
          tradeCount,
        },
      });

      await redis.del(`token:${tokenId}`);
      logger.debug(`Synced metrics for ${tokenId}`);
    } catch (err) {
      logger.error(`Failed to sync metrics for ${tokenId}`, err);
    }
  }

  // ── Sync all active tokens ──────────────────────────────────────────────
  async syncAllMetrics() {
    const tokens = await prisma.token.findMany({
      where: { status: "ACTIVE" },
      select: { tokenId: true },
    });
    await Promise.allSettled(tokens.map((t) => this.syncMetrics(t.tokenId)));
    await redis.del("tokens:trending", "tokens:new");
    logger.info(`Synced metrics for ${tokens.length} active tokens`);
  }
}

// BigInt serialization helper
function bigIntReplacer(_key: string, value: any) {
  return typeof value === "bigint" ? value.toString() : value;
}

export const tokenService = new TokenService();
