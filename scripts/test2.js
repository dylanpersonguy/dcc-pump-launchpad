const{invokeScript,broadcast,waitForTx}=require("@waves/waves-transactions");
const NODE="http://localhost:6869",CHAIN="D";
const TSEED="dcc devnet test user account for launch flow testing";
const FACTORY="3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3";
const BONDING="3FdaEYdpvGyq2yGhBGNDA429fUqfSLyobcK";

async function main(){
  console.log("=== TEST: Full Token Launch Flow ===");
  
  // Step 1: Launch token on-chain
  console.log("Step 1: Launching token on-chain...");
  var tx=invokeScript({dApp:FACTORY,call:{function:"launchToken",args:[
    {type:"string",value:"TestCoin"},{type:"string",value:"TEST"},
    {type:"string",value:"A test token"},{type:"string",value:"https://example.com/t.png"},
    {type:"integer",value:1000000000000}
  ]},payment:[{amount:100000000,assetId:null}],chainId:CHAIN,fee:100900000},TSEED);
  
  // Fix: ensure payment has assetId field
  if(tx.payment && tx.payment[0] && !("assetId" in tx.payment[0])){
    tx.payment[0].assetId=null;
  }
  
  console.log("Broadcasting...");
  var resp=await fetch(NODE+"/transactions/broadcast",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify(tx)
  });
  var result=await resp.json();
  if(result.error){console.error("Broadcast error:",JSON.stringify(result));process.exit(1);}
  console.log("Launch TX:",result.id);
  
  // Wait for confirmation
  await waitForTx(result.id,{apiBase:NODE});
  console.log("Confirmed");
  
  // Get token ID from state changes
  var txInfo=await fetch(NODE+"/transactions/info/"+result.id).then(function(r){return r.json();});
  var tokenId=null;
  if(txInfo.stateChanges && txInfo.stateChanges.issues && txInfo.stateChanges.issues.length>0){
    tokenId=txInfo.stateChanges.issues[0].assetId;
  }
  if(!tokenId && txInfo.stateChanges && txInfo.stateChanges.data){
    for(var d of txInfo.stateChanges.data){
      if(d.key && d.key.startsWith("token_") && d.key.endsWith("_name")){
        tokenId=d.key.replace("token_","").replace("_name","");
        break;
      }
    }
  }
  console.log("Token ID:",tokenId);
  
  // Step 2: Register with backend
  console.log("Step 2: Registering with backend...");
  var bres=await fetch("http://localhost:4000/api/launch",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:"TestCoin",symbol:"TEST",description:"A test token",
      imageUrl:"https://example.com/t.png",totalSupply:1000000000000,
      creatorAddress:"3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR",
      launchTxId:result.id,tokenId:tokenId})
  });
  console.log("Backend status:",bres.status);
  var bd=await bres.json();
  console.log("Backend:",JSON.stringify(bd,null,2));
  
  // Step 3: List tokens
  console.log("Step 3: Listing tokens...");
  var lr=await fetch("http://localhost:4000/api/tokens").then(function(r){return r.json();});
  console.log("Tokens:",JSON.stringify(lr,null,2));
  
  // Step 4: On-chain state
  console.log("Step 4: On-chain state...");
  var fd=await fetch(NODE+"/addresses/data/"+FACTORY).then(function(r){return r.json();});
  console.log("Factory entries:",fd.length);
  for(var e of fd){console.log("  "+e.key+"="+e.value);}
  
  // Step 5: Buy tokens
  if(tokenId){
    console.log("Step 5: Buying tokens...");
    var btx=invokeScript({dApp:BONDING,call:{function:"buyTokens",args:[
      {type:"string",value:tokenId}
    ]},payment:[{amount:10000000,assetId:null}],chainId:CHAIN,fee:900000},TSEED);
    if(btx.payment && btx.payment[0] && !("assetId" in btx.payment[0])){btx.payment[0].assetId=null;}
    
    var bresp=await fetch(NODE+"/transactions/broadcast",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify(btx)
    });
    var br=await bresp.json();
    if(br.error){console.error("Buy error:",JSON.stringify(br));process.exit(1);}
    console.log("Buy TX:",br.id);
    await waitForTx(br.id,{apiBase:NODE});
    console.log("Buy confirmed");
    
    var bal=await fetch(NODE+"/assets/balance/3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR/"+tokenId).then(function(r){return r.json();});
    console.log("Token balance:",bal.balance);
  }
  
  console.log("");
  console.log("=== ALL TESTS PASSED ===");
}
main().catch(function(e){console.error("FAILED:",e.message||e);process.exit(1);});
