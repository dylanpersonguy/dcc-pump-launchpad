import { Router, Request, Response } from "express";
import { tradeService } from "../services/tradeService";

const router = Router();

// ── GET /trades/:tokenId — trades for a specific token ────────────────────────
router.get("/trades/:tokenId", async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit as string) || 50));
  const result = await tradeService.getTradesForToken(req.params.tokenId, page, limit);
  res.json(result);
});

// ── GET /trades/user/:address — trades for a specific trader ──────────────────
router.get("/trades/user/:address", async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const result = await tradeService.getTradesForTrader(req.params.address, page);
  res.json(result);
});

// ── GET /chart/:tokenId — OHLCV price history ────────────────────────────────
router.get("/chart/:tokenId", async (req: Request, res: Response) => {
  const hours = Math.min(720, Math.max(1, parseInt(req.query.hours as string) || 24));
  const data = await tradeService.getPriceHistory(req.params.tokenId, hours);
  res.json(data);
});

export default router;
