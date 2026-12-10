import { loadPlaywright } from './pw.mjs'; import { serve } from './serve.mjs';
const { chromium } = loadPlaywright(); const { server, url } = await serve();
const out='/tmp/claude-0/s/468634010707/scratchpad/critA2/';
const b = await chromium.launch();
async function run(name, path, w, h, n){
  const ctx = await b.newContext({viewport:{width:w,height:h}});
  const page = await ctx.newPage();
  await page.addInitScript(() => sessionStorage.setItem('graca-aberto','1'));
  await page.goto(url+path); await page.waitForTimeout(1500);
  const total = await page.evaluate(()=>document.documentElement.scrollHeight);
  console.log(name,total, 'hscroll', await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  const steps = Math.min(n, Math.ceil(total/h));
  for(let i=0;i<steps;i++){
    await page.evaluate(y=>window.scrollTo(0,y), Math.round(i*(total-h)/Math.max(1,steps-1)));
    await page.waitForTimeout(1500);
    await page.screenshot({path:`${out}${name}-${i}.png`});
  }
  await ctx.close();
}
await run('pt-d','',1440,900,9);
await run('en-d','en/',1440,900,6);
await run('pt-m','',390,844,9);
await run('en-m','en/',390,844,5);
await run('calc-d','calculadora.html',1440,900,3);
await run('calc-m','en/calculator.html',390,844,3);
await run('cont-d','contacto.html',1440,900,1);
await run('cont-m','en/contact.html',390,844,1);
await b.close(); server.close();
