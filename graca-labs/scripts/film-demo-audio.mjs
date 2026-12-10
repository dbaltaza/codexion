// Graça Labs · Banda sonora do demo de alojamento local (44 s, 120 BPM), com os mesmos instrumentos do filme de lançamento.
// Gera film/out/demo/mix_raw.wav e normaliza a -14 LUFS -> film/out/demo/mix.wav. Não toca no áudio do lançamento.

import { writeFile, mkdir } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const OUT_DIR = join(ROOT, 'film', 'out', 'demo');
const SR = 48000;
const DUR = 44.0;
const N = Math.round(SR * DUR);
const BPM = 120;
const BEAT = 60 / BPM; // 0.500 s

// Seeded PRNG (mulberry32) for 100% deterministic noise/hats/whooshes
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(202612);

// Stereo buses (music + sfx kept balanced, reverb applied to music/bells)
const musL = new Float64Array(N);
const musR = new Float64Array(N);
const sfxL = new Float64Array(N);
const sfxR = new Float64Array(N);

const midi2hz = m => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function addStereo(busL, busR, idx, val, pan = 0) {
  if (idx < 0 || idx >= N) return;
  const p = clamp(pan, -1, 1);
  const gL = Math.cos((p + 1) * Math.PI * 0.25);
  const gR = Math.sin((p + 1) * Math.PI * 0.25);
  busL[idx] += val * gL;
  busR[idx] += val * gR;
}

// Warm felt Rhodes / electric piano note
function feltNote(tStart, dur, midi, amp, pan = 0) {
  const f0 = midi2hz(midi);
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor((dur + 1.8) * SR));
  if (len <= 0) return;
  const phaseDet = 0.0022;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    // Soft felt hammer attack (14ms) + warm natural decay + release
    const atk = t < 0.014 ? t / 0.014 : 1;
    const rel = t > dur ? Math.exp(-(t - dur) * 3.8) : 1;
    const dec = Math.exp(-t * 1.15);
    const env = atk * dec * rel;
    if (env < 1e-5) continue;
    // Warm tine + fundamental + soft 2nd/3rd harmonics
    const w = 2 * Math.PI * f0 * t;
    const h1 = Math.sin(w) * 0.72 + Math.sin(w * (1 + phaseDet)) * 0.22;
    const h2 = Math.sin(w * 2) * 0.16 * Math.exp(-t * 2.8);
    const h3 = Math.sin(w * 3) * 0.05 * Math.exp(-t * 4.5);
    const tine = Math.sin(w * 7.0) * 0.025 * Math.exp(-t * 24);
    const v = (h1 + h2 + h3 + tine) * env * amp;
    addStereo(musL, musR, i0 + i, v, pan);
  }
}

// Warm architectural sub / sine-triangle bass
function warmBass(tStart, dur, midi, amp) {
  const f0 = midi2hz(midi);
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor((dur + 0.25) * SR));
  if (len <= 0) return;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const atk = t < 0.012 ? t / 0.012 : 1;
    const rel = t > dur ? Math.exp(-(t - dur) * 14) : 1;
    const dec = 0.65 + 0.35 * Math.exp(-t * 3.0);
    const env = atk * rel * dec;
    const w = 2 * Math.PI * f0 * t;
    const v = (Math.sin(w) * 0.85 + Math.sin(w * 2) * 0.18 * Math.exp(-t * 3.5) + Math.sin(w * 3) * 0.04) * env * amp;
    addStereo(musL, musR, i0 + i, v, 0);
  }
}

// Tight editorial kick drum (warm body, clean click, zero boom mud)
function kick(tStart, amp = 0.42) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(0.32 * SR));
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = 46 + 118 * Math.exp(-t * 34);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t * 11.5) * (t < 0.002 ? t / 0.002 : 1);
    const click = Math.exp(-t * 240) * Math.sin(2 * Math.PI * 1650 * t) * 0.22;
    const v = (Math.sin(ph) * env + click) * amp;
    addStereo(musL, musR, i0 + i, v, 0);
  }
}

// Soft brushed rim-tick / architectural snare ghost
function rimTick(tStart, amp = 0.14, pan = 0.18) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(0.065 * SR));
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = (rnd() * 2 - 1);
    lp = lp * 0.62 + n * 0.38;
    const hp = n - lp;
    const wood = Math.sin(2 * Math.PI * 1180 * t) * Math.exp(-t * 110) * 0.55;
    const snap = hp * Math.exp(-t * 85) * 0.55;
    addStereo(musL, musR, i0 + i, (wood + snap) * amp, pan);
  }
}

// Crisp closed hi-hat / brushed shaker
function hihat(tStart, amp = 0.075, decay = 55, pan = -0.22) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(0.14 * SR));
  let prev = 0, prev2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const n = rnd() * 2 - 1;
    // 2nd-order high-pass for airy sheen
    const hp = n - 1.5 * prev + 0.55 * prev2;
    prev2 = prev; prev = n;
    const env = Math.exp(-t * decay) * (t < 0.002 ? t / 0.002 : 1);
    addStereo(musL, musR, i0 + i, hp * env * amp, pan);
  }
}

// Lisbon church bell harmonic overtone (warm, refined, editorial)
function lisbonBell(tStart, baseHz = 587.33, amp = 0.14, pan = 0) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(3.6 * SR));
  const partials = [
    [1.0,  1.0,  0.95],
    [2.0,  0.42, 1.55],
    [2.4,  0.22, 2.20],
    [3.0,  0.16, 2.80],
    [4.18, 0.08, 4.20],
  ];
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const atk = t < 0.008 ? t / 0.008 : 1;
    let v = 0;
    for (const [r, a, d] of partials) {
      v += Math.sin(2 * Math.PI * baseHz * r * t) * a * Math.exp(-t * d);
    }
    addStereo(musL, musR, i0 + i, v * atk * amp, pan);
  }
}

// Tactile UI click / detent tick
function uiTick(tStart, freq = 1480, amp = 0.14, pan = 0) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(0.032 * SR));
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 160) * (t < 0.0012 ? t / 0.0012 : 1);
    const v = (Math.sin(2 * Math.PI * freq * t) * 0.7 + Math.sin(2 * Math.PI * freq * 1.9 * t) * 0.3) * env * amp;
    addStereo(sfxL, sfxR, i0 + i, v, pan);
  }
}

// Soft upward UI confirm chime (tiny refined two-tone)
function uiConfirm(tStart, amp = 0.11, pan = 0.25) {
  uiTick(tStart, 1320, amp * 0.9, pan);
  const i0 = Math.floor((tStart + 0.015) * SR);
  const len = Math.min(N - i0, Math.floor(0.14 * SR));
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 28) * (t < 0.004 ? t / 0.004 : 1);
    const v = (Math.sin(2 * Math.PI * 880 * t) * 0.65 + Math.sin(2 * Math.PI * 1318.5 * t) * 0.35) * env * amp * 0.6;
    addStereo(sfxL, sfxR, i0 + i, v, pan);
  }
}

// Soft woollen low thud (masked headline rise / card settle)
function softThud(tStart, fStart = 120, fEnd = 58, amp = 0.18) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(0.16 * SR));
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const f = fEnd + (fStart - fEnd) * Math.exp(-t * 26);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t * 22) * (t < 0.005 ? t / 0.005 : 1);
    addStereo(sfxL, sfxR, i0 + i, Math.sin(ph) * env * amp, 0);
  }
}

// Smooth filtered noise whoosh / riser
function whoosh(tStart, dur, amp = 0.16, rising = true) {
  const i0 = Math.floor(tStart * SR);
  const len = Math.min(N - i0, Math.floor(dur * SR));
  let lp1 = 0, lp2 = 0;
  for (let i = 0; i < len; i++) {
    const p = i / len;
    const n = rnd() * 2 - 1;
    const cutoff = rising ? (0.015 + 0.26 * p * p) : (0.24 * (1 - p) + 0.02);
    lp1 += cutoff * (n - lp1);
    lp2 += cutoff * (lp1 - lp2);
    const env = rising
      ? Math.pow(p, 1.8) * (p > 0.92 ? (1 - p) / 0.08 : 1)
      : Math.sin(p * Math.PI);
    addStereo(sfxL, sfxR, i0 + i, (lp1 - lp2 * 0.65) * env * amp, (p - 0.5) * 0.35);
  }
}

// ===========================================================================
// 1. MÚSICA: 22 compassos, ré maior, calma por baixo da conversa
// ===========================================================================
const D = [50, 57, 61, 64, 66], Bm = [47, 54, 57, 61, 62], G = [43, 50, 54, 57, 59], A = [45, 52, 55, 59, 62];
const CHORDS = [
  { bar: 0,  len: 2, notes: D,  bass: 38, amp: 0.080 },
  { bar: 2,  len: 2, notes: Bm, bass: 35, amp: 0.085 },
  { bar: 4,  len: 2, notes: G,  bass: 31, amp: 0.090 },
  { bar: 6,  len: 1, notes: A,  bass: 33, amp: 0.095 },
  { bar: 7,  len: 2, notes: [...D, 73],  bass: 38, amp: 0.100 },  // bastidores
  { bar: 9,  len: 2, notes: [...Bm, 69], bass: 35, amp: 0.100 },
  { bar: 11, len: 1, notes: [...A, 69],  bass: 33, amp: 0.100 },
  { bar: 12, len: 2, notes: G,  bass: 31, amp: 0.090 },            // precisa de si
  { bar: 14, len: 2, notes: A,  bass: 33, amp: 0.095 },
  { bar: 16, len: 2, notes: [...D, 73],  bass: 38, amp: 0.100 },  // resumo
  { bar: 18, len: 1, notes: [...G, 66],  bass: 31, amp: 0.095 },
  { bar: 19, len: 1, notes: [...A, 69],  bass: 33, amp: 0.095 },
  { bar: 20, len: 2, notes: [...D, 74],  bass: 38, amp: 0.105 },  // fecho
];
for (const ch of CHORDS) {
  const tBar = ch.bar * 4 * BEAT;
  const dur = ch.len * 4 * BEAT - 0.12;
  ch.notes.forEach((m, idx) => feltNote(tBar + idx * 0.018, dur, m, ch.amp, -0.35 + (idx / Math.max(1, ch.notes.length - 1)) * 0.7));
  if (ch.bar >= 2 && ch.bar < 20) {
    ch.notes.slice(1, 4).forEach((m, idx) => feltNote(tBar + 2.5 * BEAT + idx * 0.01, 0.7, m, ch.amp * 0.5, (idx - 1) * 0.25));
  }
  if (ch.bar >= 4 && ch.bar < 20) warmBass(tBar, ch.len * 4 * BEAT - 0.15, ch.bass, ch.bar >= 7 && ch.bar < 12 ? 0.2 : 0.15);
  else if (ch.bar === 20) warmBass(tBar, 3.6, ch.bass, 0.18);
}
const ARP = [74, 73, 69, 66, 69, 73, 74, 78];
for (let b = 16; b < 78; b++) {
  if (b >= 48 && b < 52) continue; // respira antes de "precisa de si"
  feltNote(b * BEAT, 0.36, ARP[b % ARP.length], b >= 28 && b < 48 ? 0.04 : 0.032, (b % 2) ? 0.35 : -0.35);
}
for (let beat = 8; beat < 80; beat++) {
  const t = beat * BEAT;
  const full = beat >= 28 && beat < 48 || beat >= 64;   // bastidores e resumo
  if (full && beat % 2 === 0) kick(t, beat % 4 === 0 ? 0.3 : 0.22);
  if (beat % 2 === 1) rimTick(t, full ? 0.13 : 0.09, 0.15);
  const h = full ? 0.06 : 0.035;
  hihat(t, h * 0.7, 65, -0.22);
  hihat(t + 0.25, h, 48, -0.18);
}

// ===========================================================================
// 2. EFEITOS NOS MOMENTOS DO ECRÃ (ver film/demo/index.html)
// ===========================================================================
uiTick(0.15, 1720, 0.10, 0);                       // relógio
softThud(1.0, 118, 54, 0.16);                      // título
lisbonBell(1.0, 587.33, 0.07, -0.2);
whoosh(5.15, 0.5, 0.10, false);                    // telemóvel entra
const received = tc => { uiTick(tc, 980, 0.12, -0.25); uiTick(tc + 0.07, 1320, 0.10, -0.25); };
received(7.0); received(25.4);
[9.7, 27.0, 30.7].forEach(tc => uiConfirm(tc, 0.12, 0.2));   // o agente envia
uiTick(10.2, 1560, 0.08, 0.3);                     // "respondido em 6 s"
whoosh(13.4, 0.5, 0.10, false);                    // bastidores
[15.9, 17.9, 19.9, 21.9].forEach((tc, i) => uiConfirm(tc, 0.11, 0.3 + i * 0.05));
uiTick(17.7, 1240, 0.08, 0.3);                     // risca as 20:00
whoosh(24.0, 0.5, 0.10, false);
lisbonBell(27.6, 880.0, 0.07, 0.3);                // pedido chega ao anfitrião
uiTick(29.4, 1500, 0.14, 0.3);                     // toque no "Sim"
whoosh(32.7, 0.5, 0.10, false);                    // resumo
[34.6, 35.1, 35.6, 36.1].forEach((tc, i) => { for (let k = 0; k < 4; k++) uiTick(tc + k * 0.12, 1500 + i * 90 + k * 60, 0.06, 0.2); });
whoosh(38.7, 0.5, 0.11, false);                    // fecho
lisbonBell(39.4, 587.33, 0.12, 0);
lisbonBell(40.6, 880.0, 0.08, 0);

// ===========================================================================
// 3. WARM ROOM REVERB ON MUSIC BUS + MASTER MIX & TAIL FADE
// ===========================================================================
function applyRoomReverb(inL, inR, wet = 0.22) {
  const outL = new Float64Array(N);
  const outR = new Float64Array(N);
  // 4 mutually-prime Schroeder comb filters per channel
  const delaysL = [1553, 1931, 2287, 2713];
  const delaysR = [1601, 1993, 2347, 2789];
  const g = 0.68;

  for (let c = 0; c < 4; c++) {
    const dL = delaysL[c], dR = delaysR[c];
    const bL = new Float64Array(dL), bR = new Float64Array(dR);
    let lpL = 0, lpR = 0, pL = 0, pR = 0;
    for (let i = 0; i < N; i++) {
      const yL = bL[pL];
      lpL = lpL * 0.45 + yL * 0.55;
      bL[pL] = inL[i] + lpL * g;
      outL[i] += yL * 0.25;
      if (++pL === dL) pL = 0;

      const yR = bR[pR];
      lpR = lpR * 0.45 + yR * 0.55;
      bR[pR] = inR[i] + lpR * g;
      outR[i] += yR * 0.25;
      if (++pR === dR) pR = 0;
    }
  }
  for (let i = 0; i < N; i++) {
    outL[i] = inL[i] * (1 - wet * 0.35) + outL[i] * wet;
    outR[i] = inR[i] * (1 - wet * 0.35) + outR[i] * wet;
  }
  return [outL, outR];
}

const [revL, revR] = applyRoomReverb(musL, musR, 0.24);
const mixL = new Float64Array(N);
const mixR = new Float64Array(N);

// Combine + soft-clip warm glue + clean fade-in/out
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fadeIn = t < 0.03 ? t / 0.03 : 1;
  const fadeOut = t > DUR - 1.1 ? Math.pow(clamp((DUR - t) / 1.1, 0, 1), 1.4) : 1;
  const env = fadeIn * fadeOut;
  const l = Math.tanh((revL[i] + sfxL[i]) * 1.15) * env;
  const r = Math.tanh((revR[i] + sfxR[i]) * 1.15) * env;
  mixL[i] = l; mixR[i] = r;
  const a = Math.max(Math.abs(l), Math.abs(r));
  if (a > peak) peak = a;
}

// Write 16-bit PCM stereo WAV
const gain = peak > 0 ? 0.92 / peak : 1;
const dataBytes = N * 4;
const buf = Buffer.alloc(44 + dataBytes);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);           // PCM
buf.writeUInt16LE(2, 22);           // stereo
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataBytes, 40);

for (let i = 0; i < N; i++) {
  const sL = Math.max(-32767, Math.min(32767, Math.round(mixL[i] * gain * 32767)));
  const sR = Math.max(-32767, Math.min(32767, Math.round(mixR[i] * gain * 32767)));
  buf.writeInt16LE(sL, 44 + i * 4);
  buf.writeInt16LE(sR, 44 + i * 4 + 2);
}

await mkdir(OUT_DIR, { recursive: true });
const rawPath = join(OUT_DIR, 'mix_raw.wav');
const finalPath = join(OUT_DIR, 'mix.wav');
await writeFile(rawPath, buf);
console.log(`Synthesized 44.0s 48kHz stereo WAV -> ${rawPath}`);

// True two-pass EBU R128 loudnorm to exact -14.0 LUFS / TP -1.3 dBTP
const p1 = spawnSync('ffmpeg', [
  '-hide_banner', '-i', rawPath,
  '-af', 'loudnorm=I=-14:TP=-1.3:LRA=7:print_format=json',
  '-f', 'null', '-',
], { encoding: 'utf8' });
const jsonMatch = (p1.stderr || '').match(/\{[\s\S]*"input_i"[\s\S]*?\}/);
if (!jsonMatch) throw new Error('loudnorm pass 1 failed to output JSON');
const m = JSON.parse(jsonMatch[0]);
console.log(`Pass 1 measured: I=${m.input_i} LUFS, TP=${m.input_tp} dBTP, LRA=${m.input_lra}`);

const afPass2 = [
  'loudnorm=I=-14:TP=-1.3:LRA=7',
  `measured_I=${m.input_i}`,
  `measured_TP=${m.input_tp}`,
  `measured_LRA=${m.input_lra}`,
  `measured_thresh=${m.input_thresh}`,
  `offset=${m.target_offset}`,
  'linear=true',
].join(':');

execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-i', rawPath,
  '-af', afPass2,
  '-ar', '48000', '-c:a', 'pcm_s16le',
  finalPath,
]);
console.log(`Two-pass normalized master audio ready -> ${finalPath}`);
