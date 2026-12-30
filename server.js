const http=require('http'),fs=require('fs'),path=require('path');
const PORT=process.env.PORT||3000;
const SYMS=['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT','XRPUSDT','DOGEUSDT','ADAUSDT','LINKUSDT'];
const FALLBACK={BTCUSDT:97000,ETHUSDT:3400,BNBUSDT:690,SOLUSDT:210,XRPUSDT:2.3,DOGEUSDT:.32,ADAUSDT:.95,LINKUSDT:22};
let cache={t:0,data:null};
async function prices(){
 if(Date.now()-cache.t<1200&&cache.data)return cache.data;
 try{
  const url='https://data-api.binance.vision/api/v3/ticker/24hr?symbols='+encodeURIComponent(JSON.stringify(SYMS));
  const r=await fetch(url,{signal:AbortSignal.timeout(5000)}); if(!r.ok)throw 0;
  const j=await r.json();
  const data=j.map(x=>({symbol:x.symbol,price:+x.lastPrice,change:+x.priceChangePercent,high:+x.highPrice,low:+x.lowPrice,volume:+x.quoteVolume}));
  cache={t:Date.now(),data:{live:true,time:Date.now(),data}}; return cache.data;
 }catch(e){
  const data=SYMS.map(s=>{const p=FALLBACK[s]*(1+(Math.random()-.5)*.001);return{symbol:s,price:p,change:(Math.random()-.5)*4,high:p*1.02,low:p*.98,volume:0}});
  return{live:false,time:Date.now(),data};
 }
}
async function klines(sym,interval){
 try{
  const r=await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=${interval}&limit=150`,{signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw 0; const j=await r.json();
  return j.map(k=>({t:k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4]}));
 }catch(e){
  let p=FALLBACK[sym]||100,now=Date.now();return Array.from({length:150},(_,i)=>{p*=1+(Math.random()-.5)*.004;return{t:now-(150-i)*60000,o:p,h:p*1.001,l:p*.999,c:p}});
 }
}
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://x');
 const json=o=>{res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))};
 if(u.pathname==='/api/prices')return json(await prices());
 if(u.pathname==='/api/klines'){
   const sym=SYMS.includes(u.searchParams.get('symbol'))?u.searchParams.get('symbol'):'BTCUSDT';
   const iv=['1m','5m','15m','1h','4h','1d'].includes(u.searchParams.get('interval'))?u.searchParams.get('interval'):'1m';
   return json({symbol:sym,interval:iv,candles:await klines(sym,iv)});
 }
 if(u.pathname==='/health')return json({ok:true});
 const files=[path.join(__dirname,'index.html'),path.join(__dirname,'public','index.html')];
 const tryFile=i=>fs.readFile(files[i],(e,d)=>{if(e){if(i+1<files.length)tryFile(i+1);else{res.writeHead(500);res.end('missing')}}else{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(d)}});
 tryFile(0);
});
server.listen(PORT,()=>console.log('Profitable Traders on '+PORT));
