import {fixtures,DEMO_MINT} from './fixtures.mjs';
export {DEMO_MINT};
const B58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function mintValid(s){
 if(typeof s!=='string'||s.length<32||s.length>44)return false;
 let n=0n, zeros=0;while(s[zeros]==='1')zeros++;
 for(const c of s){const v=B58.indexOf(c);if(v<0)return false;n=n*58n+BigInt(v)}
 let bytes=0;while(n>0n){n>>=8n;bytes++}return bytes+zeros===32;
}
export function rawToUnits(raw, d){
 if(typeof raw!=='string'||!/^\d{1,110}(?:\.0+)?$/.test(raw)||!Number.isInteger(d)||d<0||d>30)return null;
 const whole=raw.split('.')[0].replace(/^0+(?=\d)/,'').padStart(d+1,'0');
 if(!d)return whole;
 return canonical(whole.slice(0,-d)+'.'+whole.slice(-d));
}
function canonical(v){if(typeof v!=='string'||!/^\d{1,110}(?:\.\d{1,100})?$/.test(v))return null;let [a,b]=v.split('.');a=a.replace(/^0+(?=\d)/,'');b=b?.replace(/0+$/,'');return b?a+'.'+b:a;}
function num(v){if(v===null||v===undefined||v==='')return null;const x=Number(v);return Number.isFinite(x)&&x>=0?x:null}
function supplyDelta(a,b){
 if(a==null||b==null)return null;
 const [a0,a1='']=a.split('.'),[b0,b1='']=b.split('.'),d=Math.max(a1.length,b1.length);
 const x=BigInt(a0+a1.padEnd(d,'0')),y=BigInt(b0+b1.padEnd(d,'0'));
 const delta=x-y, mag=delta<0n?-delta:delta;
 return {equal:delta===0n, units:rawToUnits(mag.toString(),d), pct:y===0n?null:Number(mag*100000000n/y)/1000000};
}
function boundedString(x){return typeof x==='string'?x.trim().slice(0,90):null;}
const attr={market:'Onchain data by GeckoTerminal via CoinGecko API',source:'https://www.geckoterminal.com/',coingecko:'https://www.coingecko.com/en/api'};
const marketsDoc='https://docs.coingecko.com/reference/token-data-contract-address',poolsDoc='https://docs.coingecko.com/reference/top-pools-contract-address',chainDoc='https://solana.com/developers/docs/rpc/http/gettokensupply';
const atts={market:marketsDoc,pools:poolsDoc,supply:chainDoc};
function parsePools(data,mint){
 if(!Array.isArray(data?.data))return null;
 const out=[],seen=new Set();
 for(const row of data.data.slice(0,20)){
  const id=row?.id, a=row?.attributes,r=row?.relationships; if(!id||seen.has(id)||!a)continue;seen.add(id);
  const side=r?.base_token?.data?.id==='solana_'+mint?'base':r?.quote_token?.data?.id==='solana_'+mint?'quote':null;
  if(!side)continue;
  const price=num(a[side+'_token_price_usd']), reserve=num(a.reserve_in_usd);
  out.push({name:boundedString(a.name)||'Unnamed pool',id,side,price,reserve,excluded:price==null||price<=0||reserve==null||reserve<1000});
 }
 return out.sort((a,b)=>(b.reserve??-1)-(a.reserve??-1)).slice(0,12);
}
export function reconcile({mint,mode,focus,now=new Date(),calls}){
 const findings=[], stamp=now.toISOString();
 const market=calls.market?.json?.data?.attributes;
 const rpc=calls.supply?.json?.result;
 const mt=market?.address===mint?market:null;
 const sc=rpc?.value||null;
 const marketDec=Number.isInteger(mt?.decimals)&&mt.decimals>=0&&mt.decimals<=30?mt.decimals:null;
 const chainDec=Number.isInteger(sc?.decimals)&&sc.decimals>=0&&sc.decimals<=30?sc.decimals:null;
 const chainAmount=rawToUnits(sc?.amount,chainDec);
 const marketAmount=rawToUnits(mt?.total_supply,marketDec)??canonical(mt?.normalized_total_supply);
 const delta=supplyDelta(marketAmount,chainAmount);
 const price=num(mt?.price_usd);
 const trade=num(mt?.last_trade_timestamp);
 const tradeTime=trade&&trade*1000<=now.getTime()+60000?new Date(trade*1000).toISOString():null;
 const pools=parsePools(calls.pools?.json,mint);
 const eligible=(pools||[]).filter(p=>!p.excluded);
 const prices=eligible.map(p=>p.price).sort((a,b)=>a-b);
 const mid=Math.floor(prices.length/2);
 const poolMedian=prices.length>=2?(prices.length%2?prices[mid]:(prices[mid-1]+prices[mid])/2):null;
 const ref=price>0?price:poolMedian;
 const referenceType=price>0?'indexed-price':poolMedian!=null?'pool-median':null;
 const deviations=ref>0?eligible.map(p=>Math.abs(p.price-ref)/ref*100):[];
 const maxSpread=deviations.length?Math.max(...deviations):null;
 const push=(kind,title,detail,evidence=[])=>findings.push({kind,title,detail,evidence});
 if(calls.market&&!mt)push('warn','Market record unavailable','No matching mint was returned. A symbol or display name is not a substitute.',['market']);
 if(calls.supply&&!sc)push('warn','Finalized supply unavailable','The Solana node did not return a mint supply. The report will not substitute an indexed figure.',['supply']);
 if(marketDec!=null&&chainDec!=null){if(marketDec!==chainDec)push('warn','Decimal definitions disagree','Do not treat the supply comparison as like-for-like until decimals match.',['market','supply']);else push('ok','Mint decimals agree',marketDec+' decimals in both records.',['market','supply']);}
 if(delta&&marketDec===chainDec&&marketDec!==null){
  if(delta.equal)push('ok','Supply matches exactly','Exact integer normalization; no floating-point rounding in the comparison.',['market','supply']);
  else push(delta.pct!=null&&delta.pct<1?'info':'warn','Supply records differ',`Absolute gap: ${delta.units} tokens${delta.pct==null?'':` (${delta.pct===0?'less than 0.000001':delta.pct}% of finalized supply)`}. The index and the chain may not be synchronized; the gap alone does not establish an error.`,['market','supply']);
 }
 if(mt){if(!tradeTime)push('info','No valid trade timestamp','Retrieval time is shown separately. Price freshness is unconfirmed.',['market']);
  else if((now.getTime()-new Date(tradeTime))/3600000>=24)push('warn','Last indexed trade is older than 24 hours','This timestamp describes the latest trade in the source, not the provider’s refresh time.',['market']);}
 if(calls.pools&&pools===null)push('warn','Pool data unavailable','No price deviation is calculated without actual quotes.',['pools']);
 else if(calls.pools&&eligible.length===0)push('info','No comparable pools','Pools without comparable USD quotes or with under $1,000 in reserves are excluded.',['pools']);
 if(maxSpread!==null)push(maxSpread>=2?'warn':'ok','Pool quote spread',`Largest gap from ${referenceType==='indexed-price'?'the indexed price':'the median of usable pool quotes'}: ${maxSpread.toFixed(3)}% over ${eligible.length} usable pool quote(s). Not a trade quote.`,['market','pools']);
 return {mode,focus,mint,generatedAt:stamp,attribution:attr,identity:{name:boundedString(mt?.name),symbol:boundedString(mt?.symbol),verified:!!mt},supply:{market:marketAmount,chain:chainAmount,marketDec,chainDec,slot:Number.isSafeInteger(rpc?.context?.slot)?rpc.context.slot:null,delta:marketDec===chainDec&&marketDec!==null?delta:null},market:{price,tradeTime,maxSpread,poolMedian,referenceType},pools,findings,sources:Object.entries(calls).map(([id,c])=>({id,docs:atts[id],status:c.state,at:c.at,error:c.error??null})),notice:'Data verification only. A match does not certify a token or suggest a trade.'};
}
const labels={market:'CoinGecko token data',pools:'CoinGecko pool data',supply:'Solana finalized supply'};
export async function runTrace({mint,mode='demo',focus='full',scenario='normal',load,now=()=>new Date()}){
 if(!mintValid(mint))throw new Error('Enter a valid 32-byte Solana mint address.');
 if(!['live','demo'].includes(mode)||!['full','supply','price'].includes(focus))throw new Error('Choose a valid mode and check.');
 if(mode==='demo'&&mint!==DEMO_MINT)throw new Error('Offline demo contains only the example mint; use live mode for another address.');
 const plan=focus==='supply'?['market','supply']:focus==='price'?['market','pools']:['market','supply','pools'];
 const sample=mode==='demo'?fixtures(scenario):null;
 const rows=await Promise.all(plan.map(async id=>{
  try{const json=sample?sample[id]:await load(id,mint);if(json==null)throw new Error(sample?'Simulated source outage':'No data returned');return [id,{state:sample?'fixture':'ok',at:now().toISOString(),json}];}
  catch(e){return [id,{state:'unavailable',at:now().toISOString(),error:String(e?.message||'Provider unavailable').slice(0,100)}];}
 }));
 const report=reconcile({mint,mode,focus,now:sample?new Date('2026-12-08T08:20:00Z'):now(),calls:Object.fromEntries(rows)});
 if(sample)for(const s of report.sources)s.at=report.generatedAt;
 return {...report,plan:plan.map(id=>({id,label:labels[id]}))};
}
