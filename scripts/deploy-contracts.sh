#!/usr/bin/env bash
# deploy-contracts.sh — Deploy Ride contracts to a DecentralChain node.
# Usage: ./scripts/deploy-contracts.sh <seed-phrase> [node-url]
set -euo pipefail

SEED="${1:?Usage: deploy-contracts.sh <seed-phrase> [node-url]}"
NODE="${2:-http://localhost:6869}"
CHAIN_ID="D"

echo "═══════════════════════════════════════════════════"
echo " DCC Pump — Contract Deployment"
echo " Node: $NODE"
echo "═══════════════════════════════════════════════════"

# Ensure ride compiler / broadcast tool exists (uses curl + node REST API)
deploy_contract() {
  local NAME=$1
  local FILE=$2
  local ADDRESS=$3

  echo ""
  echo "──── Deploying $NAME to $ADDRESS ────"

  SCRIPT_BASE64=$(base64 < "$FILE" | tr -d '\n')

  # Build SetScript transaction JSON
  TX_JSON=$(cat <<EOF
{
  "type": 13,
  "version": 2,
  "sender": "$ADDRESS",
  "chainId": $(printf '%d' "'$CHAIN_ID"),
  "fee": 1400000,
  "script": "base64:$SCRIPT_BASE64"
}
EOF
)

  # Sign via node (requires API key or seed in wallet)
  RESPONSE=$(curl -s -X POST "$NODE/transactions/sign" \
    -H "Content-Type: application/json" \
    -d "$TX_JSON")

  echo "Signed TX: $(echo "$RESPONSE" | head -c 200)..."

  # Broadcast
  RESULT=$(curl -s -X POST "$NODE/transactions/broadcast" \
    -H "Content-Type: application/json" \
    -d "$RESPONSE")

  echo "Broadcast result: $RESULT"
}

echo ""
echo "NOTE: In production, use waves-transactions library for proper signing."
echo "This script demonstrates the deployment flow."
echo ""
echo "Steps to deploy manually:"
echo "  1. Compile .ride files using Ride IDE or ride-compiler"
echo "  2. Create SetScript transactions for each contract"
echo "  3. Sign with deployer account seed"
echo "  4. Broadcast to node"
echo ""
echo "Required accounts (3 separate addresses):"
echo "  - TokenFactory account"
echo "  - BondingCurve account"
echo "  - LiquidityLocker account"
echo ""
echo "After deployment:"
echo "  1. Call setBondingCurveAddress on TokenFactory"
echo "  2. Call setFactoryAddress on BondingCurve"
echo "  3. Update .env files with contract addresses"
echo ""
echo "Done."
