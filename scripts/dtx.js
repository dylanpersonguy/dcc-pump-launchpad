const{invokeScript}=require("@waves/waves-transactions");
const C="D",S="dcc devnet test user account for launch flow testing";
const F="3Fk7bzGUt9qjp6g2rdyidUQhxJM5273AXc3";
const tx=invokeScript({dApp:F,call:{function:"launchToken",args:[
{type:"string",value:"TestCoin"},{type:"string",value:"TEST"},
{type:"string",value:"test"},{type:"string",value:"https://x.com/t.png"},
{type:"integer",value:1000000000000}]},
payment:[{amount:100000000}],chainId:C,fee:100900000},S);
console.log(JSON.stringify(tx,null,2));