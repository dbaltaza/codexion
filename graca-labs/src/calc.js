// Calculadora: custo anual de tarefas repetitivas que podiam ser automáticas.
(() => {
  const $ = id => document.getElementById(id);
  const eur = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
  const eurC = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
  const num = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 0, useGrouping: 'always' });
  const dec = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fields = ['pessoas', 'horas', 'custo', 'auto'];
  const KEY = 'graca-calc-v1';

  // repor os valores da última visita, se houver
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) for (const k of [...fields, 'semanas']) if (saved[k] != null) $(k).value = saved[k];
  } catch {}

  // cada slider e o seu campo numérico andam juntos
  for (const f of fields) {
    const n = $(f), r = $(f + '-r');
    r.value = n.value;
    r.addEventListener('input', () => { n.value = r.value; update(); });
    n.addEventListener('input', () => { r.value = n.value; update(); });
  }
  $('semanas').addEventListener('input', update);
  $('calc').addEventListener('submit', e => e.preventDefault());

  const val = id => { const v = parseFloat(String($(id).value).replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : 0; };
  let year = 0;

  function update() {
    const p = val('pessoas'), h = val('horas'), c = val('custo'), a = Math.min(100, val('auto')) / 100, w = Math.min(52, val('semanas') || 45);
    const hours = p * h * a * w;
    year = hours * c;
    const month = year / 12;
    $('r-ano').textContent = eur.format(year);
    $('r-mes').textContent = $('r-mes2').textContent = eur.format(month);
    $('r-horas').textContent = num.format(hours) + ' h';
    const fte = hours / 1800;
    $('r-fte').textContent = fte >= 0.1 ? dec.format(fte) + (fte >= 0.95 && fte < 1.05 ? ' pessoa a tempo inteiro' : ' pessoas a tempo inteiro') : 'menos de 0,1 pessoas';
    bars(month);
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries([...fields, 'semanas'].map(k => [k, $(k).value])))); } catch {}
  }

  // barras em ASCII do custo acumulado
  function bars(month) {
    const steps = [3, 6, 12, 24];
    const rows = steps.map(m => [m, month * m]);
    const max = rows.at(-1)[1] || 1;
    const width = innerWidth < 600 ? 22 : 48;
    const lines = rows.map(([m, v]) => {
      const len = Math.max(v > 0 ? 1 : 0, Math.round(v / max * width));
      return `${String(m).padStart(2)} meses  ${'█'.repeat(len)}${'░'.repeat(width - len)}  ${eur.format(v)}`;
    });
    $('bars').textContent = lines.join('\n');
    $('wait-rows').innerHTML = rows.map(([m, v]) => `<tr><td>${m} meses</td><td>${eur.format(v)}</td></tr>`).join('');
  }

  // acumulado do ano: o custo anual repartido de 1 de janeiro (hora local) até agora
  function tick() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1), end = new Date(now.getFullYear() + 1, 0, 1);
    $('r-tick').textContent = eurC.format(year * (now - start) / (end - start));
  }
  update(); tick();
  setInterval(tick, calm ? 1000 : 250);
  addEventListener('resize', update);
})();
