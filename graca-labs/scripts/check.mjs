// Verificações da página construída em dist/: metadados, âncoras, imagem,
// scroll horizontal e texto cortado em vários tamanhos de ecrã.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { loadPlaywright } from './pw.mjs';
import { serve } from './serve.mjs';

const release = process.argv.includes('--release');
const { server, url } = await serve();
const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const problems = [];

for (const pageName of ['', 'calculadora.html', 'contacto.html', 'en/index.html', 'en/calculator.html', 'en/contact.html', 'privacidade.html', 'en/privacy.html']) for (const width of [360, 390, 768, 1024, 1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.addInitScript(() => sessionStorage.setItem('graca-aberto', '1'));
  await page.goto(url + pageName);
  await page.waitForLoadState('load');
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); await page.waitForTimeout(300);
  await page.emulateMedia({ reducedMotion: 'reduce' });   // medir o estado final, sem animação
  const r = await page.evaluate(() => {
    const out = [];
    const de = document.documentElement;
    if (de.scrollWidth > de.clientWidth) out.push(`scroll horizontal (${de.scrollWidth} > ${de.clientWidth})`);
    for (const el of document.querySelectorAll('h1,h2,h3,p,a,li')) {
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible')
        out.push(`texto cortado em <${el.tagName.toLowerCase()}>: ${el.textContent.trim().slice(0, 40)}`);
      const b = el.getBoundingClientRect();
      if (b.width && (b.right > de.clientWidth + 1 || b.left < -1) && !el.closest('.hero__art, [data-carousel]'))
        out.push(`fora do ecrã: <${el.tagName.toLowerCase()}> ${el.textContent.trim().slice(0, 40)}`);
    }
    const img = document.querySelector('.ascii__fallback');
    if (img && (!img.complete || !img.naturalWidth)) out.push('gravura não carregou');
    const h1 = document.querySelector('h1');
    const lines = Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight));
    return { out, h1Lines: lines };
  });
  r.out.forEach(p => problems.push(`[${pageName || 'index'} ${width}px] ${p}`));
  if (r.h1Lines > 3) problems.push(`[${width}px] o H1 ocupa ${r.h1Lines} linhas`);
  await page.close();
}

const page = await browser.newPage();
await page.addInitScript(() => sessionStorage.setItem('graca-aberto', '1'));
  await page.goto(url);
const meta = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  title: document.title,
  desc: document.querySelector('meta[name=description]')?.content,
  anchors: [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href'))
    .filter(h => h.length > 1 && !document.getElementById(h.slice(1))),
  imgDims: [...document.images].filter(i => !i.getAttribute('width') || !i.getAttribute('height')).length,
  imgAlt: [...document.images].filter(i => !i.hasAttribute('alt') || (!i.alt && !i.closest('.footer__mark'))).length,
  contactLinks: [...document.querySelectorAll('a')].filter(a => a.textContent.includes('Contacto') || a.textContent.includes('Vamos conversar')).map(a => a.getAttribute('href')),
}));
if (meta.lang !== 'pt-PT') problems.push('lang não é pt-PT');
if (!meta.title) problems.push('sem <title>');
if (!meta.desc) problems.push('sem meta description');
if (meta.anchors.length) problems.push(`âncoras sem destino: ${meta.anchors.join(', ')}`);
if (meta.imgDims) problems.push('imagem sem width/height');
if (meta.imgAlt) problems.push('imagem sem alt');
if (meta.contactLinks.some(h => h !== 'contacto.html' && !h.startsWith('mailto:'))) problems.push(`links de contacto: ${meta.contactLinks}`);

// Tab order: every link must be reachable by keyboard.
await page.evaluate(() => document.querySelectorAll('a').forEach((a, i) => a.dataset.k = i));
const tabbed = new Set();
for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); const k = await page.evaluate(() => document.activeElement?.dataset?.k); if (k != null) tabbed.add(k); }
const linkCount = await page.locator('a').count();
if (tabbed.size < linkCount) problems.push(`teclado alcança ${tabbed.size} de ${linkCount} links`);

await page.goto(url + 'contacto.html');
meta.pending = await page.evaluate(() => !!document.querySelector('.contact-pending'));
if (meta.pending) {
  const msg = 'falta o endpoint Formspree em site.config.json ou GRACA_FORMSPREE_ENDPOINT';
  release ? problems.push(msg) : console.warn('⚠ ' + msg);
}
await browser.close();
server.close();

if (problems.length) { console.error('✗ ' + problems.join('\n✗ ')); process.exit(1); }
console.log(`✓ checks ok (${linkCount} links, 7 larguras)${release ? ' — pronto para publicar' : ''}`);
