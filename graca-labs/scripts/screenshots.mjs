// Capturas a 1440 px e 390 px (primeira dobra e página inteira) em screenshots/.
// Com --frames, guarda também fotogramas da sequência de entrada.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { loadPlaywright } from './pw.mjs';
import { serve } from './serve.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { server, url } = await serve();
const out = join(root, 'screenshots');
mkdirSync(out, { recursive: true });
const { chromium } = loadPlaywright();
const browser = await chromium.launch();

if (process.argv.includes('--frames')) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => sessionStorage.setItem('graca-aberto', '1'));
  await page.goto(url);
  let t = 0;
  for (const ms of [300, 900, 1500, 2400, 4200, 7400]) {
    await page.waitForTimeout(ms - t); t = ms;
    await page.screenshot({ path: join(out, `entrada-${String(ms).padStart(4, '0')}ms.png`) });
  }
  await page.close();
}

for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await page.addInitScript(() => sessionStorage.setItem('graca-aberto', '1'));
  await page.goto(url); await page.waitForLoadState('load');
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  await page.waitForTimeout(3200);                       // fim da sequência de entrada
  await page.screenshot({ path: join(out, `${w}-dobra.png`) });
  // percorrer a página para disparar as revelações, depois voltar ao topo
  for (let y = 0; y < await page.evaluate(() => document.body.scrollHeight); y += h / 2) {
    await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(120);
  }
  await page.waitForTimeout(2000);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, `${w}-pagina.png`), fullPage: true });
  await page.close();
}
await browser.close();
server.close();
console.log('capturas em screenshots/');
