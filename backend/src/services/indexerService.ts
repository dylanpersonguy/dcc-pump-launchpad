import { dccNode } from "./dccNode";
import { tokenService } from "./tokenService";
import { tradeService } from "./tradeService";
import { config } from "../config";
import { logger } from "../utils/logger";
import prisma from "../utils/prisma";

/**
 * Polls the DecentralChain node for new InvokeScript transactions
 * targeting our contracts and indexes them into the database.
 */
export class IndexerService {
  private lastProcessedHeight = 0;
  private polling = false;

  async start() {
    // Determine starting height
    const latestTrade = await prisma.trade.findFirst({ orderBy: { blockHeight: "desc" } });
    this.lastProcessedHeight = latestTrade?.blockHeight ?? (await dccNode.getHeight()) - 1;
    this.polling = true;
    logger.info(`Indexer starting from block ${this.lastProcessedHeight}`);
    this.poll();
  }

  stop() {
    this.polling = false;
  }

  private async poll() {
    while (this.polling) {
      try {
        const currentHeight = await dccNode.getHeight();

        for (let h = this.lastProcessedHeight + 1; h <= currentHeight; h++) {
          await this.processBlock(h);
          this.lastProcessedHeight = h;
        }
      } catch (err) {
        logger.error("Indexer poll error", err);
      }
      await sleep(3000); // poll every 3s
    }
  }

  private async processBlock(height: number) {
    try {
      const res = await dccNode["client"].get(`/blocks/at/${height}`);
      const block = res.data;
      if (!block?.transactions) return;

      for (const tx of block.transactions) {
        if (tx.type === 16) {
          // InvokeScript transaction
          await this.processInvokeTx(tx, height);
        }
      }
    } catch (err) {
      // Block might not exist yet, skip
    }
  }

  private async processInvokeTx(tx: any, blockHeight: number) {
    const dApp = tx.dApp;
    const fn = tx.call?.function;

    // ── Token launch via factory ─────────────────────────────────────────
    if (dApp === config.tokenFactoryAddress && fn === "launchToken") {
      try {
        const args = tx.call.args;
        const stateChanges = tx.stateChanges;

        // Extract issued asset ID from state changes
        const issueAction = stateChanges?.issues?.[0];
        if (!issueAction) return;

        const tokenId = issueAction.assetId;
        const name = args[0]?.value;
        const symbol = args[1]?.value;
        const description = args[2]?.value;
        const imageUrl = args[3]?.value;
        const totalSupply = args[4]?.value;

        await tokenService.recordLaunch({
          name,
          symbol,
          description,
          imageUrl,
          totalSupply,
          creatorAddress: tx.sender,
          launchTxId: tx.id,
          tokenId,
        });

        logger.info(`Indexed new token launch: ${symbol} (${tokenId})`);
      } catch (err) {
        logger.error("Error indexing token launch", err);
      }
    }

    // ── Buy/Sell via bonding curve ───────────────────────────────────────
    if (dApp === config.bondingCurveAddress && (fn === "buyTokens" || fn === "sellTokens")) {
      try {
        const tokenId = tx.call.args[0]?.value;
        const isBuy = fn === "buyTokens";
        const stateChanges = tx.stateChanges;

        // Determine amounts from state changes transfers
        const transfers = stateChanges?.transfers || [];
        let dccAmount = BigInt(0);
        let tokenAmount = BigInt(0);

        if (isBuy) {
          dccAmount = BigInt(tx.payment?.[0]?.amount || 0);
          const tokenTransfer = transfers.find((t: any) => t.asset === tokenId);
          tokenAmount = BigInt(tokenTransfer?.amount || 0);
        } else {
          tokenAmount = BigInt(tx.payment?.[0]?.amount || 0);
          const dccTransfer = transfers.find((t: any) => !t.asset);
          dccAmount = BigInt(dccTransfer?.amount || 0);
        }

        const price = tokenAmount > 0 ? Number(dccAmount) / Number(tokenAmount) : 0;

        await tradeService.recordTrade({
          tokenId,
          trader: tx.sender,
          type: isBuy ? "BUY" : "SELL",
          dccAmount,
          tokenAmount,
          price,
          txId: tx.id,
          blockHeight,
        });

        // Sync metrics after trade
        await tokenService.syncMetrics(tokenId);

        logger.debug(`Indexed ${fn} trade for ${tokenId}`);
      } catch (err) {
        logger.error("Error indexing trade", err);
      }
    }
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export const indexerService = new IndexerService();
