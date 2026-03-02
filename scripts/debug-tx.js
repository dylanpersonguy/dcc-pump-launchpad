const { invokeScript } = require('@waves/waves-transactions');

const CHAIN = 'D';
const TEST_SEED = 'dcc devnet test user account for launch flow testing';
const FACTORY = '3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3';

const tx = invokeScript({
  dApp: FACTORY,
  call: {
    function: 'launchToken',
    args: [
      { type: 'string', value: 'TestCoin' },
      { type: 'string', value: 'TEST' },
      { type: 'string', value: 'A test token' },
      { type: 'string', value: 'https://example.com/test.png' },
      { type: 'integer', value: 1000000000000 }
    ]
  },
  payment: [{ amount: 100000000 }],
  chainId: CHAIN,
  fee: 100900000
}, TEST_SEED);

console.log(JSON.stringify(tx, null, 2));
