import { loadPlaywright } from './pw.mjs'; import { serve } from './serve.mjs';
import { existsSync } from 'node:fs';
const { chromium } = loadPlaywright(); const { server, url } = await serve();
const browser = await chromium.launch();
const pages = ['index.html','calculadora.html','contacto.html','en/index.html','en/calculator.html','en/contact.html'];
const analyze = () => {
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
  const parse=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return [p[0],p[1],p[2],p.length>3?p[3]:1]};
  const blend=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3]));
  const bgOf=el=>{let layers=[];for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);const c=parse(cs.backgroundColor);if(cs.backgroundImage!=='none')layers.push('img');if(c&&c[3]>0){layers.push(c);if(c[3]===1)break}}
    let base=[241,236,226];for(let i=layers.length-1;i>=0;i--){if(layers[i]==='img')continue;base=blend(layers[i],base)}return {base,img:layers.includes('img')}};
  const out={overflowX:document.documentElement.scrollWidth-innerWidth,height:document.documentElement.scrollHeight,outside:[],lowc:[],small:[],tap:[]};
  const seen=new Set();
  for(const el of document.body.querySelectorAll('*')){
    const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)continue;
    const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;
    const sel=el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).join('.'):'');
    if(r.right>innerWidth+1||r.left<-1){if(!el.closest('pre,.ticker,.marquee'))out.outside.push(sel+` L${Math.round(r.left)} R${Math.round(r.right)}`)}
    const own=[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
    if(own&&!el.closest('pre')){
      const fs=parseFloat(cs.fontSize);const fg=parse(cs.color);const {base,img}=bgOf(el);
      const fgb=blend([fg[0],fg[1],fg[2],fg[3]*(+cs.opacity)],base);
      const L1=lum(fgb),L2=lum(base);const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
      const large=fs>=24||(fs>=18.66&&+cs.fontWeight>=700);
      if(cr<(large?3:4.5)&&r.bottom>0){const k=sel+cs.color;if(!seen.has(k)){seen.add(k);out.lowc.push(`${sel} "${el.textContent.trim().slice(0,30)}" ${cr.toFixed(2)} fs${fs} ${cs.color}${img?' [bg-image]':''}`)}}
      if(fs<12){const k='s'+sel;if(!seen.has(k)){seen.add(k);out.small.push(`${sel} ${fs}px "${el.textContent.trim().slice(0,25)}"`)}}
    }
    if(el.matches('a,button,input,select,textarea,summary,[role=button]')&&(r.width<24||r.height<24)){out.tap.push(`${sel} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent||el.name||'').trim().slice(0,20)}"`)}
  }
  return out;
};
for (const vp of [[1440,900],[390,844],[360,740]]) for (const p of pages) {
  if (vp[0]===360 && p!=='index.html') continue;
  const ctx = await browser.newContext({viewport:{width:vp[0],height:vp[1]}}); const page = await ctx.newPage();
  await page.addInitScript(()=>sessionStorage.setItem('graca-aberto','1'));
  const errs=[],fails=[]; let bytes=0;
  page.on('console',m=>{if(m.type()==='error')errs.push(m.text())}); page.on('pageerror',e=>errs.push('pageerror '+e.message));
  page.on('response',async r=>{if(r.status()>=400)fails.push(r.status()+' '+r.url());try{const b=await r.body();bytes+=b.length}catch{}});
  await page.goto(url+p,{waitUntil:'load'}); await page.waitForTimeout(2500);
  const res=await page.evaluate(analyze);
  console.log(`\n=== ${p} ${vp.join('x')} ===`); console.log(JSON.stringify({...res,errs,fails,bytes},null,1));
  if(p==='index.html'){
    const h=await page.evaluate(()=>{const q=s=>document.querySelector(s)?.getBoundingClientRect();const f=s=>{const r=q(s);return r&&{top:Math.round(r.top),bottom:Math.round(r.bottom)}};
      return {vh:innerHeight,hero:f('.hero'),actions:f('.hero__actions'),estudio:f('#estudio'),h1:f('h1')}});
    console.log('HERO',JSON.stringify(h));
    if(vp[0]===1440){const lcp=await page.evaluate(()=>new Promise(ok=>{new PerformanceObserver(l=>{const e=l.getEntries();ok({t:e.at(-1).startTime,el:e.at(-1).element?.className||e.at(-1).element?.tagName})}).observe({type:'largest-contentful-paint',buffered:true});setTimeout(()=>ok(null),1500)}));console.log('LCP',JSON.stringify(lcp));}
  }
  await ctx.close();
}
// loader
for (const vp of [[1440,900],[390,844]]) {
const ctx=await browser.newContext({viewport:{width:vp[0],height:vp[1]}});const page=await ctx.newPage();
await page.goto(url+'index.html',{waitUntil:'commit'});const t0=Date.now();
const had=await page.waitForSelector('.loader',{state:'attached',timeout:3000}).then(()=>true).catch(()=>false);
await page.waitForSelector('.loader',{state:'detached',timeout:20000}).catch(()=>{});
console.log('LOADER',vp.join('x'),'present',had,'removed after ms',Date.now()-t0);await ctx.close();}
// lang links
const {readFileSync}=await import('node:fs');
for(const p of pages){const h=readFileSync('dist/'+p,'utf8');const m=h.match(/<a class="lang" href="([^"]+)"/);const t=new URL(m[1],'http://x/'+p).pathname.slice(1);console.log('LANG',p,'->',m[1],existsSync('dist/'+t)?'exists':'MISSING');}
await browser.close();server.close();
