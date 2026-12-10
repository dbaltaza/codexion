// Calculadora: custo anual de tarefas repetitivas que podiam ser automáticas.
(() => {
  const { LIMITES, lerCampo, calcular, barras: calcularBarras, acumuladoAno, lerLigacao, escreverLigacao } = globalThis.GracaCalc;
  const $ = id => document.getElementById(id);
  const en = document.documentElement.lang.startsWith('en');
  const LOC = en ? 'en-GB' : 'pt-PT';
  const T = en
    ? { range: (a, b, c) => `Use a value between ${a} and ${b}. It is now ${c}.`, year: 'Cost per year', months: 'months',
        fte1: ' full-time person', fteN: ' full-time people', fteLow: 'less than 0.1 people',
        working: (p, h, a, s, horas, c, ano) => `${p} ${p === '1' ? 'person' : 'people'} × ${h} h a week × ${a}% × ${s} weeks = ${horas} h × ${c}/h = ${ano}`,
        copied: 'Link copied', copyFail: 'Copy the address from the address bar' }
    : { range: (a, b, c) => `Use um valor entre ${a} e ${b}. Ficou ${c}.`, year: 'Custo por ano', months: 'meses',
        fte1: ' pessoa a tempo inteiro', fteN: ' pessoas a tempo inteiro', fteLow: 'menos de 0,1 pessoas',
        working: (p, h, a, s, horas, c, ano) => `${p} ${p === '1' ? 'pessoa' : 'pessoas'} × ${h} h por semana × ${a}% × ${s} semanas = ${horas} h × ${c}/h = ${ano}`,
        copied: 'Ligação copiada', copyFail: 'Copie o endereço da barra do navegador' };
  const eur = new Intl.NumberFormat(LOC, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
  const eurH = new Intl.NumberFormat(LOC, { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2, useGrouping: 'always' });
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

  // uma ligação partilhada ganha aos valores da última visita
  let restored = false;
  const shared = lerLigacao(location.search);
  if (shared) {
    for (const k of inputs) if (shared[k] != null) $(k).value = en ? String(shared[k]) : String(shared[k]).replace('.', ',');
    restored = true;
  }
  try {
    const saved = shared ? null : JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      for (const k of inputs) if (saved[k] != null) $(k).value = en ? String(saved[k]) : String(saved[k]).replace('.', ',');
      restored = true;
    }
  } catch {}

  // valor de um campo dentro do seu min e max; vazio ou inválido usa o último valor bom
  const last = {};
  const lingua = en ? 'en' : 'pt';
  const show = (id, v) => id === 'pessoas' || id === 'semanas' ? String(Math.round(v)) : en ? String(v) : String(v).replace('.', ',');
  const val = id => {
    const { valor } = lerCampo(id, $(id).value, lingua);
    if (valor === null) return last[id] ?? +$(id).defaultValue;
    return (last[id] = valor);
  };
  // ao sair do campo, corrige o número e diz porquê
  const fix = id => {
    const el = $(id), ok = val(id);
    const note = el.closest('.field').querySelector('.field__error');
    const out = lerCampo(id, el.value, lingua).corrigido;
    el.value = show(id, ok);
    const r = $(id + '-r'); if (r) r.value = ok;
    el.setAttribute('aria-invalid', String(out));
    note.textContent = out ? T.range(num.format(LIMITES[id].min), num.format(LIMITES[id].max), show(id, ok)) : '';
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
  if (restored && ex) ex.hidden = true;   // valores guardados da última visita já não são "típicos"
  const used = () => {
    if (!ex || ex.hidden) return;
    if (calm) { ex.hidden = true; return; }
    ex.classList.add('is-leaving');
    setTimeout(() => { ex.hidden = true; }, 250);
  };
  $('calc').addEventListener('input', used, { once: true });

  function applyValues(values) {   // exemplo ou repor: os números contam até ao novo valor
    for (const id of inputs) {
      const el = $(id); el.value = show(id, values[id]); delete last[id];
      const r = $(id + '-r'); if (r) r.value = values[id];
      el.closest('.field').querySelector('.field__error').textContent = '';
      el.removeAttribute('aria-invalid');
    }
    update(true);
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

  // Mostra os números do resultado; com `animar`, contam do valor que se vê até ao novo (450 ms)
  let visto = null, contagem = 0;
  function mostrar(para, animar) {
    const de = visto ?? para;
    const escrever = v => {
      visto = v;
      $('r-ano').textContent = $('peek-v').textContent = eur.format(v.ano);
      $('r-mes').textContent = $('r-mes2').textContent = eur.format(v.mes);
      $('r-horas').textContent = num.format(v.horas) + ' h';
    };
    cancelAnimationFrame(contagem);
    if (!animar || calm) return escrever(para);
    const inicio = performance.now();
    const passo = agora => {
      const k = 1 - (1 - Math.min(1, (agora - inicio) / 450)) ** 3;
      escrever({ ano: de.ano + (para.ano - de.ano) * k, mes: de.mes + (para.mes - de.mes) * k, horas: de.horas + (para.horas - de.horas) * k });
      if (k < 1) contagem = requestAnimationFrame(passo);
    };
    contagem = requestAnimationFrame(passo);
  }

  function update(animar = false) {
    const { horasAno: hours, custoAno, custoMes: month, equivalenteTempoInteiro: fte } = calcular({
      pessoas: val('pessoas'), horas: val('horas'), custo: val('custo'), auto: val('auto'), semanas: val('semanas'),
    });
    year = custoAno;
    mostrar({ ano: year, mes: month, horas: hours }, animar);
    // só o total anual é anunciado, e só quando os valores param de mexer
    clearTimeout(say); say = setTimeout(() => { $('r-status').textContent = `${T.year}: ${eur.format(year)}`; link(); }, 700);
    for (const f of fields) fill($(f + '-r'));
    $('r-fte').textContent = fte >= 0.1 ? dec.format(fte) + (fte >= 0.95 && fte < 1.05 ? T.fte1 : T.fteN) : T.fteLow;
    // O fragmento leva a estimativa ao formulário sem a enviar ao servidor.
    const estimate = new URLSearchParams({ 'annual-hours': Math.round(hours), 'annual-cost': Math.round(year) });
    audit.href = `${auditPath}#${estimate}`;
    bars(month);
    const v = Object.fromEntries(inputs.map(k => [k, val(k)]));
    $('r-working').textContent = T.working(num.format(v.pessoas), dec.format(v.horas), num.format(v.auto), num.format(v.semanas),
      num.format(hours), eurH.format(v.custo), eur.format(year));
    $('r-tick').textContent = eur.format(acumuladoAno(year, new Date()));
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(inputs.map(k => [k, val(k)])))); } catch {}
  }

  // barras do custo acumulado: a mais longa é a de 24 meses
  function bars(month) {
    const width = 100;
    const rows = calcularBarras(month, width);
    $('bars').innerHTML = rows.map(r => `<div class="bars__row"><span class="bars__when">${r.meses} ${T.months}</span><span class="bars__track"><span class="bars__fill" style="width:${r.cheio}%"></span></span><span class="bars__value">${eur.format(r.custo)}</span></div>`).join('');
    $('wait-rows').innerHTML = rows.map(r => `<tr><td>${r.meses} ${T.months}</td><td>${eur.format(r.custo)}</td></tr>`).join('');
  }

  // a ligação no endereço acompanha os valores; com os valores de origem, o endereço fica limpo
  function link() {
    const v = Object.fromEntries(inputs.map(k => [k, val(k)]));
    const origem = inputs.every(k => v[k] === Number($(k).defaultValue));
    history.replaceState(null, '', origem ? location.pathname : `${location.pathname}?${escreverLigacao(v)}`);
  }
  const share = $('share');
  share.hidden = false;
  share.addEventListener('click', async () => {
    link();
    let ok = true;
    try { await navigator.clipboard.writeText(location.href); } catch { ok = false; }
    $('r-status').textContent = ok ? T.copied : T.copyFail;
    if (!ok) return;
    const label = share.textContent;
    share.textContent = T.copied;
    setTimeout(() => { share.textContent = label; }, 2000);
  });
  update();
  addEventListener('resize', update);
})();
