// Taxímetro: a conta, sem DOM. Corre na página (globalThis.GracaCalc) e em Node (testes).
(root => {
  const LIMITES = {
    pessoas: { min: 1, max: 10000, inteiro: true },
    horas: { min: 0, max: 60 },
    custo: { min: 0, max: 1000 },
    auto: { min: 0, max: 100 },
    semanas: { min: 1, max: 52, inteiro: true },
  };
  const HORAS_POR_SEMANA_TEMPO_INTEIRO = 40;
  const MESES_DE_ESPERA = [3, 6, 12, 24];

  // "1 234,5" (pt) ou "1,234.5" (en) → 1234.5; NaN se não for um número
  function parse(texto, lingua) {
    const t = String(texto);
    return parseFloat(lingua === 'en' ? t.replace(/[\s,]/g, '') : t.replace(/\s|\.(?=\d{3}\b)/g, '').replace(',', '.'));
  }

  // O valor de um campo dentro dos seus limites. `corrigido` diz se o texto foi mudado ou rejeitado.
  function lerCampo(id, texto, lingua) {
    const { min, max, inteiro } = LIMITES[id];
    const bruto = parse(texto, lingua);
    if (!Number.isFinite(bruto)) return { valor: null, corrigido: true };
    const valor = Math.min(max, Math.max(min, inteiro ? Math.round(bruto) : bruto));
    return { valor, corrigido: bruto !== valor };
  }

  function calcular({ pessoas, horas, custo, auto, semanas }) {
    const horasAno = pessoas * horas * (auto / 100) * semanas;
    const custoAno = horasAno * custo;
    return {
      horasAno,
      custoAno,
      custoMes: custoAno / 12,
      equivalenteTempoInteiro: horasAno / (HORAS_POR_SEMANA_TEMPO_INTEIRO * semanas),
    };
  }

  // O custo acumulado de adiar, com o comprimento da barra de cada linha (largura = barra mais comprida)
  function barras(custoMes, largura) {
    const linhas = MESES_DE_ESPERA.map(meses => ({ meses, custo: custoMes * meses }));
    const maior = linhas.at(-1).custo || 1;
    return linhas.map(l => ({ ...l, cheio: Math.max(l.custo > 0 ? 1 : 0, Math.round(l.custo / maior * largura)) }));
  }

  // A ligação partilhável: ?people=5&hours=8&rate=22&share=50&weeks=45, sempre com ponto decimal
  const NOMES_NA_LIGACAO = { pessoas: 'people', horas: 'hours', custo: 'rate', auto: 'share', semanas: 'weeks' };

  // Os valores que a ligação traz, já dentro dos limites; null se não trouxer nenhum válido
  function lerLigacao(search) {
    const q = new URLSearchParams(search);
    const valores = {};
    for (const [id, nome] of Object.entries(NOMES_NA_LIGACAO)) {
      if (!q.has(nome)) continue;
      const { valor } = lerCampo(id, q.get(nome), 'en');
      if (valor !== null) valores[id] = valor;
    }
    return Object.keys(valores).length ? valores : null;
  }

  function escreverLigacao(valores) {
    return new URLSearchParams(Object.entries(NOMES_NA_LIGACAO).map(([id, nome]) => [nome, String(valores[id])])).toString();
  }

  // O custo anual repartido de 1 de janeiro (hora local) até `agora`
  function acumuladoAno(custoAno, agora) {
    const inicio = new Date(agora.getFullYear(), 0, 1), fim = new Date(agora.getFullYear() + 1, 0, 1);
    return custoAno * (agora - inicio) / (fim - inicio);
  }

  root.GracaCalc = { LIMITES, parse, lerCampo, calcular, barras, acumuladoAno, lerLigacao, escreverLigacao };
})(globalThis);
