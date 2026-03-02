# DCC Pump Launchpad

A **pump.fun-style** token launch platform for **DecentralChain** (DCC) — a Waves-fork blockchain.

Users can instantly launch tokens with automatic bonding curve liquidity and price discovery. No presale, no team allocation — 100% fair launch.

## Features

- **Instant token launch** — deploy a token in one transaction
- **Automatic liquidity** — bonding curve provides buy/sell from block 1
- **Price discovery** — linear bonding curve with deterministic pricing
- **Graduation to DEX** — tokens auto-graduate to DEX when market cap threshold is reached
- **LP locking** — graduated liquidity locked for minimum 30 days
- **Anti-manipulation** — cooldowns, max buy limits, slippage protection
- **Discovery feed** — trending, new, and top-gaining tokens

## Tech Stack

| Layer      | Technology                                 |
|------------|--------------------------------------------|
| Blockchain | DecentralChain (Waves fork)                |
| Contracts  | Ride v6 smart contracts                    |
| Backend    | Node.js, TypeScript, Express, Prisma, Redis|
| Frontend   | Next.js 14, React, TailwindCSS             |
| Database   | PostgreSQL                                 |
| Cache      | Redis                                      |

## Project Structure

```
dcc-pump-launchpad/
├── contracts/                 # Ride smart contracts
│   ├── TokenFactory.ride      # Token issuance & metadata
│   ├── BondingCurve.ride      # Buy/sell & price discovery
│   └── LiquidityLocker.ride   # LP token locking
├── backend/                   # API server
│   ├── src/
│   │   ├── config/            # Environment config
│   │   ├── routes/            # Express routes
│   │   ├── services/          # Business logic & DCC node
│   │   ├── middleware/        # Validation, error handling
│   │   └── utils/             # Prisma, Redis, logger
│   └── prisma/                # Database schema & migrations
├── frontend/                  # Next.js web app
│   └── src/
│       ├── app/               # Pages (App Router)
│       ├── components/        # React components
│       ├── hooks/             # Zustand stores
│       ├── lib/               # API client, wallet, formatters
│       └── types/             # TypeScript types
├── scripts/                   # Deployment scripts
├── docs/                      # Documentation
└── docker-compose.yml         # Container orchestration
```

## Quick Start

```bash
# 1. Start infrastructure
docker-compose up -d postgres redis

# 2. Backend
cd backend
cp .env.example .env   # configure contract addresses
npm install
npx prisma migrate dev --name init
npm run dev

# 3. Frontend
cd frontend
npm install
npm run dev
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full deployment guide.

## License

MIT
