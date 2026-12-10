// Graça Labs · Deterministic headless-Chrome CDP film renderer (zero npm deps).
// Modes:
//   node scripts/film.mjs probe [t1,t2,...]   -> beat stills + contact sheet (film/out/probe/sheet.png)
//   node scripts/film.mjs draft               -> 30fps 960x540 draft preview (film/out/draft.mp4)
//   node scripts/film.mjs render [out.mp4]    -> 3-worker parallel 60fps 1920x1080 master + BT.709 + audio mux

import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, sep, extname, join, dirname } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
// Por omissão, o filme de lançamento. O demo: FILM_PAGE=film/demo/index.html FILM_DUR=44 FILM_OUT=film/out/demo
const PAGE = process.env.FILM_PAGE || 'film/index.html';
const OUT_DIR = join(ROOT, process.env.FILM_OUT || join('film', 'out'));
const DUR = parseFloat(process.env.FILM_DUR || '32.0');
const DEFAULT_RENDER = process.env.FILM_RENDER_TO || 'film/graca-labs-launch-en-16x9.mp4';

const CHROME_CANDIDATES = [
  process.env.CHROME_BIN,
  '/Users/dinismarques/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

function findChrome() {
  for (const p of CHROME_CANDIDATES) if (existsSync(p)) return p;
  throw new Error('No headless Chromium / Chrome binary found.');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
  '.wav': 'audio/wav',
};

function startServer() {
  return new Promise(resolveSrv => {
    const srv = createServer(async (req, res) => {
      try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
        const filePath = resolve(ROOT, '.' + pathname);
        if (pathname.includes('\0') || pathname.includes('\\') || !filePath.startsWith(ROOT + sep)) {
          res.writeHead(404).end(); return;
        }
        const body = await readFile(filePath);
        res.writeHead(200, { 'content-type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(body);
      } catch {
        res.writeHead(404).end();
      }
    });
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      resolveSrv({ srv, baseUrl: `http://127.0.0.1:${port}/` });
    });
  });
}

// Minimal deterministic CDP client using Node's native WebSocket
class CDPBrowser {
  constructor(chromeBin, { width = 1920, height = 1080, dpr = 1 } = {}) {
    this.chromeBin = chromeBin;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.id = 0;
    this.pending = new Map();
  }

  async launch(url) {
    const isShell = this.chromeBin.includes('headless_shell');
    const args = [
      ...(isShell ? [] : ['--headless=new']),
      '--remote-debugging-port=0',
      '--no-sandbox',
      '--disable-gpu-sandbox',
      '--deterministic-mode',
      '--run-all-compositor-stages-before-draw',
      '--disable-threaded-animation',
      '--disable-checker-imaging',
      '--font-render-hinting=none',
      '--force-color-profile=srgb',
      '--hide-scrollbars',
      `--window-size=${this.width},${this.height}`,
      'about:blank',
    ];
    this.proc = spawn(this.chromeBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    const wsUrl = await new Promise((ok, no) => {
      let buf = '';
      const timer = setTimeout(() => no(new Error('Timeout waiting for DevTools WebSocket: ' + buf)), 15000);
      this.proc.stderr.on('data', chunk => {
        buf += chunk.toString();
        const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) { clearTimeout(timer); ok(m[1]); }
      });
      this.proc.on('exit', code => { clearTimeout(timer); no(new Error(`Chrome exited (${code}): ${buf}`)); });
    });

    // Discover page target WebSocket
    const port = new URL(wsUrl).port;
    const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
    let page = targets.find(t => t.type === 'page');
    if (!page) {
      page = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`).then(r => r.json());
    }
    this.ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, no) => {
      this.ws.addEventListener('open', ok, { once: true });
      this.ws.addEventListener('error', no, { once: true });
    });
    this.ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { ok, no } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) no(new Error(msg.error.message)); else ok(msg.result);
      }
    });

    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Emulation.setDeviceMetricsOverride', {
      width: this.width, height: this.height, deviceScaleFactor: this.dpr, mobile: false,
    });

    const loadDone = new Promise(ok => {
      const handler = ev => {
        const m = JSON.parse(ev.data);
        if (m.method === 'Page.loadEventFired') {
          this.ws.removeEventListener('message', handler);
          ok();
        }
      };
      this.ws.addEventListener('message', handler);
    });
    await this.send('Page.navigate', { url });
    await loadDone;
    await this.eval(`window.__ready.then(() => {
      document.getAnimations().forEach(a => a.cancel());
      return true;
    })`);
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((ok, no) => {
      this.pending.set(id, { ok, no });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    return res.result?.value;
  }

  async seekAndSnap(t, { format = 'png', quality = 95 } = {}) {
    await this.eval(`new Promise(r => { window.seek(${t}); requestAnimationFrame(() => requestAnimationFrame(() => r(true))); })`);
    const { data } = await this.send('Page.captureScreenshot', {
      format,
      ...(format === 'jpeg' ? { quality } : {}),
      fromSurface: true,
    });
    return Buffer.from(data, 'base64');
  }

  async close() {
    try { this.ws?.close(); } catch {}
    try { this.proc?.kill('SIGKILL'); } catch {}
  }
}

async function runProbe(baseUrl, timesArg) {
  const probeDir = join(OUT_DIR, 'probe');
  await mkdir(probeDir, { recursive: true });
  const times = timesArg
    ? timesArg.split(',').map(Number)
    : process.env.FILM_PAGE ? Array.from({ length: 18 }, (_, i) => +((i + 0.5) * DUR / 18).toFixed(2))
    : [0.3, 1.2, 2.6, 3.4, 4.8, 6.2, 8.6, 11.4, 14.2, 15.85, 16.3, 18.6, 20.8, 22.8, 24.95, 26.8, 28.9, 30.4];
  const chrome = findChrome();
  const b = new CDPBrowser(chrome, { width: 1920, height: 1080, dpr: 1 });
  await b.launch(baseUrl + PAGE + '?render');
  const files = [];
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    const buf = await b.seekAndSnap(t, { format: 'png' });
    const fp = join(probeDir, `p_${String(i).padStart(2, '0')}_${t.toFixed(2)}s.png`);
    await writeFile(fp, buf);
    files.push(fp);
    process.stdout.write(`  captured t=${t.toFixed(2)}s\n`);
  }
  await b.close();

  // Tile into a crisp contact sheet (6x3 for 18 frames)
  const cols = Math.min(6, times.length);
  const rows = Math.ceil(times.length / cols);
  const sheetPath = join(probeDir, 'sheet.png');
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-pattern_type', 'glob', '-i', join(probeDir, 'p_*.png'),
    '-vf', `scale=480:270:flags=lanczos,tile=${cols}x${rows}:padding=4:margin=4:color=#17140f`,
    '-frames:v', '1', sheetPath,
  ]);
  console.log(`Probe complete -> ${sheetPath}`);
}

async function renderChunk(baseUrl, { workerIdx, fStart, fEnd, fps, width, height, outPath, crf = 16, preset = 'medium' }) {
  const chrome = findChrome();
  const b = new CDPBrowser(chrome, { width, height, dpr: 1 });
  await b.launch(baseUrl + PAGE + '?render');

  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-vf', `scale=${width}:${height}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', preset, '-crf', String(crf),
    outPath,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });

  const total = fEnd - fStart;
  for (let f = fStart; f < fEnd; f++) {
    const t = f / fps;
    const buf = await b.seekAndSnap(t, { format: 'jpeg', quality: 96 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - fStart + 1) % 120 === 0 || f === fEnd - 1) {
      console.log(`  [worker ${workerIdx}] ${f - fStart + 1}/${total} frames (t=${t.toFixed(2)}s)`);
    }
  }
  ff.stdin.end();
  await new Promise((ok, no) => ff.on('close', c => c === 0 ? ok() : no(new Error(`ffmpeg chunk ${workerIdx} exited ${c}`))));
  await b.close();
}

async function runFull(baseUrl, outMp4, { fps = 60, width = 1920, height = 1080, workers = 3, crf = 16, preset = 'medium' } = {}) {
  await mkdir(OUT_DIR, { recursive: true });
  const totalFrames = Math.round(DUR * fps);
  const chunkSize = Math.ceil(totalFrames / workers);
  const chunkPaths = [];
  const tasks = [];

  console.log(`Rendering ${totalFrames} frames @ ${fps} fps (${width}x${height}) across ${workers} parallel Chrome workers...`);
  const t0 = Date.now();
  for (let w = 0; w < workers; w++) {
    const fStart = w * chunkSize;
    const fEnd = Math.min(totalFrames, (w + 1) * chunkSize);
    if (fStart >= fEnd) break;
    const cp = join(OUT_DIR, `chunk_${w}.mp4`);
    chunkPaths.push(cp);
    tasks.push(renderChunk(baseUrl, { workerIdx: w + 1, fStart, fEnd, fps, width, height, outPath: cp, crf, preset }));
  }
  await Promise.all(tasks);

  // Concat video chunks
  const listFile = join(OUT_DIR, 'chunks.txt');
  await writeFile(listFile, chunkPaths.map(p => `file '${p}'`).join('\n') + '\n');
  const videoOnly = join(OUT_DIR, 'video_only.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', videoOnly]);

  // Mux with normalized audio if present
  const mixPath = join(OUT_DIR, 'mix.wav');
  await mkdir(dirname(outMp4), { recursive: true });
  if (existsSync(mixPath)) {
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-i', videoOnly, '-i', mixPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
      '-movflags', '+faststart',
      outMp4,
    ]);
    console.log(`Muxed video + audio (${mixPath}) -> ${outMp4}`);
  } else {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', videoOnly, '-c', 'copy', '-movflags', '+faststart', outMp4]);
    console.log(`Encoded video (no audio found at ${mixPath}) -> ${outMp4}`);
  }

  // Cleanup temp chunk files
  for (const cp of chunkPaths) await rm(cp, { force: true });
  await rm(listFile, { force: true });
  await rm(videoOnly, { force: true });

  // Build QA contact sheets (overview + phone-width 360px readability)
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', outMp4,
    '-vf', 'fps=1,scale=320:180:flags=lanczos,tile=8x4:padding=3:margin=3:color=#17140f',
    '-frames:v', '1', join(OUT_DIR, 'contact.png'),
  ]);
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-i', outMp4,
    '-vf', 'fps=0.5,scale=360:202:flags=lanczos,tile=4x4:padding=4:margin=4:color=#17140f',
    '-frames:v', '1', join(OUT_DIR, 'phone.png'),
  ]);

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`Done in ${elapsed}s. QA sheets: film/out/contact.png & film/out/phone.png`);
}

// Main CLI
const mode = process.argv[2] || 'probe';
const { srv, baseUrl } = await startServer();
try {
  if (mode === 'probe') {
    await runProbe(baseUrl, process.argv[3]);
  } else if (mode === 'draft') {
    await runFull(baseUrl, join(OUT_DIR, 'draft.mp4'), { fps: 30, width: 1920, height: 1080, workers: 3, crf: 23, preset: 'veryfast' });
  } else if (mode === 'render') {
    const out = resolve(ROOT, process.argv[3] || DEFAULT_RENDER);
    await runFull(baseUrl, out, { fps: 60, width: 1920, height: 1080, workers: 3, crf: 16, preset: 'medium' });
  } else {
    throw new Error(`Unknown mode: ${mode}. Use probe | draft | render`);
  }
} finally {
  srv.close();
}
