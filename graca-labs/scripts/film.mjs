import { loadPlaywright } from './pw.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
const { chromium } = loadPlaywright();
// a tiny server for the project root, so film/ and assets/ resolve
const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  try { const f = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); const body = await readFile(f); res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('response', r => r.status() >= 400 && console.log('HTTP', r.status(), r.url()));
await p.goto(url + 'film/index.html?render'); await p.evaluate(() => window.__ready);
const mode = process.argv[2] || 'check';
const S = '/tmp/claude-0/s/468634010707/scratchpad/film/';
if (mode === 'check') {
  const { mkdirSync } = await import('node:fs'); mkdirSync(S, { recursive: true });
  for (const t of (process.argv[3] || '2,4,7,9.5,12,15.5,19,23.5,28,31,33.5,37.5,42,44.5').split(',').map(Number)) {
    await p.evaluate(t => seek(t), t); await p.screenshot({ path: S + `f-${t}.png` });
  }
} else {
  const fps = 30, out = process.argv[3];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < 45 * fps; f++) {
    await p.evaluate(t => seek(t), f / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
await b.close(); server.close();
