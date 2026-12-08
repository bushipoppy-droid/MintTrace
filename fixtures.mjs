export const DEMO_MINT='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const P='So11111111111111111111111111111111111111112', T=DEMO_MINT;
const market={data:{attributes:{address:T,name:'USD Coin',symbol:'USDC',decimals:6,total_supply:'8094400123000000.0',normalized_total_supply:'8094400123.0',price_usd:'0.9998',last_trade_timestamp:'1796717640'}}};
const supply={result:{context:{slot:394100100},value:{amount:'8094400223000001',decimals:6,uiAmountString:'8094400223.000001'}}};
const pool=(id,name,base,price,liquidity)=>({id,attributes:{name,reserve_in_usd:liquidity,base_token_price_usd:base?'0.9995':'132.2',quote_token_price_usd:base?'132.3':price},relationships:{base_token:{data:{id:'solana_'+(base?T:P)}},quote_token:{data:{id:'solana_'+(base?P:T)}}}});
const pools={data:[pool('demo1','USDC / SOL',true,'0.9995','185000'),pool('demo2','SOL / USDC',false,'1.0034','128000'),pool('demo3','SOL / USDC (thin pool)',false,'1.082','43')]};
const demos={normal:{market,supply,pools},missing:{market,supply,pools:null},mismatch:{market,supply:{result:{context:{slot:394100101},value:{amount:'7800000000000000',decimals:6,uiAmountString:'7800000000'}}},pools}};
export function fixtures(which){return structuredClone(demos[which]||demos.normal)}
