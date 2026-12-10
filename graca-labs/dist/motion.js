// Graça Labs — desenhos em ASCII (gravura e mapas) e entradas ao fazer scroll.
// Sem este ficheiro, a página mostra a gravura normal e todo o texto.
(() => {
  const RAMP = ' .:-=+*LG#%@';             // do mais claro ao mais denso; G e L de Graça Labs
  const EN = document.documentElement.lang.startsWith('en');
  // os ficheiros de dados resolvem-se a partir deste script, para funcionar também em /en/
  const BASE = new URL('.', document.currentScript?.src || location.href);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let CELL = 0.6;                         // largura/altura de um carácter; medido abaixo
  const RING_SPEED = 13;                  // linhas por segundo das ondas dos sinos

  // ---- entrada suave -------------------------------------------------------
  // fica até as letras e as imagens estarem prontas (no mínimo 0,6 s, no máximo 2,6 s)
  const root = document.documentElement;
  const ready = new Promise(resolve => {
    if (!root.classList.contains('is-loading')) return resolve();
    const loader = document.querySelector('.loader'), fill = loader.querySelector('.loader__fill');
    // enquanto o ecrã de entrada tapa a página, o foco não pode ir parar por baixo dele
    const behind = [...document.body.children].filter(el => el !== loader);
    behind.forEach(el => { el.inert = true; });
    const set = p => fill.style.setProperty('--p', p);
    requestAnimationFrame(() => set(.35));
    const loaded = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    fonts.then(() => set(.7));
    const done = () => {
      set(1);
      setTimeout(() => {
        loader.classList.add('is-leaving');
        root.classList.remove('is-loading');
        behind.forEach(el => { el.inert = false; });
        try { sessionStorage.setItem('graca-aberto', '1'); } catch {}
        resolve();
        setTimeout(() => loader.remove(), 600);
      }, 300);
    };
    Promise.race([
      Promise.all([loaded, fonts, new Promise(r => setTimeout(r, 600))]),
      new Promise(r => setTimeout(r, 2600)),
    ]).then(done);
  });

  // ---- revelações ---------------------------------------------------------
  const reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    reveal.forEach(el => io.observe(el));

    const calcada = document.querySelector('.calcada');
    if (calcada && !calm) {
      new IntersectionObserver(([entry]) => {
        calcada.classList.toggle('is-visible', entry.isIntersecting);
      }).observe(calcada);
    }
  } else reveal.forEach(el => el.classList.add('is-in'));

  // a largura de um carácter só se mede com a IBM Plex Mono já carregada
  const measure = () => {
    const probe = document.createElement('pre');
    probe.className = 'ascii__out';
    probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px';
    probe.textContent = 'G'.repeat(50);
    document.body.appendChild(probe);
    CELL = probe.getBoundingClientRect().width / 50 / 100 || 0.6;
    probe.remove();
  };
  const fontsReady = (document.fonts ? document.fonts.load('100px "IBM Plex Mono"') : Promise.resolve()).catch(() => {});

  const cache = new Map();
  const once = (key, make) => cache.get(key) || cache.set(key, make()).get(key);
  const loadImage = src => once(src, () => new Promise((ok, no) => {
    const img = new Image(); img.onload = () => ok(img); img.onerror = no; img.src = src;
  }));
  const loadJSON = src => once(src, () => fetch(src).then(r => r.json()));
  const ease = t => 1 - Math.pow(1 - t, 3);
  // ruas-graca.json guarda cada linha como [dx, dy, dx, dy, …] inteiros a partir de origin
  const unpack = geo => {
    if (!geo.origin) return geo;
    const [ox, oy] = geo.origin, k = geo.scale;
    const conv = flat => { const o = []; for (let i = 0; i < flat.length; i += 2) o.push([ox + flat[i] / k, oy + flat[i + 1] / k]); return o; };
    for (const key of ['streets', 'paths', 'buildings', 'green', 'church']) geo[key] = geo[key].map(conv);
    return geo;
  };

  // ---- base: uma grelha de brilho desenhada com caracteres -----------------
  class Ascii {
    constructor(el) {
      this.el = el;
      this.out = el.querySelector('.ascii__out');
      this.mouse = { x: -1, y: -1, k: 0, target: 0 };
      this.shimmer = .07;
      this.visible = false;
    }

    // grelha de cols × rows a partir de um canvas desenhado por paint(g, w, h)
    sample(cols, rows, paint) {
      const S = 4, w = Math.round(cols * CELL * S), h = rows * S;
      const big = this.big || (this.big = document.createElement('canvas'));
      big.width = w; big.height = h;
      const bg = big.getContext('2d');
      bg.fillStyle = '#000'; bg.fillRect(0, 0, w, h);
      paint(bg, w, h);
      const small = this.small || (this.small = document.createElement('canvas'));
      small.width = cols; small.height = rows;
      const g = small.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingQuality = 'high';
      g.drawImage(big, 0, 0, cols, rows);
      const px = g.getImageData(0, 0, cols, rows).data;
      const lum = new Float32Array(cols * rows);
      for (let i = 0; i < lum.length; i++)
        lum[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255;
      if (!this.noise || this.noise.length !== lum.length)
        this.noise = new Float32Array(lum.length).map(() => Math.random());
      this.cols = cols; this.rows = rows; this.lum = lum;
    }

    draw(t) {
      const { cols, rows, lum, noise, mouse } = this;
      const n = RAMP.length - 1;
      let s = '';
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          let v = lum[i];
          if (v < .035 || (this.hole && this.hole[i])) { s += ' '; continue; }
          // nos mapas a terra é um pontilhado esparso, para a costa e as ruas sobressaírem
          if (this.sparse && v < .1) { s += v > .03 && noise[i] < .55 ? '.' : ' '; continue; }   // mar vazio, terra pontilhada
          v += Math.sin(t * .0016 + noise[i] * 40) * this.shimmer;  // cintilar
          if (mouse.k > .01) {                                      // o cursor acende
            const dx = (x - mouse.x) * CELL, dy = y - mouse.y;
            v += mouse.k * .35 * Math.exp(-(dx * dx + dy * dy) / 90);
          }
          s += RAMP[Math.max(1, Math.min(n, Math.round(v * n)))];
        }
        s += '\n';
      }
      this.out.textContent = s;
      if (!this.drawn && s.trim()) { this.drawn = true; this.out.classList.add('is-drawn'); }
    }

    tick(t) { this.mouse.k += (this.mouse.target - this.mouse.k) * .15; this.draw(t); }

    observe() {
      new IntersectionObserver(([e]) => {
        this.visible = e.isIntersecting;
        if (this.visible) { this.onVisible?.(); loop(); }
      }).observe(this.el);
    }
  }

  // ---- gravura (hero e Fig. 3) -------------------------------------------
  class Engraving extends Ascii {
    constructor(el) {
      super(el);
      this.cropLg = (el.dataset.crop || '0,0,1,1').split(',').map(Number);
      this.cropSm = el.dataset.cropSm ? el.dataset.cropSm.split(',').map(Number) : this.cropLg;
      this.hero = !el.classList.contains('ascii--detail');
      this.rings = [];
      loadImage(el.dataset.src).then(img => { this.img = img; this.layout(); this.observe(); this.follow(); });
    }
    layout() {
      const box = this.el.getBoundingClientRect();
      this.crop = innerWidth < 640 ? this.cropSm : this.cropLg;   // no telemóvel, só as torres
      const [cx, cy, cw, ch] = this.crop;
      const iw = this.img.naturalWidth, ih = this.img.naturalHeight;
      const sw = iw * cw, sh = ih * ch;
      const cols = this.hero ? Math.max(100, Math.min(210, Math.round(box.width / 2.8))) : 72;
      const font = (this.hero ? box.width : box.width * 1.1) / (cols * CELL);
      const naturalRows = Math.round(cols * (sh / sw) * CELL);
      const skyRatio = .04;
      const rows = this.hero
        ? Math.max(1, Math.min(naturalRows, Math.floor(box.height / font / (1 + skyRatio))))
        : naturalRows;
      this.sample(cols, rows, (g, w, h) => g.drawImage(this.img, iw * cx, ih * cy, sw, sh, 0, 0, w, h));
      // o preto do papel fica vazio; meios-tons sobem
      const cutoff = this.hero ? .045 : .06;
      const gamma = this.hero ? .46 : .62;
      for (let i = 0; i < this.lum.length; i++)
        this.lum[i] = Math.min(1, Math.max(0, (this.lum[i] - cutoff) / (1 - cutoff)) ** gamma * 1.1);
      this.out.style.fontSize = font.toFixed(2) + 'px';
      if (this.hero) { this.addSky(Math.floor(rows * skyRatio)); this.findTowers(); }
      this.draw(calm || !this.hero ? 0 : -1);
    }

    // céu vazio por cima da gravura, para as ondas dos sinos terem onde crescer
    addSky(pad) {
      const lum = new Float32Array((this.rows + pad) * this.cols);
      lum.set(this.lum, pad * this.cols);
      this.lum = lum; this.rows += pad;
      this.noise = new Float32Array(lum.length).map(() => Math.random());
    }

    // os dois topos das torres: as células claras mais altas, afastadas entre si
    findTowers() {
      const { cols, rows, lum } = this, top = new Array(cols).fill(rows);
      for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) if (lum[y * cols + x] > .3) { top[x] = y; break; }
      const order = [...top.keys()].sort((a, b) => top[a] - top[b]);
      const a = order[0], b = order.find(x => Math.abs(x - a) > cols * .08);
      // cada onda morre antes de chegar à borda mais próxima (o lado direito e o fundo já se desvanecem)
      const reach = (x, y) => Math.min(x * CELL, (cols * .78 - x) * CELL, y, rows * .8 - y);
      this.towers = [a, b].filter(x => x != null).map(x => ({ x, y: top[x], max: Math.max(6, reach(x, top[x]) - 1.5) }));
    }

    onVisible() { if (this.hero && this.t0 == null) { this.t0 = Infinity; ready.then(() => { this.t0 = performance.now(); }); } }

    tick(t) {
      this.mouse.k += (this.mouse.target - this.mouse.k) * .15;
      if (!this.hero) return this.draw(t);
      // sinos: de 5 em 5 s uma das torres solta uma onda pelo céu
      const beat = Math.floor((t - this.t0 - 1800) / 5000);
      if (beat >= 0 && beat !== this.beat && this.towers?.length) {
        this.beat = beat;
        const tw = this.towers[beat % this.towers.length];
        for (let k = 0; k < 3; k++) this.rings.push({ ...tw, t0: t + k * 420 });
      }
      this.rings = this.rings.filter(r => (t - r.t0) / 1000 * RING_SPEED < r.max);
      this.drawHero(t);
    }

    drawHero(t) {
      const { cols, rows, lum, noise, mouse, rings } = this;
      const n = RAMP.length - 1, age = t - this.t0;
      const intro = Math.max(0, Math.min(1, age / 2200));              // a gravura revela-se da esquerda, por baixo
      const sweep = ((t / 9000) % 1) * 1.8 - .4;          // uma faixa de luz atravessa a gravura
      let s = '';
      for (let y = 0; y < rows; y++) {
        // árvores (metade de baixo) balançam com o vento
        const wind = y > rows * .42 ? Math.round(Math.sin(t * .0011 + y * .21) * 1.2 * ((y / rows) - .42) * 2.2) : 0;
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const sx = Math.max(0, Math.min(cols - 1, x + wind));
          let v = lum[y * cols + sx];
          // ondas dos sinos
          let ring = 0;
          for (const r of rings) {
            const a = (t - r.t0) / 1000; if (a < 0) continue;
            const dx = (x - r.x) * CELL, dy = y - r.y, d = Math.sqrt(dx * dx + dy * dy);
            const rad = a * RING_SPEED, off = Math.abs(d - rad);
            if (off < 1.4) ring += (1 - off / 1.4) * (1 - rad / r.max) ** 1.5 * .6;
          }
          if (v < .035 && ring < .12) { s += ' '; continue; }
          if (v < .035) { s += ring > .3 ? '-' : (ring > .2 ? ':' : '.'); continue; }
          // revelação inicial: cada célula passa por caracteres soltos antes de assentar
          if (intro < 1) {
            const k = noise[i] * .35 + x / cols * .45 + (1 - y / rows) * .2;
            if (intro < k * .85) { s += ' '; continue; }
            if (intro < k * .85 + .14) { s += RAMP[1 + ((noise[i] * 997 + t * .05) | 0) % n]; continue; }
          }
          v += Math.sin(t * .0016 + noise[i] * 40) * .07;
          const u = x / cols + y / rows * .35;
          v += .22 * Math.exp(-(((u - sweep) / .05) ** 2));
          v += ring;
          if (mouse.k > .01) {
            const dx = (x - mouse.x) * CELL, dy = y - mouse.y, d2 = dx * dx + dy * dy;
            v += mouse.k * .65 * Math.exp(-d2 / 160);
            // perto do cursor os caracteres baralham-se
            if (d2 < 55 && noise[(i + ((t / 90) | 0)) % noise.length] > .6) { s += RAMP[1 + ((noise[i] * 131 + t * .02) | 0) % n]; continue; }
          }
          s += RAMP[Math.max(1, Math.min(n, Math.round(v * n)))];
        }
        s += '\n';
      }
      this.out.textContent = s;
      if (!this.drawn && s.trim()) { this.drawn = true; this.out.classList.add('is-drawn'); }
    }

    draw(t) {
      if (t < 0) { this.out.textContent = ''; return; }   // à espera da revelação
      super.draw(t);
    }

    follow() {
      if (!this.hero || calm) return;
      const area = this.el.closest('section');
      let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
      const move = () => {
        px += (tx - px) * .08; py += (ty - py) * .08;
        const scroll = Math.min(innerHeight, scrollY) * .12;
        this.out.style.transform = `translate3d(${px.toFixed(2)}px, ${(py + scroll).toFixed(2)}px, 0)`;
        raf = Math.abs(tx - px) + Math.abs(ty - py) > .1 ? requestAnimationFrame(move) : 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(move); };
      area.addEventListener('pointermove', e => {
        const r = this.out.getBoundingClientRect();
        this.mouse.x = (e.clientX - r.left) / r.width * this.cols;
        this.mouse.y = (e.clientY - r.top) / r.height * this.rows;
        this.mouse.target = 1;
        tx = (e.clientX / innerWidth - .5) * -18; ty = (e.clientY / innerHeight - .5) * -10;
        kick();
      });
      area.addEventListener('pointerleave', () => { this.mouse.target = 0; tx = ty = 0; kick(); });
      addEventListener('scroll', kick, { passive: true });
    }
  }

  // ---- mapa (Fig. 1 e 2): costa do Natural Earth, zoom até à marca --------
  class AsciiMap extends Ascii {
    constructor(el) {
      super(el);
      this.mark = el.querySelector('.ascii__mark');
      this.sparse = true; this.shimmer = .03;
      const nums = s => s.split(',').map(Number);
      this.from = nums(el.dataset.from); this.to = nums(el.dataset.to);
      this.pin = nums(el.dataset.mark); this.label = el.dataset.label;
      this.p = calm ? 1 : 0;                       // progresso do zoom
      loadJSON(el.dataset.geo || new URL('assets/mapa-lisboa.json', BASE).href).then(geo => { this.geo = unpack(geo); this.layout(); this.observe(); });
    }
    onVisible() { if (this.start == null && !calm) this.start = performance.now() + 250; }

    view() {
      const k = ease(Math.min(1, Math.max(0, this.p)));
      const [a, b] = [this.from, this.to];
      // a escala interpola-se em logaritmo para o zoom parecer constante
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.exp(Math.log(a[2]) + (Math.log(b[2]) - Math.log(a[2])) * k)];
    }

    layout() {
      const box = this.el.getBoundingClientRect();
      this.cols = box.width < 300 ? 56 : 64;
      this.font = box.width / (this.cols * CELL);
      this.rows = Math.max(8, Math.floor(box.height / this.font));
      this.out.style.fontSize = this.mark.style.fontSize = this.font.toFixed(2) + 'px';
      this.render(0);
    }

    render(t) {
      const [lon, lat, span] = this.view();
      const cos = Math.cos(lat * Math.PI / 180);
      let pt;
      this.sample(this.cols, this.rows, (g, w, h) => {
        const k = w / (span * cos);
        pt = ([x, y]) => [w / 2 + (x - lon) * cos * k, h / 2 - (y - lat) * k];
        const trace = ring => { ring.forEach((c, i) => { const [x, y] = pt(c); i ? g.lineTo(x, y) : g.moveTo(x, y); }); };
        if (this.geo.streets) {
          // escala de rua: só ruas e caminhos, a igreja cheia
          const poly = (list, fill) => { g.beginPath(); list.forEach(r => { trace(r); g.closePath(); }); g.fillStyle = fill; g.fill(); };
          const line = (list, color, width) => { g.beginPath(); list.forEach(trace); g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
          line(this.geo.streets, 'rgb(140,140,140)', Math.max(3, w / 140));
          poly(this.geo.church, 'rgb(255,255,255)');
          line(this.geo.church, 'rgb(255,255,255)', Math.max(3, w / 120));
        } else {
          // sem grelha: a terra fica num pontilhado ténue e a costa a claro, para ler bem parado
          g.beginPath(); this.geo.land.forEach(r => { trace(r); g.closePath(); });
          g.fillStyle = 'rgb(22,22,22)'; g.fill('evenodd');
          g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = Math.max(3, w / 70); g.stroke();
          // fronteira com Espanha
          g.beginPath(); this.geo.border.forEach(trace);
          g.setLineDash([w / 60, w / 70]); g.strokeStyle = 'rgb(190,190,190)'; g.lineWidth = Math.max(2, w / 160); g.stroke();
          g.setLineDash([]);
        }
      });
      // posição da marca em células
      const [mx, my] = pt(this.pin);
      this.mx = Math.round(mx / (this.cols * CELL * 4) * this.cols);
      this.my = Math.round(my / (this.rows * 4) * this.rows);
      this.drawMark(t);
      this.draw(t);
    }

    drawMark(t) {
      const { cols, rows, mx, my } = this;
      const grid = Array.from({ length: rows }, () => Array(cols).fill(' '));
      const put = (x, y, c) => { if (x >= 0 && x < cols && y >= 0 && y < rows) grid[y][x] = c; };
      const plain = this.el.dataset.pin === 'shape';   // a forma desenhada já é a marca
      const labelAt = plain ? [mx + 7, my] : [mx + 6, my - 2];
      const label = plain ? '◂ ' + this.label : this.label;
      if (this.p >= 1 || calm) {
        if (!plain) {
          const r = calm ? 2 : 1.5 + ((t / 1000) % 1) * 2.5;   // anel que se afasta e volta
          for (let a = 0; a < Math.PI * 2; a += Math.PI / 6)
            put(Math.round(mx + Math.cos(a) * r * 1.7), Math.round(my + Math.sin(a) * r * .9), '·');
        }
        [...label].forEach((c, i) => put(labelAt[0] + i, labelAt[1], c));
      }
      if (!plain) { put(mx, my, '@'); put(mx - 1, my, '['); put(mx + 1, my, ']'); }
      // os caracteres do mapa por baixo da marca e do nome ficam vazios
      this.hole = new Uint8Array(cols * rows);
      grid.forEach((r, y) => r.forEach((c, x) => {
        if (c !== ' ' && c !== '·') for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < cols) this.hole[y * cols + x + dx] = 1;
      }));
      this.mark.textContent = grid.map(r => r.join('')).join('\n');
    }

    tick(t) {
      if (this.start != null && this.p < 1) this.p = Math.min(1, Math.max(0, (t - this.start) / 2600));
      this.render(t);
    }
  }


  // ---- zoom contínuo com o scroll: de Portugal à igreja ---------------------
  // um só mapa preso ao lado dos passos; o scroll decide a escala
  class ZoomMap extends Ascii {
    constructor(root) {
      const el = root.querySelector('.zoom__map');
      super(el);
      this.root = root;
      this.mark = el.querySelector('.ascii__mark');
      this.sparse = true; this.shimmer = .03;
      this.p = 1;                                   // a marca e o nome mostram-se sempre
      this.s = 0;                                   // progresso do scroll, 0 a 1
      this.xEl = root.querySelector('.zoom__x');
      this.whereEl = root.querySelector('.zoom__where');
      this.knob = root.querySelector('.zoom__knob');
      this.steps = [...root.querySelectorAll('[data-step]')];
      const fmt = new Intl.NumberFormat(EN ? 'en-GB' : 'pt-PT', { maximumFractionDigits: 0 });
      this.fmt = n => fmt.format(n).replace(/\s/g, '\u202f');
      Promise.all([loadJSON(new URL('assets/mapa-lisboa.json', BASE).href), loadJSON(new URL('assets/ruas-graca.json', BASE).href)]).then(([land, streets]) => {
        this.geo = unpack(land); this.streets = unpack(streets);
        this.layout(); this.observe(); this.scroll();
        addEventListener('scroll', () => this.queue(), { passive: true });
      });
    }
    queue() { if (!this.q) this.q = requestAnimationFrame(() => { this.q = 0; this.scroll(); }); }

    scroll() {
      // o mapa acompanha os passos: 0 quando o primeiro está no meio da zona livre, 1 quando é o último
      const stage = this.el.parentElement.getBoundingClientRect();
      const narrow = matchMedia('(max-width: 59.99em)').matches;
      const mid = narrow ? (Math.max(0, stage.bottom) + innerHeight) / 2 : innerHeight / 2;
      const c = this.steps.map(li => { const b = li.getBoundingClientRect(); return b.top + b.height / 2; });
      let s = (mid - c[0]) / (c[c.length - 1] - c[0]);
      s = Math.min(1, Math.max(0, s));
      let active = 0, best = Infinity;
      c.forEach((y, i) => { const d = Math.abs(y - mid); if (d < best) { best = d; active = i; } });
      if (calm) s = active / (this.steps.length - 1);   // sem movimento contínuo: salta de escala em escala
      this.s = s;
      this.render(performance.now());
    }

    view() {
      // as pontas ficam paradas um pouco; pelo meio, a escala desce em logaritmo por três paragens
      const q = Math.min(1, Math.max(0, (this.s - .04) / .92));
      const keys = [[0, Math.log(13)], [.5, Math.log(.5)], [1, Math.log(.0052)]];
      const [a, b] = q < .5 ? [keys[0], keys[1]] : [keys[1], keys[2]];
      const span = Math.exp(a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]));
      // o centro aproxima-se da Graça na mesma proporção da escala, como um zoom para um ponto
      const G = [-9.1310, 38.7165], C = [-8.1, 39.6], k = span / 13;
      return [G[0] + (C[0] - G[0]) * k, G[1] + (C[1] - G[1]) * k, span];
    }

    render(t) {
      if (!this.geo || !this.cols) return;
      const [lon, lat, span] = this.view();
      const cos = Math.cos(lat * Math.PI / 180);
      const street = Math.min(1, Math.max(0, (.08 - span) / .05));
      // marca, nome e legenda mudam com a escala
      if (span > 1.5) { this.pin = [-9.139, 38.722]; this.label = EN ? 'Lisbon' : 'Lisboa'; this.el.dataset.pin = ''; }
      else if (span > .03) { this.pin = [-9.1307, 38.7163]; this.label = 'Graça'; this.el.dataset.pin = ''; }
      else { this.pin = [-9.13095, 38.71639]; this.label = EN ? 'Graça Church' : 'Igreja da Graça'; this.el.dataset.pin = 'shape'; }
      this.xEl.textContent = '×' + this.fmt(13 / span);
      this.whereEl.textContent = EN
        ? (span > 1.5 ? 'Portugal, the whole process' : span > .03 ? 'Lisbon, one workflow' : 'Largo da Graça, the task')
        : (span > 1.5 ? 'Portugal, o processo inteiro' : span > .03 ? 'Lisboa, um workflow' : 'Largo da Graça, a tarefa');
      this.knob.style.left = (this.s * 100).toFixed(1) + '%';
      let pt;
      this.sample(this.cols, this.rows, (g, w, h) => {
        const k = w / (span * cos);
        pt = ([x, y]) => [w / 2 + (x - lon) * cos * k, h / 2 - (y - lat) * k];
        const trace = ring => { ring.forEach((c, i) => { const [x, y] = pt(c); i ? g.lineTo(x, y) : g.moveTo(x, y); }); };
        // no bairro, o pontilhado da terra apaga-se para as ruas se lerem
        const land = Math.round(22 * (1 - street));
        g.beginPath(); this.geo.land.forEach(r => { trace(r); g.closePath(); });
        g.fillStyle = `rgb(${land},${land},${land})`; g.fill('evenodd');
        g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = Math.max(3, w / 70); g.stroke();
        g.beginPath(); this.geo.border.forEach(trace);
        g.setLineDash([w / 60, w / 70]); g.strokeStyle = 'rgb(190,190,190)'; g.lineWidth = Math.max(2, w / 160); g.stroke();
        g.setLineDash([]);
        if (street > 0) {
          // as ruas aparecem por cima da terra quando a escala chega ao bairro
          g.beginPath(); this.streets.streets.forEach(trace);
          g.strokeStyle = `rgba(140,140,140,${street})`; g.lineWidth = Math.max(3, w / 140); g.lineCap = g.lineJoin = 'round'; g.stroke();
          g.beginPath(); this.streets.church.forEach(r => { trace(r); g.closePath(); });
          g.fillStyle = `rgba(255,255,255,${street})`; g.fill();
          g.strokeStyle = `rgba(255,255,255,${street})`; g.lineWidth = Math.max(3, w / 120); g.stroke();
        }
      });
      const [mx, my] = pt(this.pin);
      this.mx = Math.round(mx / (this.cols * CELL * 4) * this.cols);
      this.my = Math.round(my / (this.rows * 4) * this.rows);
      this.drawMark(t);
      this.draw(t);
    }
    tick(t) { this.render(t); }
  }
  ZoomMap.prototype.layout = AsciiMap.prototype.layout;
  ZoomMap.prototype.drawMark = AsciiMap.prototype.drawMark;

  // ---- cartões dos exemplos: o azulejo, o arco e o símbolo do SVG, em caracteres --
  class Glyph extends Ascii {
    constructor(el) {
      super(el);
      this.shimmer = .05;
      // pinta o SVG do cartão a claro sobre preto: azulejo ténue, arco vazio, símbolo cheio
      const svg = el.querySelector('svg').cloneNode(true);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svg.setAttribute('viewBox', '16 30 128 160');           // aproxima o arco e o símbolo
      svg.setAttribute('width', 560); svg.setAttribute('height', 700);
      svg.setAttribute('style', 'color:#808080');
      svg.insertAdjacentHTML('afterbegin', '<style>.ind__arch{fill:#000}.ind__glyph{stroke:#fff;stroke-width:5}</style>');
      const img = new Image();
      img.onload = () => { this.img = img; this.layout(); this.observe(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML);
    }
    layout() {
      const box = this.el.getBoundingClientRect();
      if (!box.width) return;
      const font = 9, cols = Math.floor(box.width / (font * CELL)), rows = Math.floor(box.height / font);
      this.sample(cols, rows, (g, w, h) => {                   // cobre o cartão sem deformar
        const k = Math.max(w / this.img.width, h / this.img.height);
        g.drawImage(this.img, (w - this.img.width * k) / 2, (h - this.img.height * k) / 2, this.img.width * k, this.img.height * k);
      });
      this.out.style.fontSize = font + 'px';
      this.draw(0);
    }
  }

  let items = [];
  fontsReady.then(() => {
    measure();
    items = [
      ...[...document.querySelectorAll('[data-ascii]')].map(el => new Engraving(el)),
      ...[...document.querySelectorAll('[data-ascii-map]')].map(el => new AsciiMap(el)),
      ...[...document.querySelectorAll('[data-zoom]')].map(el => new ZoomMap(el)),
      ...[...document.querySelectorAll('[data-ascii-glyph]')].map(el => new Glyph(el)),
    ];
  });

  // botão para parar as animações (WCAG 2.2.2); a escolha fica guardada
  let paused = false;
  try { paused = localStorage.getItem('graca-motion') === 'off'; } catch {}
  const toggle = document.getElementById('motion-toggle');
  if (toggle && !calm) {
    const label = () => { toggle.textContent = paused ? (EN ? 'Resume animation' : 'Retomar animação') : (EN ? 'Pause animation' : 'Pausar animação'); };
    toggle.hidden = false; label(); document.documentElement.classList.toggle('motion-off', paused);
    toggle.addEventListener('click', () => {
      paused = !paused; label(); document.documentElement.classList.toggle('motion-off', paused);
      try { localStorage.setItem('graca-motion', paused ? 'off' : 'on'); } catch {}
      if (!paused) loop();
    });
  }

  let running = false, last = 0;
  function loop() {
    if (calm || paused || running) return;
    running = true;
    requestAnimationFrame(function frame(t) {
      const live = items.filter(a => a.visible && a.lum);
      if (!live.length || document.hidden || paused) { running = false; return; }
      if (t - last > 50) { last = t; live.forEach(a => a.tick(t)); }
      requestAnimationFrame(frame);
    });
  }
  document.addEventListener('visibilitychange', loop);

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => items.forEach(a => (a.img || a.geo) && a.layout()), 150);
  });
})();

// hora de Lisboa (contacto e fecho)
(() => {
  const els = document.querySelectorAll('.lisboa-hora');
  if (!els.length) return;
  const fmt = new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit' });
  const set = () => { const d = new Date(); els.forEach(el => { el.textContent = fmt.format(d); el.dateTime = d.toISOString(); }); };
  set(); setInterval(set, 15000);
})();
