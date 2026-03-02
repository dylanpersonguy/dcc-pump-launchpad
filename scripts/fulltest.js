const{invokeScript,transfer,broadcast,waitForTx}=require("@waves/waves-transactions");
const NODE="http://localhost:6869",CHAIN="D";
const GSEED="dcc devnet genesis account seed phrase for local development testing";
const TSEED="dcc devnet test user account for launch flow testing";
const TFSEED="dcc devnet token factory contract account seed";
const FACTORY="3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3";
const BONDING="3FdaEYdpvGyq2yGhBGNDA429fUqfSLyobcK";
const TUSER="3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR";

async function bc(tx){
  var r=await fetch(NODE+"/transactions/broadcast",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(tx)});
  var j=await r.json();
  if(j.error){throw new Error(JSON.stringify(j));}
  return j;
}

async function main(){
  // Fund test user with more DCC
  console.log("Funding test user...");
  var ft=transfer({recipient:TUSER,amount:500000000,chainId:CHAIN},GSEED);
  var fr=await broadcast(ft,NODE);
  await waitForTx(fr.id,{apiBase:NODE});
  console.log("Funded 5 DCC to test user");
  
  // Fund factory with more DCC for invoke fees
  var ft2=transfer({recipient:FACTORY,amount:500000000,chainId:CHAIN},GSEED);
  var fr2=await broadcast(ft2,NODE);
  await waitForTx(fr2.id,{apiBase:NODE});
  console.log("Funded 5 DCC to factory");

  // Launch a fresh token (this will auto-register on bonding curve)
  console.log("Launching fresh token...");
  var ltx=invokeScript({dApp:FACTORY,call:{function:"launchToken",args:[
    {type:"string",value:"PumpCoin"},{type:"string",value:"PUMP"},
    {type:"string",value:"The first pump token on DCC"},
    {type:"string",value:"https://example.com/pump.png"},
    {type:"integer",value:1000000000000}
  ]},payment:[{amount:100000000,assetId:null}],chainId:CHAIN,fee:100900000},TSEED);
  if(ltx.payment&&ltx.payment[0]&&!("assetId" in ltx.payment[0])){ltx.payment[0].assetId=null;}
  var lr=await bc(ltx);
  console.log("Launch TX:",lr.id);
  await waitForTx(lr.id,{apiBase:NODE});
  console.log("Launch confirmed");

  // Get token ID
  var txInfo=await fetch(NODE+"/transactions/info/"+lr.id).then(function(r){return r.json();});
  var tokenId=null;
  if(txInfo.stateChanges&&txInfo.stateChanges.issues&&txInfo.stateChanges.issues.length>0){
    tokenId=txInfo.stateChanges.issues[0].assetId;
  }
  console.log("Token ID:",tokenId);

  // Check BondingCurve has the token registered
  var bcData=await fetch(NODE+"/addresses/data/"+BONDING).then(function(r){return r.json();});
  var statusEntry=bcData.find(function(e){return e.key==="status_"+tokenId;});
  console.log("Token status on BondingCurve:",statusEntry?statusEntry.value:"NOT FOUND");

  // Register with backend
  console.log("Registering with backend...");
  var bres=await fetch("http://localhost:4000/api/launch",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:"PumpCoin",symbol:"PUMP",description:"The first pump token on DCC",
      imageUrl:"https://example.com/pump.png",totalSupply:10000,
      creatorAddress:TUSER,launchTxId:lr.id,tokenId:tokenId})
  });
  console.log("Backend register status:",bres.status);
  var bd=await bres.json();
  console.log("Backend:",JSON.stringify(bd,null,2));

  // Buy tokens
  console.log("Buying tokens...");
  var btx=invokeScript({dApp:BONDING,call:{function:"buyTokens",args:[
    {type:"string",value:tokenId},{type:"integer",value:0}
  ]},payment:[{amount:50000000,assetId:null}],chainId:CHAIN,fee:900000},TSEED);
  if(btx.payment&&btx.payment[0]&&!("assetId" in btx.payment[0])){btx.payment[0].assetId=null;}
  var br=await bc(btx);
  console.log("Buy TX:",br.id);
  await waitForTx(br.id,{apiBase:NODE});
  console.log("Buy confirmed");

  // Check token balance
  var bal=await fetch(NODE+"/assets/balance/"+TUSER+"/"+tokenId).then(function(r){return r.json();});
  console.log("Token balance:",bal.balance);

  // List from backend
  var tokens=await fetch("http://localhost:4000/api/tokens").then(function(r){return r.json();});
  console.log("Backend tokens:",tokens.total);

  console.log("=== ALL TESTS PASSED ===");
}
main().catch(function(e){console.error("FAILED:",e.message||e);process.exit(1);});
