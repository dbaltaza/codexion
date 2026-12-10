// Calculadora: custo anual de tarefas repetitivas que podiam ser automáticas.
(() => {
  const $ = id => document.getElementById(id);
  const en = document.documentElement.lang.startsWith('en');
  const LOC = en ? 'en-GB' : 'pt-PT';
  const T = en
    ? { range: (a, b, c) => `Use a value between ${a} and ${b}. It is now ${c}.`, year: 'Cost per year', months: 'months',
        fte1: ' full-time person', fteN: ' full-time people', fteLow: 'less than 0.1 people' }
    : { range: (a, b, c) => `Use um valor entre ${a} e ${b}. Ficou ${c}.`, year: 'Custo por ano', months: 'meses',
        fte1: ' pessoa a tempo inteiro', fteN: ' pessoas a tempo inteiro', fteLow: 'menos de 0,1 pessoas' };
  const eur = new Intl.NumberFormat(LOC, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
  const eurC = new Intl.NumberFormat(LOC, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
  const num = new Intl.NumberFormat(LOC, { maximumFractionDigits: 0, useGrouping: 'always' });
  const dec = new Intl.NumberFormat(LOC, { maximumFractionDigits: 1 });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fields = ['pessoas', 'horas', 'custo', 'auto'];
  const inputs = [...fields, 'semanas'];
  const KEY = 'graca-calc-v1';
  const industryExamples = {
    hospitality: { pessoas: 3, horas: 7, custo: 20, auto: 60, semanas: 48 },
    clinic: { pessoas: 4, horas: 8, custo: 24, auto: 50, semanas: 46 },
    office: { pessoas: 5, horas: 8, custo: 28, auto: 55, semanas: 45 },
  };
  const audit = $('calc-audit');
  const auditPath = audit.getAttribute('href');

  // repor os valores da última visita, se houver
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) for (const k of inputs) if (saved[k] != null) $(k).value = en ? String(saved[k]) : String(saved[k]).replace('.', ',');
  } catch {}

  // valor de um campo dentro do seu min e max; vazio ou inválido usa o último valor bom
  const last = {};
  const parse = t => parseFloat(en ? String(t).replace(/[\s,]/g, '') : String(t).replace(/\s|\.(?=\d{3}\b)/g, '').replace(',', '.'));
  const show = (id, v) => id === 'pessoas' || id === 'semanas' ? String(Math.round(v)) : en ? String(v) : String(v).replace('.', ',');
  const val = id => {
    const el = $(id), raw = parse(el.value), v = id === 'pessoas' || id === 'semanas' ? Math.round(raw) : raw;
    if (!Number.isFinite(v)) return last[id] ?? +el.defaultValue;
    return (last[id] = Math.min(+el.max, Math.max(+el.min, v)));
  };
  // ao sair do campo, corrige o número e diz porquê
  const fix = id => {
    const el = $(id), raw = parse(el.value), ok = val(id);
    const note = el.closest('.field').querySelector('.field__error');
    const out = !Number.isFinite(raw) || raw !== ok;
    el.value = show(id, ok);
    const r = $(id + '-r'); if (r) r.value = ok;
    el.setAttribute('aria-invalid', String(out));
    note.textContent = out ? T.range(num.format(+el.min), num.format(+el.max), show(id, ok)) : '';
    update();
  };
  for (const id of inputs) {
    const note = document.createElement('p');
    note.className = 'field__error'; note.id = id + '-erro'; note.setAttribute('aria-live', 'polite');
    $(id).setAttribute('aria-describedby', note.id);
    $(id).closest('.field__row').after(note);
    $(id).addEventListener('change', () => fix(id));
  }

  // cada slider e o seu campo numérico andam juntos
  for (const f of fields) {
    const n = $(f), r = $(f + '-r');
    r.value = val(f);
    r.addEventListener('input', () => { n.value = show(f, +r.value); n.closest('.field').querySelector('.field__error').textContent = ''; update(); });
    n.addEventListener('input', () => { if (n.value !== '') r.value = val(f); update(); });
  }
  $('semanas').addEventListener('input', update);
  $('calc').addEventListener('submit', e => e.preventDefault());
  // a nota de exemplo sai assim que a pessoa mexe num valor
  const ex = $('r-example');
  const used = () => { if (ex) ex.hidden = true; };
  $('calc').addEventListener('input', used, { once: true });

  function applyValues(values) {
    for (const id of inputs) {
      const el = $(id); el.value = show(id, values[id]); delete last[id];
      const r = $(id + '-r'); if (r) r.value = values[id];
      el.closest('.field').querySelector('.field__error').textContent = '';
      el.removeAttribute('aria-invalid');
    }
    update();
  }
  const presets = $('presets');
  for (const button of presets.querySelectorAll('[data-preset]')) {
    button.addEventListener('click', () => {
      applyValues(industryExamples[button.dataset.preset]);
      used();
    });
  }
  presets.hidden = false;

  // repor os valores de origem
  $('reset').addEventListener('click', () => {
    applyValues(Object.fromEntries(inputs.map(id => [id, Number($(id).defaultValue)])));
  });
  // a parte do slider à esquerda do botão fica preenchida
  const fill = r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');

  // no telemóvel, quando o resultado sai do ecrã, mostra o total numa barra em baixo
  const peek = $('peek'), result = document.querySelector('.calc__result'), form = $('calc');
  if ('IntersectionObserver' in window) {
    let resultSeen = false, formSeen = false;
    const set = () => peek.classList.toggle('is-on', formSeen && !resultSeen);
    new IntersectionObserver(([e]) => { resultSeen = e.isIntersecting; set(); }).observe(result);
    new IntersectionObserver(([e]) => { formSeen = e.isIntersecting; set(); }, { rootMargin: '0px 0px -30% 0px' }).observe(form);
  }
  let year = 0, say;

  function update() {
    const p = val('pessoas'), h = val('horas'), c = val('custo'), a = val('auto') / 100, w = val('semanas');
    const hours = p * h * a * w;
    year = hours * c;
    const month = year / 12;
    $('r-ano').textContent = eur.format(year);
    $('peek-v').textContent = eur.format(year);
    // só o total anual é anunciado, e só quando os valores param de mexer
    clearTimeout(say); say = setTimeout(() => { $('r-status').textContent = `${T.year}: ${eur.format(year)}`; }, 700);
    for (const f of fields) fill($(f + '-r'));
    $('r-mes').textContent = $('r-mes2').textContent = eur.format(month);
    $('r-horas').textContent = num.format(hours) + ' h';
    const fte = hours / (40 * w);   // uma pessoa a tempo inteiro = 40 h × semanas por ano
    $('r-fte').textContent = fte >= 0.1 ? dec.format(fte) + (fte >= 0.95 && fte < 1.05 ? T.fte1 : T.fteN) : T.fteLow;
    // O fragmento leva a estimativa ao formulário sem a enviar ao servidor.
    const estimate = new URLSearchParams({ 'annual-hours': Math.round(hours), 'annual-cost': Math.round(year) });
    audit.href = `${auditPath}#${estimate}`;
    bars(month);
    tick();
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(inputs.map(k => [k, val(k)])))); } catch {}
  }

  // barras em ASCII do custo acumulado
  function bars(month) {
    const steps = [3, 6, 12, 24];
    const rows = steps.map(m => [m, month * m]);
    const max = rows.at(-1)[1] || 1;
    const width = innerWidth < 600 ? 22 : 48;
    const lines = rows.map(([m, v]) => {
      const len = Math.max(v > 0 ? 1 : 0, Math.round(v / max * width));
      return `${String(m).padStart(2)} ${T.months.padEnd(6)} ${'█'.repeat(len)}${'·'.repeat(width - len)}  ${eur.format(v)}`;
    });
    $('bars').textContent = lines.join('\n');
    $('wait-rows').innerHTML = rows.map(([m, v]) => `<tr><td>${m} ${T.months}</td><td>${eur.format(v)}</td></tr>`).join('');
  }

  // acumulado do ano: o custo anual repartido de 1 de janeiro (hora local) até agora
  function tick() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1), end = new Date(now.getFullYear() + 1, 0, 1);
    $('r-tick').textContent = eurC.format(year * (now - start) / (end - start));
  }
  update();
  // o contador só corre enquanto está à vista
  let timer = null;
  const run = on => { clearInterval(timer); timer = on ? setInterval(tick, calm ? 1000 : 250) : null; };
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => run(e.isIntersecting)).observe($('r-tick'));
  else run(true);
  addEventListener('resize', update);
})();
