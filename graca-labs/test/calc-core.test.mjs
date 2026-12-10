import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/calc-core.js';

const { LIMITES, parse, lerCampo, calcular, barras, acumuladoAno, lerLigacao, escreverLigacao } = globalThis.GracaCalc;
const EXEMPLO = { pessoas: 5, horas: 8, custo: 22, auto: 50, semanas: 45 };   // os valores de origem do site

test('parse: português e inglês', () => {
  assert.equal(parse('7,5', 'pt'), 7.5);
  assert.equal(parse('1 234,5', 'pt'), 1234.5);
  assert.equal(parse('1.234,5', 'pt'), 1234.5);
  assert.equal(parse('7.5', 'en'), 7.5);
  assert.equal(parse('1,234.5', 'en'), 1234.5);
  assert.ok(Number.isNaN(parse('abc', 'pt')));
  assert.ok(Number.isNaN(parse('', 'en')));
});

test('lerCampo: dentro dos limites, arredonda inteiros e avisa quando corrige', () => {
  assert.deepEqual(lerCampo('horas', '7,5', 'pt'), { valor: 7.5, corrigido: false });
  assert.deepEqual(lerCampo('horas', '99', 'pt'), { valor: 60, corrigido: true });
  assert.deepEqual(lerCampo('auto', '-3', 'pt'), { valor: 0, corrigido: true });
  assert.deepEqual(lerCampo('pessoas', '3.7', 'en'), { valor: 4, corrigido: true });
  assert.deepEqual(lerCampo('pessoas', '0', 'pt'), { valor: 1, corrigido: true });
  assert.deepEqual(lerCampo('semanas', '60', 'pt'), { valor: 52, corrigido: true });
  assert.deepEqual(lerCampo('custo', 'x', 'pt'), { valor: null, corrigido: true });
});

test('calcular: o exemplo do site dá 900 h, 19 800 € por ano, 1 650 € por mês e 0,5 pessoas', () => {
  const r = calcular(EXEMPLO);
  assert.equal(r.horasAno, 900);
  assert.equal(r.custoAno, 19800);
  assert.equal(r.custoMes, 1650);
  assert.equal(r.equivalenteTempoInteiro, 0.5);
});

test('calcular: sem horas não custa nada', () => {
  const r = calcular({ ...EXEMPLO, horas: 0 });
  assert.equal(r.custoAno, 0);
  assert.equal(r.equivalenteTempoInteiro, 0);
});

test('barras: 3, 6, 12 e 24 meses; a mais comprida ocupa a largura toda', () => {
  const b = barras(1650, 48);
  assert.deepEqual(b.map(x => x.meses), [3, 6, 12, 24]);
  assert.deepEqual(b.map(x => x.custo), [4950, 9900, 19800, 39600]);
  assert.equal(b.at(-1).cheio, 48);
  assert.equal(b[0].cheio, 6);
});

test('barras: custo zero não desenha barras; numa barra muito curta, o custo positivo desenha pelo menos uma', () => {
  assert.ok(barras(0, 48).every(x => x.cheio === 0));
  assert.equal(barras(1650, 3)[0].cheio, 1);   // 3/24 de 3 caracteres arredondava a 0
});

test('acumuladoAno: 0 a 1 de janeiro, metade a meio do ano, tudo no fim', () => {
  assert.equal(acumuladoAno(1000, new Date(2026, 0, 1)), 0);
  const meio = new Date(2026, 0, 1).getTime() + (new Date(2027, 0, 1) - new Date(2026, 0, 1)) / 2;
  assert.equal(acumuladoAno(1000, new Date(meio)), 500);
});

test('os limites do código batem com os do HTML (PT e EN)', () => {
  for (const pagina of ['../src/calculadora.html', '../src/en/calculator.html']) {
    const html = readFileSync(new URL(pagina, import.meta.url), 'utf8');
    for (const [id, { min, max }] of Object.entries(LIMITES)) {
      const m = html.match(new RegExp(`<input type="text" id="${id}"[^>]*min="(\\d+)" max="(\\d+)"`));
      assert.ok(m, `${pagina}: campo ${id} não encontrado`);
      assert.deepEqual([+m[1], +m[2]], [min, max], `${pagina}: limites de ${id}`);
    }
  }
});

test('ligação partilhável: ida e volta, limites e lixo', () => {
  assert.equal(escreverLigacao(EXEMPLO), 'people=5&hours=8&rate=22&share=50&weeks=45');
  assert.deepEqual(lerLigacao('?' + escreverLigacao(EXEMPLO)), EXEMPLO);
  assert.deepEqual(lerLigacao('?people=12&hours=7.5'), { pessoas: 12, horas: 7.5 });
  assert.deepEqual(lerLigacao('?share=250&weeks=0'), { auto: 100, semanas: 1 });   // fora dos limites: encosta ao limite
  assert.deepEqual(lerLigacao('?people=abc&hours=6'), { horas: 6 });              // um valor inválido não estraga os outros
  assert.equal(lerLigacao('?people=&utm_source=x'), null);
  assert.equal(lerLigacao(''), null);
});
