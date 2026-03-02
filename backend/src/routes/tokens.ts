import { Router, Request, Response } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import { tokenService } from "../services/tokenService";

const router = Router();

// ── POST /launch — Record a new token launch ─────────────────────────────────
const launchSchema = z.object({
  name: z.string().min(1).max(64),
  symbol: z.string().min(2).max(10),
  description: z.string().max(1000).optional().default(""),
  imageUrl: z.string().url().optional().default(""),
  totalSupply: z.number().int().min(1000).max(1_000_000_000),
  creatorAddress: z.string().min(30),
  launchTxId: z.string().min(40),
  tokenId: z.string().min(30),
});

router.post("/launch", validate(launchSchema), async (req: Request, res: Response) => {
  try {
    const token = await tokenService.recordLaunch((req as any).validated);
    res.status(201).json({ ok: true, token });
  } catch (err: any) {
    if (err?.code === "P2002") {
      return res.status(409).json({ error: "Token already exists" });
    }
    throw err;
  }
});

// ── GET /tokens — List tokens ─────────────────────────────────────────────────
router.get("/tokens", async (req: Request, res: Response) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
  const status = req.query.status as any;
  const result = await tokenService.listTokens(page, limit, status);
  res.json(result);
});

// ── GET /tokens/trending ──────────────────────────────────────────────────────
router.get("/tokens/trending", async (_req: Request, res: Response) => {
  const trending = await tokenService.getTrending();
  res.json(trending);
});

// ── GET /tokens/new ───────────────────────────────────────────────────────────
router.get("/tokens/new", async (_req: Request, res: Response) => {
  const tokens = await tokenService.getNew();
  res.json(tokens);
});

// ── GET /tokens/:id ───────────────────────────────────────────────────────────
router.get("/tokens/:id", async (req: Request, res: Response) => {
  const token = await tokenService.getToken(req.params.id);
  if (!token) return res.status(404).json({ error: "Token not found" });
  res.json(token);
});

export default router;
