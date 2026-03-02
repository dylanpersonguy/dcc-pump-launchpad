const{invokeScript,broadcast,waitForTx}=require('@waves/waves-transactions');
const N='http://localhost:6869',C='D';
const TS='dcc devnet token factory contract account seed';
const BS='dcc devnet bonding curve contract account seed';
const TA='3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3';
const BA='3FdaEYdpvGyq2yGhBGNDA429fUqfSLyobcK';
async function m(){
  console.log('Wiring contracts...');
  var w1=invokeScript({dApp:TA,call:{function:'setBondingCurveAddress',args:[{type:'string',value:BA}]},chainId:C,fee:900000},TS);
  var r1=await broadcast(w1,N);
  console.log('TX1:',r1.id);
  await waitForTx(r1.id,{apiBase:N});
  console.log('Wire 1 done');
  var w2=invokeScript({dApp:BA,call:{function:'setFactoryAddress',args:[{type:'string',value:TA}]},chainId:C,fee:900000},BS);
  var r2=await broadcast(w2,N);
  console.log('TX2:',r2.id);
  await waitForTx(r2.id,{apiBase:N});
  console.log('Wire 2 done');
  console.log('ALL WIRED');
}
m().catch(function(e){console.error('ERR:',e.message);process.exit(1);});
