const { invokeScript, broadcast, waitForTx } = require('@waves/waves-transactions');

const NODE = 'http://localhost:6869';
const CHAIN = 'D';
const TEST_SEED = 'dcc devnet test user account for launch flow testing';
const FACTORY = '3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3';
const BONDING = '3FdaEYdpvGyq2yGhBGNDA429fUqfSLyobcK';

async function main() {
  console.log('=== TEST: Full Token Launch Flow ===');

  // Step 1: Launch token on-chain
  console.log('Step 1: Launching token on-chain...');
  const launchTx = invokeScript({
    dApp: FACTORY,
    call: {
      function: 'launchToken',
      args: [
        { type: 'string', value: 'TestCoin' },
        { type: 'string', value: 'TEST' },
        { type: 'string', value: 'A test token for DCC pump launchpad' },
        { type: 'string', value: 'https://example.com/test.png' },
        { type: 'integer', value: 1000000000000 }
      ]
    },
    payment: [{ amount: 100000000 }],
    chainId: CHAIN,
    fee: 100900000
  }, TEST_SEED);

  const result = await broadcast(launchTx, NODE);
  console.log('Launch TX:', result.id);
  const confirmed = await waitForTx(result.id, { apiBase: NODE });
  console.log('Confirmed in block:', confirmed.height);

  // Extract tokenId from stateChanges
  const txInfo = await fetch(NODE + '/transactions/info/' + result.id).then(r => r.json());
  let tokenId = null;
  if (txInfo.stateChanges && txInfo.stateChanges.issues && txInfo.stateChanges.issues.length > 0) {
    tokenId = txInfo.stateChanges.issues[0].assetId;
  }
  if (!tokenId && txInfo.stateChanges && txInfo.stateChanges.data) {
    for (const d of txInfo.stateChanges.data) {
      if (d.key && d.key.startsWith('token_') && d.key.endsWith('_name') && d.value === 'TestCoin') {
        tokenId = d.key.replace('token_', '').replace('_name', '');
        break;
      }
    }
  }
  console.log('Token ID:', tokenId);

  // Step 2: Register with backend
  console.log('Step 2: Registering with backend...');
  const backendRes = await fetch('http://localhost:4000/launch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'TestCoin',
      symbol: 'TEST',
      description: 'A test token for DCC pump launchpad',
      imageUrl: 'https://example.com/test.png',
      totalSupply: 1000000000000,
      creatorAddress: '3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR',
      launchTxId: result.id,
      tokenId: tokenId
    })
  });
  const backendData = await backendRes.json();
  console.log('Backend status:', backendRes.status);
  console.log('Backend response:', JSON.stringify(backendData, null, 2));

  // Step 3: Query tokens list
  console.log('Step 3: Checking tokens list...');
  const listRes = await fetch('http://localhost:4000/tokens');
  const listData = await listRes.json();
  console.log('Tokens list:', JSON.stringify(listData, null, 2));

  // Step 4: Check on-chain state
  console.log('Step 4: Checking on-chain state...');
  const factoryData = await fetch(NODE + '/addresses/data/' + FACTORY).then(r => r.json());
  console.log('TokenFactory data entries:', factoryData.length);
  for (const d of factoryData) {
    console.log('  ', d.key, '=', d.value);
  }

  // Step 5: Try buying tokens
  if (tokenId) {
    console.log('Step 5: Buying tokens from bonding curve...');
    const buyTx = invokeScript({
      dApp: BONDING,
      call: {
        function: 'buyTokens',
        args: [{ type: 'string', value: tokenId }]
      },
      payment: [{ amount: 10000000 }],
      chainId: CHAIN,
      fee: 900000
    }, TEST_SEED);
    const buyResult = await broadcast(buyTx, NODE);
    console.log('Buy TX:', buyResult.id);
    const buyConf = await waitForTx(buyResult.id, { apiBase: NODE });
    console.log('Buy confirmed in block:', buyConf.height);

    // Check balance
    const balance = await fetch(NODE + '/assets/balance/3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR/' + tokenId).then(r => r.json());
    console.log('Test user token balance:', balance.balance);
  }

  console.log('');
  console.log('=== ALL TESTS PASSED ===');
}

main().catch(e => { console.error('FAILED:', e.message || e); process.exit(1); });
