# DCC Pump Launchpad — Deployment & Architecture Guide

## Architecture Overview

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────────────┐
│   Frontend   │────▶│   Backend API    │────▶│  DecentralChain Node │
│   (Next.js)  │     │   (Express/TS)   │     │     (REST API)       │
└──────┬───────┘     └────────┬─────────┘     └──────────┬───────────┘
       │                      │                          │
       │                      ▼                          │
       │              ┌───────────────┐                  │
       │              │  PostgreSQL   │                  │
       │              │  + Redis      │                  │
       │              └───────────────┘                  │
       │                                                 │
       │  DCC Keeper / Wallet Extension                  │
       └────────────────────────────────────────────────▶│
                     (sign & broadcast)        ┌─────────┴─────────┐
                                               │  Smart Contracts  │
                                               │  • TokenFactory   │
                                               │  • BondingCurve   │
                                               │  • LiquidityLocker│
                                               └───────────────────┘
```

## Prerequisites

- **Node.js 20+**
- **Java 11+** (for DCC node)
- **sbt** (Scala build tool, for compiling the DCC node)
- **PostgreSQL 14+**
- **Redis 7+**
- **Docker & Docker Compose** (optional, for containerized deployment)

---

## Step 1 — Run a Local DecentralChain Node

```bash
cd repos/DCC
sbt "node/assembly"
java -jar node/target/decentralchain-all*.jar node/src/main/resources/application.conf
```

Ensure the REST API is accessible at `http://localhost:6869`. Verify:

```bash
curl http://localhost:6869/node/status
```

### Minimal Node Config (application.conf additions)

```hocon
waves {
  rest-api {
    enable = yes
    bind-address = "0.0.0.0"
    port = 6869
    api-key-hash = ""  # Set for production!
  }
  blockchain.type = CUSTOM
  # ... chain-specific settings
}
```

---

## Step 2 — Deploy Smart Contracts

You need **3 separate DCC accounts** (one per contract):

| Contract          | Purpose                           |
|-------------------|-----------------------------------|
| TokenFactory      | Issues tokens, stores metadata    |
| BondingCurve      | Handles buy/sell, price discovery |
| LiquidityLocker   | Locks LP tokens post-graduation  |

### Compile & Deploy

Use the [Waves IDE](https://waves-ide.com/) or a programmatic approach:

```typescript
import { setScript, broadcast } from '@waves/waves-transactions';
import { compile } from '@waves/ride-js';

// Compile
const factoryScript = compile(fs.readFileSync('contracts/TokenFactory.ride', 'utf8'));
const curveScript   = compile(fs.readFileSync('contracts/BondingCurve.ride', 'utf8'));
const lockerScript  = compile(fs.readFileSync('contracts/LiquidityLocker.ride', 'utf8'));

// Deploy
const tx = setScript({ script: factoryScript.result.base64, chainId: 'D' }, factorySeed);
await broadcast(tx, 'http://localhost:6869');
```

### Post-Deploy Configuration

```typescript
// 1. Tell TokenFactory about BondingCurve
invoke({ dApp: factoryAddr, call: { function: 'setBondingCurveAddress', args: [{ type: 'string', value: curveAddr }] }}, adminSeed);

// 2. Tell BondingCurve about TokenFactory
invoke({ dApp: curveAddr, call: { function: 'setFactoryAddress', args: [{ type: 'string', value: factoryAddr }] }}, adminSeed);
```

---

## Step 3 — Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your contract addresses and DB credentials

npm install
npx prisma migrate dev --name init
npm run dev
```

The API will be available at `http://localhost:4000`. Key endpoints:

| Method | Endpoint           | Description              |
|--------|--------------------|--------------------------|
| POST   | /api/launch        | Record a token launch    |
| GET    | /api/tokens        | List all tokens          |
| GET    | /api/tokens/:id    | Token detail + metrics   |
| GET    | /api/tokens/trending | Top tokens by volume   |
| GET    | /api/tokens/new    | Recently launched tokens |
| GET    | /api/trades/:tokenId | Trade history          |
| GET    | /api/chart/:tokenId  | OHLCV price data       |

---

## Step 4 — Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### Wallet Integration

Users need the **DCC Keeper** browser extension (Waves Keeper compatible).
The frontend detects `window.WavesKeeper` and uses it to sign transactions.

---

## Step 5 — Production Deployment (Docker)

```bash
# From project root
docker-compose up -d
```

This starts PostgreSQL, Redis, backend, and frontend. Set environment variables in `.env` or pass them to docker-compose.

---

## Token Lifecycle

```
1. Creator fills launch form → signs InvokeScript tx via Keeper
2. TokenFactory.launchToken() →
   - Issues new asset on-chain
   - Transfers 100% supply to BondingCurve contract
   - Stores metadata in contract state
3. Backend indexer detects the tx → records in PostgreSQL
4. Token appears on discovery feed
5. Users buy/sell via BondingCurve contract
6. When market cap reaches threshold → status changes to "graduated"
7. Graduation service deploys LP to DEX → LP tokens locked in LiquidityLocker
```

---

## Bonding Curve Math

**Linear curve:** `price = BASE_PRICE + SLOPE × circulatingSupply`

**Cost to buy `A` tokens at supply `S`:**

$$\int_S^{S+A} (BASE\_PRICE + SLOPE \cdot x) \, dx = BASE\_PRICE \cdot A + \frac{SLOPE \cdot A \cdot (2S + A)}{2}$$

**Parameters (adjustable in contract):**

| Param           | Default       | Description                    |
|-----------------|---------------|--------------------------------|
| BASE_PRICE      | 0.00001 DCC   | Starting price per token       |
| SLOPE           | 1             | Price increment per unit       |
| FEE_BPS         | 100 (1%)      | Trading fee in basis points    |
| GRADUATION_MC   | 100,000 DCC   | Market cap graduation threshold|

---

## Security Considerations

### Smart Contract Security

- **No minting after launch** — `Issue` action uses `reissuable: false`
- **Full supply to curve** — Creator receives zero tokens at launch
- **Anti-bot cooldown** — Minimum 2 blocks between trades per user per token
- **Max buy per tx** — 50,000 DCC cap prevents whale manipulation
- **Slippage protection** — `minTokensOut` / `minDccOut` parameters
- **Admin functions** — Only deployer can configure addresses (one-time)
- **LP locking** — Minimum 30-day lock on graduated liquidity

### Backend Security

- **Rate limiting** — 120 requests/minute per IP
- **Input validation** — Zod schemas on all endpoints
- **SQL injection** — Protected via Prisma ORM
- **CORS** — Configurable origin whitelist

### Anti-Rug Mechanisms

1. **Fair launch** — No presale, no team allocation, 100% to bonding curve
2. **Transparent supply** — All data readable on-chain
3. **Locked liquidity** — Post-graduation LP locked in LiquidityLocker
4. **Immutable contracts** — Once deployed, contract logic cannot change
5. **Open metrics** — All trades, holders, and volumes publicly indexed

### Recommended Production Hardening

- [ ] Enable TLS on all endpoints
- [ ] Set DCC node API key
- [ ] Configure firewall rules
- [ ] Enable PostgreSQL SSL
- [ ] Add WAF (Web Application Firewall)
- [ ] Rate limit WebSocket connections
- [ ] Monitor contract state for anomalies
- [ ] Set up alerting for large trades

---

## Social Features Architecture (Optional)

```
Comments   → PostgreSQL (Comment model, already in schema)
Chat       → WebSocket server (Socket.IO / ws)
Follows    → User model + Follow relation in DB
Notifs     → Redis pub/sub → WebSocket push
Livestream → Embed external service (e.g., Livepeer)
```

---

## Development Commands

```bash
# Backend
cd backend && npm run dev          # Dev server with hot reload
cd backend && npm run build        # Production build
cd backend && npx prisma studio    # Database GUI

# Frontend
cd frontend && npm run dev         # Next.js dev server
cd frontend && npm run build       # Production build

# Docker
docker-compose up -d               # Start all services
docker-compose logs -f backend     # Tail backend logs
docker-compose down                # Stop all services
```
