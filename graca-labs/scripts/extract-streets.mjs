// Gera assets/ruas-graca.json: ruas, edifícios, jardins e a Igreja e Convento da Graça,
// a partir da API do OpenStreetMap. Dados © OpenStreetMap contributors, ODbL.
// Uso: node scripts/extract-streets.mjs              (descarrega; NODE_USE_ENV_PROXY=1 atrás de proxy)
//      node scripts/extract-streets.mjs dados.json   (usa uma resposta já descarregada)
import { readFileSync, writeFileSync } from 'node:fs';

const [W, S, E, N] = [-9.1372, 38.7118, -9.1242, 38.7208];
const CHURCH_WAYS = [246085829];            // Igreja da Graça
const CHURCH_RELATIONS = [3324508];         // Convento da Graça

let data;
if (process.argv[2]) data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
else {
  const res = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${W},${S},${E},${N}`,
    { headers: { 'User-Agent': 'site-build-script', Accept: 'application/json' } });
  if (!res.ok) throw new Error('OSM ' + res.status);
  data = await res.json();
}

const nodes = new Map(), ways = new Map(), rels = [];
for (const el of data.elements) {
  if (el.type === 'node') nodes.set(el.id, [el.lon, el.lat]);
  else if (el.type === 'way') ways.set(el.id, el);
  else if (el.type === 'relation') rels.push(el);
}
const r = n => Math.round(n * 1e5) / 1e5;
// só o que aparece na Fig. 3: cerca de 1 km em volta da igreja
const [CX, CY, DX, DY] = [-9.13086, 38.71683, 0.0052, 0.0034];
const near = ([x, y]) => x > CX - DX && x < CX + DX && y > CY - DY && y < CY + DY;
const geom = w => w.nodes.map(id => nodes.get(id)).filter(Boolean);
// Douglas–Peucker: tira pontos que não mudam o desenho (tolerância ~1,5 m)
function simplify(pts, tol = 0.000015) {
  if (pts.length < 3) return pts;
  // anel fechado: partir a meio, senão a linha de referência tem comprimento zero
  const [f, l] = [pts[0], pts.at(-1)];
  if (f[0] === l[0] && f[1] === l[1]) {
    const mid = pts.length >> 1;
    if (mid < 2) return pts;
    return [...simplify(pts.slice(0, mid + 1), tol).slice(0, -1), ...simplify(pts.slice(mid), tol)];
  }
  const [a, b] = [pts[0], pts.at(-1)];
  let max = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.abs(dy * x - dx * y + b[0] * a[1] - b[1] * a[0]) / (Math.hypot(dx, dy) || 1e-12);
    if (d > max) { max = d; idx = i; }
  }
  return max > tol ? [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)] : [a, b];
}
// coordenadas guardadas como inteiros: centésimas de milésima de grau a partir da igreja
const pack = pts => pts.some(near) ? simplify(pts).flatMap(([x, y]) => [Math.round((x - CX) * 1e5), Math.round((y - CY) * 1e5)]) : null;
const major = /^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian)$/;
const minor = /^(footway|steps|path|service|cycleway)$/;

const churchWays = new Set(CHURCH_WAYS);
const outerOf = new Map();                  // via → tags da relação (edifícios em multipolígono)
for (const rel of rels) {
  for (const m of rel.members || []) if (m.type === 'way' && m.role === 'outer') {
    if (CHURCH_RELATIONS.includes(rel.id)) churchWays.add(m.ref);
    if (rel.tags?.building || rel.tags?.leisure) outerOf.set(m.ref, rel.tags);
  }
}

const out = { source: '© OpenStreetMap contributors (ODbL)', origin: [CX, CY], scale: 1e5, streets: [], paths: [], buildings: [], green: [], church: [] };
for (const [id, w] of ways) {
  const t = { ...(outerOf.get(id) || {}), ...(w.tags || {}) };
  const g = pack(geom(w));
  if (!g || g.length < 4) continue;
  if (churchWays.has(id)) out.church.push(g);
  else if (major.test(t.highway || '')) out.streets.push(g);
  else if (minor.test(t.highway || '')) out.paths.push(g);
  else if (/park|garden/.test(t.leisure || '')) out.green.push(g);
  else if (t.building) out.buildings.push(g);
}
writeFileSync(new URL('../assets/ruas-graca.json', import.meta.url), JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).filter(([k, v]) => Array.isArray(v) && k !== 'origin').map(([k, v]) => [k, v.length])));
