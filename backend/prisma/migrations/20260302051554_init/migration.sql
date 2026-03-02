-- CreateEnum
CREATE TYPE "TokenStatus" AS ENUM ('ACTIVE', 'GRADUATED', 'PAUSED');

-- CreateEnum
CREATE TYPE "TradeType" AS ENUM ('BUY', 'SELL');

-- CreateTable
CREATE TABLE "Token" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL DEFAULT '',
    "totalSupply" BIGINT NOT NULL,
    "decimals" INTEGER NOT NULL DEFAULT 8,
    "creatorAddress" TEXT NOT NULL,
    "launchTxId" TEXT,
    "status" "TokenStatus" NOT NULL DEFAULT 'ACTIVE',
    "launchTimestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "graduatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trade" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "trader" TEXT NOT NULL,
    "type" "TradeType" NOT NULL,
    "dccAmount" BIGINT NOT NULL,
    "tokenAmount" BIGINT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "txId" TEXT NOT NULL,
    "blockHeight" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Trade_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TokenMetrics" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "currentPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "marketCap" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reserveBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "circulatingSupply" BIGINT NOT NULL DEFAULT 0,
    "holderCount" INTEGER NOT NULL DEFAULT 0,
    "tradeCount" INTEGER NOT NULL DEFAULT 0,
    "volume24h" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "priceChange24h" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TokenMetrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Token_tokenId_key" ON "Token"("tokenId");

-- CreateIndex
CREATE INDEX "Token_status_idx" ON "Token"("status");

-- CreateIndex
CREATE INDEX "Token_creatorAddress_idx" ON "Token"("creatorAddress");

-- CreateIndex
CREATE INDEX "Token_launchTimestamp_idx" ON "Token"("launchTimestamp");

-- CreateIndex
CREATE UNIQUE INDEX "Trade_txId_key" ON "Trade"("txId");

-- CreateIndex
CREATE INDEX "Trade_tokenId_timestamp_idx" ON "Trade"("tokenId", "timestamp");

-- CreateIndex
CREATE INDEX "Trade_trader_idx" ON "Trade"("trader");

-- CreateIndex
CREATE UNIQUE INDEX "TokenMetrics_tokenId_key" ON "TokenMetrics"("tokenId");

-- CreateIndex
CREATE INDEX "Comment_tokenId_createdAt_idx" ON "Comment"("tokenId", "createdAt");

-- AddForeignKey
ALTER TABLE "Trade" ADD CONSTRAINT "Trade_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("tokenId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TokenMetrics" ADD CONSTRAINT "TokenMetrics_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("tokenId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Token"("tokenId") ON DELETE RESTRICT ON UPDATE CASCADE;
