const $=id=>document.getElementById(id);
const labels={market:'CoinGecko token data',supply:'Solana finalized supply',pools:'CoinGecko pool data'};
let latest=null;
const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:5});
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:8});
function amount(value){if(value==null)return 'Unavailable';const [a,b]=String(value).split('.');return a.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(b?'.'+b:'');}
function node(tag,t,cls){const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e}
function addStat(label,value){const item=node('div',undefined,'stat');item.append(node('span',label),node('strong',value));$('stats').append(item)}
function render(r){
 latest=r;$('report').hidden=false;
 $('badge').textContent=r.mode==='demo'?'SIMULATED FIXTURE / NOT LIVE':'LIVE PROVIDERS'+(r.cached?' / CACHED':'');
 $('identity').textContent=r.identity.verified?(r.identity.name||'Known mint')+(r.identity.symbol?' · '+r.identity.symbol:''):'Mint identity unverified';
 $('timestamp').textContent='Report '+r.generatedAt+' · '+r.mint;
 $('stats').replaceChildren();
 if(r.focus!=='price'){addStat('FINALIZED SUPPLY',amount(r.supply.chain));addStat('INDEXED SUPPLY',amount(r.supply.market));}
 if(r.focus!=='supply'){const m=r.market;addStat(m.price==null&&m.poolMedian!=null?'POOL MEDIAN (USD), NOT INDEXED':'INDEXED USD PRICE',m.price!=null?dollars.format(m.price):m.poolMedian!=null?dollars.format(m.poolMedian):'Unavailable');}
 if(r.focus==='supply')addStat('FINALIZED SLOT',r.supply.slot==null?'Unavailable':fmt.format(r.supply.slot));
 if(r.focus==='price'){addStat('LARGEST POOL GAP',r.market.maxSpread==null?'Unavailable':fmt.format(r.market.maxSpread)+'%');addStat('LAST INDEXED TRADE',r.market.tradeTime??'Unavailable');}
 const root=$('findings');root.replaceChildren();
 if(!r.findings.length)root.append(node('p','No supported finding for the selected check. See source trail.'));
 for(const f of r.findings){const p=node('div',undefined,'note');const head=node('div');head.append(node('span',f.kind==='ok'?'MATCH':f.kind==='warn'?'CHECK':'NOTE','pill '+f.kind),node('b',f.title));p.append(head,node('p',f.detail));const cite=node('p',f.evidence.map(id=>labels[id]).join(' + '));p.append(cite);root.append(p);}
 const src=$('sources');src.replaceChildren();
 for(const s of r.sources){const p=node('div',undefined,'source'),a=node('a',labels[s.id]);a.href=s.docs;a.target='_blank';a.rel='noopener';p.append(a,node('p',s.status.toUpperCase()+' · '+s.at+(s.id==='supply'&&r.supply.slot!=null?' · slot '+r.supply.slot:'')));
 if(s.error)p.append(node('p',s.error,'warn'));src.append(p);}
 $('poolsection').hidden=r.focus==='supply';const tb=$('pools');tb.replaceChildren();
 if(!r.pools?.length){const tr=node('tr'),td=node('td',r.pools===null?'Pool data unavailable':'No matching pools');td.colSpan=5;tr.append(td);tb.append(tr);}
 for(const p of r.pools||[]){const tr=node('tr');tr.append(...[p.name,p.side,p.price==null?'Unavailable':dollars.format(p.price),p.reserve==null?'Unavailable':dollars.format(p.reserve),p.excluded?'Excluded':'Included'].map(x=>node('td',x)));tb.append(tr);}
 $('loading').textContent=r.mode==='demo'?'Offline example data only. Switch to Live providers to query actual sources.':r.sources.some(s=>s.status==='unavailable')?'Partial live data. Unavailable values were not estimated.':'';
}
async function run(event){
 event?.preventDefault();$('run').disabled=true;$('loading').textContent='Checking sources…';$('report').hidden=true;latest=null;
 const query=new URLSearchParams({mint:$('mint').value,mode:$('mode').value,focus:$('focus').value,scenario:$('scenario').value});
 try{const res=await fetch('/api/trace?'+query);const data=await res.json();if(!res.ok)throw new Error(data.error||'Request failed');render(data);}
 catch(e){$('loading').textContent=e.message;$('report').hidden=true}
 finally{$('run').disabled=false;}
}
$('mode').addEventListener('change',()=>{$('demo-label').hidden=$('mode').value!=='demo';});
$('form').addEventListener('submit',run);
$('export').addEventListener('click',()=>{if(!latest)return;const url=URL.createObjectURL(new Blob([JSON.stringify(latest,null,2)+'\n'],{type:'application/json'}));const a=node('a');a.href=url;a.download='minttrace-'+latest.mode+'-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);});
run();
