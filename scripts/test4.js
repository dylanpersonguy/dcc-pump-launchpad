const{invokeScript,broadcast,waitForTx}=require("@waves/waves-transactions");
const NODE="http://localhost:6869",CHAIN="D";
const TSEED="dcc devnet test user account for launch flow testing";
const FACTORY="3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3";
const BONDING="3FdaEYdpvGyq2yGhBGNDA429fUqfSLyobcK";
const EXISTING_TOKEN="6PYqVPxsUUpquNCgt7rzCWWgBL7Ns5cyoD1qkf5xV3un";

async function main(){
  console.log("=== Register + Buy Test ===");
  
  // Register with backend (totalSupply=10000 human-readable, no decimals)
  console.log("Registering token with backend...");
  var bres=await fetch("http://localhost:4000/api/launch",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:"TestCoin",symbol:"TEST",description:"A test token",
      imageUrl:"https://example.com/t.png",totalSupply:10000,
      creatorAddress:"3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR",
      launchTxId:"DMwppXDnVKoJcqDGVG15PGJ2No8omh7gcwMLmUkXV8iL",
      tokenId:EXISTING_TOKEN})
  });
  console.log("Backend status:",bres.status);
  var bd=await bres.json();
  console.log("Backend:",JSON.stringify(bd,null,2));
  
  // List tokens
  console.log("Listing tokens...");
  var lr=await fetch("http://localhost:4000/api/tokens").then(function(r){return r.json();});
  console.log("Tokens:",JSON.stringify(lr,null,2));
  
  // Buy tokens (2 args: tokenId + minTokensOut)
  console.log("Buying tokens from bonding curve...");
  var btx=invokeScript({dApp:BONDING,call:{function:"buyTokens",args:[
    {type:"string",value:EXISTING_TOKEN},
    {type:"integer",value:0}
  ]},payment:[{amount:10000000,assetId:null}],chainId:CHAIN,fee:900000},TSEED);
  if(btx.payment && btx.payment[0] && !("assetId" in btx.payment[0])){btx.payment[0].assetId=null;}
  
  var bresp=await fetch(NODE+"/transactions/broadcast",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify(btx)
  });
  var br=await bresp.json();
  if(br.error){console.error("Buy error:",JSON.stringify(br,null,2));}
  else{
    console.log("Buy TX:",br.id);
    await waitForTx(br.id,{apiBase:NODE});
    console.log("Buy confirmed");
    var tbal=await fetch(NODE+"/assets/balance/3FcMrffVXT9U5wzpZ4UjLtiWhVLxqkf7HWR/"+EXISTING_TOKEN).then(function(r){return r.json();});
    console.log("Token balance:",tbal.balance);
  }
  
  console.log("=== DONE ===");
}
main().catch(function(e){console.error("FAILED:",e.message||e);process.exit(1);});
