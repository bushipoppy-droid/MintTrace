const rpcBase='https://api.mainnet.solana.com';
export function makeLoader({env=process.env,request=fetch}={}){
 const plan=env.CG_PLAN||'keyless', key=env.CG_API_KEY;
 const base=plan==='pro'?'https://pro-api.coingecko.com/api/v3':'https://api.coingecko.com/api/v3';
 if(!['keyless','demo','pro'].includes(plan))throw new Error('Set CG_PLAN to keyless, demo, or pro.');
 async function load(url,opts){
  let r;try{r=await request(url,{...opts,redirect:'error',signal:AbortSignal.timeout(10000)});}catch(e){throw new Error(e.name==='TimeoutError'?'Provider timed out':'Provider network unavailable');}
  if(r.status===401||r.status===403)throw new Error('Provider requires valid API access');
  if(r.status===404)throw new Error('Provider found no record');
  if(r.status===429)throw new Error('Provider rate limit; try later');
  if(!r.ok)throw new Error('Provider HTTP '+r.status);
  let json;try{json=await r.json();}catch{throw new Error('Invalid provider response')}
  if(json?.error||json?.errors||json?.status?.error_code)throw new Error('Provider returned no usable result');
  return json;
 }
 return async function(id,mint){
  if(id==='supply'){
   return load(env.SOLANA_RPC_URL||rpcBase,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getTokenSupply',params:[mint,{commitment:'finalized'}]})});
  }
  if(id!=='market'&&id!=='pools')throw new Error('Unsupported data source');
  if(plan!=='keyless'&&!key)throw new Error('Configure the CoinGecko key on the server');
  const headers={Accept:'application/json'};
  if(plan==='demo')headers['x-cg-demo-api-key']=key;
  if(plan==='pro')headers['x-cg-pro-api-key']=key;
  return load(base+'/onchain/networks/solana/tokens/'+encodeURIComponent(mint)+(id==='pools'?'/pools':''),{headers});
 };
}
