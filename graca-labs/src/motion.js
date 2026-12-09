// Graça Labs — gravura em ASCII e entradas ao fazer scroll.
// Sem este ficheiro, a página mostra a gravura normal e todo o texto.
(() => {
  const RAMP = ' .:-=+*LG#%@';            // do mais claro ao mais denso; G e L de Graça Labs
  let CELL = 0.6;                         // largura/altura de um carácter; medido abaixo
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- revelações ---------------------------------------------------------
  const reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    reveal.forEach(el => io.observe(el));
  } else reveal.forEach(el => el.classList.add('is-in'));

  // ---- ASCII ----------------------------------------------------------------
  const cache = new Map();
  const load = src => cache.get(src) || cache.set(src, new Promise((ok, no) => {
    const img = new Image(); img.onload = () => ok(img); img.onerror = no; img.src = src;
  })).get(src);

  class Ascii {
    constructor(el) {
      this.el = el;
      this.out = el.querySelector('.ascii__out');
      this.crop = (el.dataset.crop || '0,0,1,1').split(',').map(Number);
      this.hero = !el.classList.contains('ascii--detail');
      this.mouse = { x: -1, y: -1, k: 0 };
      this.visible = false;
      load(el.dataset.src).then(img => { this.img = img; this.layout(); this.observe(); });
    }

    // Converte a imagem numa grelha de brilho, com o tamanho de letra que a faz caber.
    layout() {
      const box = this.el.getBoundingClientRect();
      const [cx, cy, cw, ch] = this.crop;
      const sw = this.img.naturalWidth * cw, sh = this.img.naturalHeight * ch;
      const cols = this.hero ? (box.width < 640 ? 150 : 300) : 72;
      const font = (this.hero ? box.width : box.width * 1.1) / (cols * CELL);
      const rows = Math.round(cols * (sh / sw) * CELL);
      const c = document.createElement('canvas'); c.width = cols; c.height = rows;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(this.img, this.img.naturalWidth * cx, this.img.naturalHeight * cy, sw, sh, 0, 0, cols, rows);
      const px = g.getImageData(0, 0, cols, rows).data;
      this.cols = cols; this.rows = rows;
      this.lum = new Float32Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) {
        const l = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255;
        this.lum[i] = Math.min(1, Math.max(0, (l - .06) / .94) ** 0.62 * 1.1);  // o preto do papel fica vazio; meios-tons sobem
      }
      this.noise = new Float32Array(cols * rows).map(() => Math.random());
      this.out.style.fontSize = font.toFixed(2) + 'px';
      this.draw(0);
    }

    draw(t) {
      const { cols, rows, lum, noise, mouse } = this;
      const n = RAMP.length - 1;
      let s = '';
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          let v = lum[i];
          if (v < .035) { s += ' '; continue; }
          // cintilar: cada célula oscila à sua fase
          v += Math.sin(t * .0016 + noise[i] * 40) * .07;
          // o cursor acende a zona à sua volta
          if (mouse.k > 0) {
            const dx = (x - mouse.x) * CELL, dy = y - mouse.y;
            v += mouse.k * .35 * Math.exp(-(dx * dx + dy * dy) / 90);
          }
          s += RAMP[Math.max(1, Math.min(n, Math.round(v * n)))];
        }
        s += '\n';
      }
      this.out.textContent = s;
    }

    observe() {
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) loop(); }).observe(this.el);
      if (this.hero) {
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
  }

  // Medir a proporção real do carácter na fonte monoespaçada deste sistema.
  {
    const probe = document.createElement('pre');
    probe.className = 'ascii__out';
    probe.style.cssText = 'position:absolute;visibility:hidden;font-size:100px';
    probe.textContent = 'G'.repeat(50);
    document.body.appendChild(probe);
    CELL = probe.getBoundingClientRect().width / 50 / 100 || 0.6;
    probe.remove();
  }

  const items = [...document.querySelectorAll('[data-ascii]')].map(el => new Ascii(el));
  let running = false, last = 0;
  function loop() {
    if (calm || running) return;
    running = true;
    requestAnimationFrame(function tick(t) {
      const live = items.filter(a => a.visible && a.lum);
      if (!live.length || document.hidden) { running = false; return; }
      if (t - last > 66) {                         // ~15 fotogramas por segundo chegam
        last = t;
        for (const a of live) {
          a.mouse.k += ((a.mouse.target || 0) - a.mouse.k) * .15;
          a.draw(t);
        }
      }
      requestAnimationFrame(tick);
    });
  }
  document.addEventListener('visibilitychange', loop);

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => items.forEach(a => a.img && a.layout()), 150);
  });
})();
