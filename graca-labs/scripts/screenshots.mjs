// Capturas de ecrã a 1440 px e 390 px (primeira dobra e página inteira) em screenshots/.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import { loadPlaywright } from './pw.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(join(root, 'dist', 'index.html')).href;
const out = join(root, 'screenshots');
mkdirSync(out, { recursive: true });
const { chromium } = loadPlaywright();
const browser = await chromium.launch();
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await page.goto(url); await page.waitForLoadState('load');
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  await page.screenshot({ path: join(out, `${w}-dobra.png`) });
  await page.screenshot({ path: join(out, `${w}-pagina.png`), fullPage: true });
  await page.close();
}
await browser.close();
console.log('capturas em screenshots/');
