import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import cron from "node-cron";

// BigInt JSON serialization support
(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

import { config } from "./config";
import { logger } from "./utils/logger";
import { errorHandler } from "./middleware/errorHandler";
import tokenRoutes from "./routes/tokens";
import tradeRoutes from "./routes/trades";
import { indexerService } from "./services/indexerService";
import { tokenService } from "./services/tokenService";
import redis from "./utils/redis";

const app = express();

// ── Global middleware ─────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => res.json({ status: "ok", uptime: process.uptime() }));

// ── API routes ────────────────────────────────────────────────────────────────
app.use("/api", tokenRoutes);
app.use("/api", tradeRoutes);

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
async function main() {
  await redis.connect();

  app.listen(config.port, () => {
    logger.info(`DCC Pump Backend running on :${config.port} (${config.nodeEnv})`);
  });

  // Start blockchain indexer
  if (config.tokenFactoryAddress && config.bondingCurveAddress) {
    indexerService.start();
  } else {
    logger.warn("Contract addresses not configured — indexer disabled.");
  }

  // Periodic metrics sync every 30 seconds
  cron.schedule("*/30 * * * * *", () => {
    tokenService.syncAllMetrics();
  });
}

main().catch((err) => {
  logger.error("Fatal startup error", err);
  process.exit(1);
});

export default app;
