import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {runTrace,DEMO_MINT} from './trace.mjs';
import {makeLoader} from './providers.mjs';
try{process.loadEnvFile?.(new URL('./.env',import.meta.url));}catch(e){if(e.code!=='ENOENT')throw e}
const load=makeLoader(), cache=new Map(), inFlight=new Map();let windowSince=Date.now(),liveRuns=0;
const settings={cap:8,ttl:25000};
const routes=new Map([['/',['index.html','text/html; charset=utf-8']],['/style.css',['style.css','text/css; charset=utf-8']],['/panel.js',['panel.js','application/javascript; charset=utf-8']]]);
const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'","Cache-Control":"no-store"};
function send(res,status,body,mime='application/json; charset=utf-8'){res.writeHead(status,{...headers,'Content-Type':mime});res.end(mime.startsWith('application/json')?JSON.stringify(body):body);}
const app=createServer(async(req,res)=>{
 try{
  if(req.method!=='GET')return send(res,405,{error:'Method not allowed'});
  const url=new URL(req.url,'http://localhost');
  if(routes.has(url.pathname)){
   const [file,mime]=routes.get(url.pathname);return send(res,200,await readFile(new URL('./public/'+file,import.meta.url)),mime);
  }
  if(url.pathname==='/health')return send(res,200,{ok:true,mode:'read-only'});
  if(url.pathname!=='/api/trace')return send(res,404,{error:'Not found'});
  const p=url.searchParams, options={mint:p.get('mint')?.trim()||DEMO_MINT,mode:p.get('mode')||'demo',focus:p.get('focus')||'full',scenario:p.get('scenario')||'normal',load};
  if(options.mode!=='live')return send(res,200,await runTrace(options));
  const key=options.mint+'|'+options.focus,now=Date.now();
  if(cache.has(key)&&now-cache.get(key).at<settings.ttl)return send(res,200,{...cache.get(key).result,cached:true});
  if(inFlight.has(key))return send(res,200,await inFlight.get(key));
  if(now-windowSince>=60000){windowSince=now;liveRuns=0;}
  if(liveRuns>=settings.cap||inFlight.size>=3)return send(res,429,{error:'Local demonstration limit reached. Try again in a minute.'});
  liveRuns++;
  const work=runTrace(options);inFlight.set(key,work);
  try{const result=await work;if(result.sources.some(s=>s.status==='ok')){cache.set(key,{at:Date.now(),result});if(cache.size>32)cache.delete(cache.keys().next().value);}return send(res,200,result);}
  finally{inFlight.delete(key);}
 }catch(e){if(e.message?.startsWith('Enter a valid')||e.message?.startsWith('Choose a valid')||e.message?.startsWith('Offline demo'))return send(res,400,{error:e.message});return send(res,500,{error:'Report generation failed.'});}
});
const host=process.env.HOST||'127.0.0.1',port=Number(process.env.PORT||8787);
app.listen(port,host,()=>console.log(`MintTrace ready at http://${host}:${app.address().port}`));
