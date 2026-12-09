// Graça Labs — desenhos em ASCII (gravura e mapas) e entradas ao fazer scroll.
// Sem este ficheiro, a página mostra a gravura normal e todo o texto.
(() => {
  const RAMP = ' .:-=+*LG#%@';            // do mais claro ao mais denso; G e L de Graça Labs
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let CELL = 0.6;                         // largura/altura de um carácter; medido abaixo

  // ---- revelações ---------------------------------------------------------
  const reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    reveal.forEach(el => io.observe(el));
  } else reveal.forEach(el => el.classList.add('is-in'));

  {
    const probe = document.createElement('pre');
    probe.className = 'ascii__out';
    probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px';
    probe.textContent = 'G'.repeat(50);
    document.body.appendChild(probe);
    CELL = probe.getBoundingClientRect().width / 50 / 100 || 0.6;
    probe.remove();
  }

  const cache = new Map();
  const once = (key, make) => cache.get(key) || cache.set(key, make()).get(key);
  const loadImage = src => once(src, () => new Promise((ok, no) => {
    const img = new Image(); img.onload = () => ok(img); img.onerror = no; img.src = src;
  }));
  const loadJSON = src => once(src, () => fetch(src).then(r => r.json()));
  const ease = t => 1 - Math.pow(1 - t, 3);

  // ---- base: uma grelha de brilho desenhada com caracteres -----------------
  class Ascii {
    constructor(el) {
      this.el = el;
      this.out = el.querySelector('.ascii__out');
      this.mouse = { x: -1, y: -1, k: 0, target: 0 };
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
          v += Math.sin(t * .0016 + noise[i] * 40) * .07;        // cintilar
          if (mouse.k > .01) {                                      // o cursor acende
            const dx = (x - mouse.x) * CELL, dy = y - mouse.y;
            v += mouse.k * .35 * Math.exp(-(dx * dx + dy * dy) / 90);
          }
          s += RAMP[Math.max(1, Math.min(n, Math.round(v * n)))];
        }
        s += '\n';
      }
      this.out.textContent = s;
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
      this.crop = (el.dataset.crop || '0,0,1,1').split(',').map(Number);
      this.hero = !el.classList.contains('ascii--detail');
      loadImage(el.dataset.src).then(img => { this.img = img; this.layout(); this.observe(); this.follow(); });
    }
    layout() {
      const box = this.el.getBoundingClientRect();
      const [cx, cy, cw, ch] = this.crop;
      const iw = this.img.naturalWidth, ih = this.img.naturalHeight;
      const sw = iw * cw, sh = ih * ch;
      const cols = this.hero ? (box.width < 640 ? 150 : 300) : 72;
      const rows = Math.round(cols * (sh / sw) * CELL);
      this.sample(cols, rows, (g, w, h) => g.drawImage(this.img, iw * cx, ih * cy, sw, sh, 0, 0, w, h));
      // o preto do papel fica vazio; meios-tons sobem
      for (let i = 0; i < this.lum.length; i++)
        this.lum[i] = Math.min(1, Math.max(0, (this.lum[i] - .06) / .94) ** 0.62 * 1.1);
      const font = (this.hero ? box.width : box.width * 1.1) / (cols * CELL);
      this.out.style.fontSize = font.toFixed(2) + 'px';
      this.draw(0);
    }
    follow() {
      if (!this.hero) return;
      const area = this.el.closest('section');
      area.addEventListener('pointermove', e => {
        const r = this.out.getBoundingClientRect();
        this.mouse.x = (e.clientX - r.left) / r.width * this.cols;
        this.mouse.y = (e.clientY - r.top) / r.height * this.rows;
        this.mouse.target = 1;
      });
      area.addEventListener('pointerleave', () => { this.mouse.target = 0; });
    }
  }

  // ---- mapa (Fig. 1 e 2): costa do Natural Earth, zoom até à marca --------
  class AsciiMap extends Ascii {
    constructor(el) {
      super(el);
      this.mark = el.querySelector('.ascii__mark');
      const nums = s => s.split(',').map(Number);
      this.from = nums(el.dataset.from); this.to = nums(el.dataset.to);
      this.pin = nums(el.dataset.mark); this.label = el.dataset.label;
      this.p = calm ? 1 : 0;                       // progresso do zoom
      loadJSON('assets/mapa-lisboa.json').then(geo => { this.geo = geo; this.layout(); this.observe(); });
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
        // meridianos e paralelos de 1° (ou 0,1° de perto), muito ténues
        const step = span > 3 ? 1 : 0.1;
        g.strokeStyle = 'rgb(28,28,28)'; g.lineWidth = 2;
        g.beginPath();
        for (let x = Math.floor((lon - span) / step) * step; x < lon + span; x += step) { g.moveTo(pt([x, 0])[0], 0); g.lineTo(pt([x, 0])[0], h); }
        for (let y = Math.floor((lat - span) / step) * step; y < lat + span; y += step) { g.moveTo(0, pt([0, y])[1]); g.lineTo(w, pt([0, y])[1]); }
        g.stroke();
        // terra: preenchimento médio, costa clara
        g.beginPath(); this.geo.land.forEach(r => { trace(r); g.closePath(); });
        g.fillStyle = 'rgb(34,34,34)'; g.fill('evenodd');
        g.strokeStyle = 'rgb(255,255,255)'; g.lineWidth = Math.max(3, w / 70); g.stroke();
        // fronteira com Espanha
        g.beginPath(); this.geo.border.forEach(trace);
        g.setLineDash([w / 60, w / 70]); g.strokeStyle = 'rgb(190,190,190)'; g.lineWidth = Math.max(2, w / 160); g.stroke();
        g.setLineDash([]);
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
      if (this.p >= 1 || calm) {
        // anel que pulsa à volta do ponto
        const r = calm ? 2 : 1.5 + ((t / 1000) % 1) * 2.5;   // anel que se afasta e volta
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 6)
          put(Math.round(mx + Math.cos(a) * r * 1.7), Math.round(my + Math.sin(a) * r * .9), '·');
        [...this.label].forEach((c, i) => put(mx + 6 + i, my - 2, c));
      }
      put(mx, my, '@'); put(mx - 1, my, '['); put(mx + 1, my, ']');
      // os caracteres do mapa por baixo da marca e do nome ficam vazios
      this.hole = new Uint8Array(cols * rows);
      grid.forEach((r, y) => r.forEach((c, x) => {
        if (c !== ' ') for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < cols) this.hole[y * cols + x + dx] = 1;
      }));
      this.mark.textContent = grid.map(r => r.join('')).join('\n');
    }

    tick(t) {
      if (this.start != null && this.p < 1) this.p = Math.min(1, Math.max(0, (t - this.start) / 2600));
      this.render(t);
    }
  }


  // ---- workflow (Fig. 3): pedidos que entram, a IA lê, valida e regista ----
  class AsciiFlow extends Ascii {
    constructor(el) {
      super(el);
      this.mark = el.querySelector('.ascii__mark');
      this.steps = [['entrada', 'email·pdf'], ['IA lê', 'extrai'], ['valida', 'regras'], ['regista', 'ERP']];
      this.docs = ['fatura_0412.pdf', 'encomenda_88.eml', 'contrato_v3.pdf', 'pedido_1931.eml', 'recibo_207.pdf'];
      this.lum = true;                              // para o ciclo de animação a considerar
      this.layout(); this.observe();
    }
    layout() {
      const box = this.el.getBoundingClientRect();
      this.cols = box.width < 300 ? 52 : 60;
      this.font = box.width / (this.cols * CELL);
      this.rows = Math.max(9, Math.floor(box.height / this.font));
      this.out.style.fontSize = this.mark.style.fontSize = this.font.toFixed(2) + 'px';
      const gap = 3, n = this.steps.length;
      this.bw = Math.floor((this.cols - gap * (n - 1)) / n);
      this.gap = this.cols - this.bw * n - gap * (n - 1) >= 0 ? gap + Math.floor((this.cols - this.bw * n - gap * (n - 1)) / (n - 1)) : gap;
      this.y0 = Math.floor(this.rows / 2) - 2;
      this.tick(calm ? 2600 : 0);
    }
    grid() { return Array.from({ length: this.rows }, () => Array(this.cols).fill(' ')); }
    tick(t) {
      const { cols, rows, bw, gap, y0, steps } = this;
      const base = this.grid(), top = this.grid();
      const put = (g, x, y, c) => { if (x >= 0 && x < cols && y >= 0 && y < rows) g[y][x] = c; };
      const text = (g, x, y, str) => [...str].forEach((c, i) => put(g, x + i, y, c));
      const cycle = 5200, phase = (t % cycle) / cycle;           // um documento por ciclo
      const stage = Math.min(steps.length - 1, Math.floor(phase * steps.length * 1.15));
      const xs = steps.map((_, i) => i * (bw + gap));
      steps.forEach(([name, sub], i) => {
        const g = i === stage ? top : base, x = xs[i];
        text(g, x, y0, '┌' + '─'.repeat(bw - 2) + '┐');
        text(g, x, y0 + 1, '│' + name.padStart(Math.floor((bw - 2 + name.length) / 2)).padEnd(bw - 2) + '│');
        text(g, x, y0 + 2, '└' + '─'.repeat(bw - 2) + '┘');
        text(base, x + Math.max(0, Math.floor((bw - sub.length) / 2)), y0 + 4, sub);
        if (i < steps.length - 1) {
          for (let k = 0; k < gap - 1; k++) put(base, x + bw + k, y0 + 1, '─');
          put(base, x + bw + gap - 1, y0 + 1, '▸');
        }
      });
      // o pacote corre pela ligação entre a etapa atual e a seguinte
      const local = (phase * steps.length * 1.15) % 1;
      if (stage < steps.length - 1 && local > .55) {
        const k = Math.floor((local - .55) / .45 * gap);
        put(top, xs[stage] + bw + Math.min(gap - 1, k), y0 + 1, '■');
      }
      // ruído de fundo: fila de documentos à espera, à esquerda
      for (let y = 1; y < y0 - 1; y++) for (let x = 0; x < cols; x++)
        if (Math.sin(x * 12.9898 + y * 78.233 + Math.floor(t / 400)) > .985) put(base, x, y, '·');
      const doc = this.docs[Math.floor(t / cycle) % this.docs.length];
      const done = stage === steps.length - 1 ? '  ✓ registado' : '';
      text(top, 0, Math.min(rows - 1, y0 + 6), '› ' + doc + done);
      this.out.textContent = base.map(r => r.join('')).join('\n');
      this.mark.textContent = top.map(r => r.join('')).join('\n');
    }
  }

  const items = [
    ...[...document.querySelectorAll('[data-ascii]')].map(el => new Engraving(el)),
    ...[...document.querySelectorAll('[data-ascii-map]')].map(el => new AsciiMap(el)),
    ...[...document.querySelectorAll('[data-ascii-flow]')].map(el => new AsciiFlow(el)),
  ];

  let running = false, last = 0;
  function loop() {
    if (calm || running) return;
    running = true;
    requestAnimationFrame(function frame(t) {
      const live = items.filter(a => a.visible && a.lum);
      if (!live.length || document.hidden) { running = false; return; }
      if (t - last > 50) { last = t; live.forEach(a => a.tick(t)); }
      requestAnimationFrame(frame);
    });
  }
  document.addEventListener('visibilitychange', loop);

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => items.forEach(a => (a.img || a.geo || a instanceof AsciiFlow) && a.layout()), 150);
  });
})();
