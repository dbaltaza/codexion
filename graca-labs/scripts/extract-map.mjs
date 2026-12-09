// Gera assets/mapa-lisboa.json: costa e fronteira da Península Ibérica ocidental,
// a partir do Natural Earth 1:10m (pacote world-atlas). Só é preciso correr de novo
// para mudar a área. Uso:
//   npm i --no-save world-atlas@2 topojson-client@3 && node scripts/extract-map.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature, mesh } from 'topojson-client';

const require = createRequire(import.meta.url);
const read = f => JSON.parse(readFileSync(require.resolve('world-atlas/' + f), 'utf8'));
const [W, S, E, N] = [-12.5, 35.5, 1.5, 44.5];
const inBox = ([x, y]) => x >= W - 1 && x <= E + 1 && y >= S - 1 && y <= N + 1;
const r = n => Math.round(n * 1e4) / 1e4;
// Recorte Sutherland–Hodgman de um anel ao retângulo da área (com margem).
function clip(ring) {
  const edges = [
    [p => p[0] >= W - 1, (a, b) => at(a, b, 0, W - 1)], [p => p[0] <= E + 1, (a, b) => at(a, b, 0, E + 1)],
    [p => p[1] >= S - 1, (a, b) => at(a, b, 1, S - 1)], [p => p[1] <= N + 1, (a, b) => at(a, b, 1, N + 1)],
  ];
  function at(a, b, k, v) { const t = (v - a[k]) / (b[k] - a[k]); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; }
  let out = ring;
  for (const [inside, cut] of edges) {
    const src = out; out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[i], b = src[(i + 1) % src.length];
      if (inside(a)) { out.push(a); if (!inside(b)) out.push(cut(a, b)); }
      else if (inside(b)) out.push(cut(a, b));
    }
    if (!out.length) return null;
  }
  return out;
}
const keep = ring => { const c = ring.some(inBox) ? clip(ring) : null; return c && c.length > 2 ? c.map(([x, y]) => [r(x), r(y)]) : null; };

const landTopo = read('land-10m.json');
const land = [];
for (const f of feature(landTopo, landTopo.objects.land).features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) for (const ring of p) { const k = keep(ring); if (k) land.push(k); }
}

const c = read('countries-10m.json');
const border = mesh(c, c.objects.countries, (a, b) =>
  a !== b && [a.id, b.id].sort().join() === ['620', '724'].join()).coordinates.map(l => l.map(([x, y]) => [r(x), r(y)]));

writeFileSync(new URL('../assets/mapa-lisboa.json', import.meta.url),
  JSON.stringify({ source: 'Natural Earth 1:10m via world-atlas', land, border }));
console.log('anéis de terra:', land.length, '· troços de fronteira:', border.length);
