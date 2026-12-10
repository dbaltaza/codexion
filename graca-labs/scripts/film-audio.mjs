// Graça Labs · Deterministic 48 kHz stereo editorial soundtrack & tactile SFX synthesizer.
// Zero external dependencies. Outputs film/out/mix_raw.wav, then runs ffmpeg two-pass loudnorm
// to -14 LUFS / TP -1.3 dBTP -> film/out/mix.wav.

import { writeFile, mkdir } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { resolve, join } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const OUT_DIR = join(ROOT, 'film', 'out');
const SR = 48000;
const DUR = 32.0;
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
const rnd = mulberry32(202609);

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
// 1. COMPOSE 16-BAR EDITORIAL SOUNDTRACK (D Major 9 · 120 BPM · 32.0 s)
// ===========================================================================
// Chord progression (2 bars per chord, warm Rhodes voicings):
// Bar 0-1: Dmaj9  [D3, A3, C#4, E4, F#4]   (50, 57, 61, 64, 66)
// Bar 2-3: Bm9    [B2, F#3, A3, C#4, D4]   (47, 54, 57, 61, 62)
// Bar 4-5: Gmaj9  [G2, D3, F#3, A3, B3]    (43, 50, 54, 57, 59)
// Bar 6-7: A9sus4 [A2, E3, G3, B3, D4]     (45, 52, 55, 59, 62) -> tension into Drop!
// Bar 8-9: Dmaj9  (DROP!)
// Bar 10-11: Bm9
// Bar 12-13: Gmaj9 -> A9sus4 (1 bar each for lift)
// Bar 14-15: Dmaj9 (open resonant resolution)

const CHORDS = [
  { bar: 0,  len: 2, notes: [50, 57, 61, 64, 66], bass: 38, amp: 0.085 },
  { bar: 2,  len: 2, notes: [47, 54, 57, 61, 62], bass: 35, amp: 0.095 },
  { bar: 4,  len: 2, notes: [43, 50, 54, 57, 59], bass: 31, amp: 0.105 },
  { bar: 6,  len: 2, notes: [45, 52, 55, 59, 62], bass: 33, amp: 0.115 },
  // DROP at Bar 8 (t = 16.0 s)!
  { bar: 8,  len: 2, notes: [50, 57, 61, 64, 66, 73], bass: 38, amp: 0.125 },
  { bar: 10, len: 2, notes: [47, 54, 57, 61, 62, 69], bass: 35, amp: 0.115 },
  { bar: 12, len: 1, notes: [43, 50, 54, 57, 59, 66], bass: 31, amp: 0.115 },
  { bar: 13, len: 1, notes: [45, 52, 55, 59, 62, 69], bass: 33, amp: 0.120 },
  // End card resolution at Bar 14 (t = 28.0 s)
  { bar: 14, len: 2, notes: [50, 57, 61, 64, 66, 74], bass: 38, amp: 0.110 },
];

for (const ch of CHORDS) {
  const tBar = ch.bar * 4 * BEAT;
  const dur = ch.len * 4 * BEAT - 0.12;
  // Slightly strummed chord voicing for human warmth
  ch.notes.forEach((m, idx) => {
    const pan = -0.35 + (idx / Math.max(1, ch.notes.length - 1)) * 0.70;
    feltNote(tBar + idx * 0.018, dur, m, ch.amp, pan);
  });
  // Gentle syncopated inner pulse chord on beat 2.5 in active bars
  if (ch.bar >= 2 && ch.bar <= 13) {
    ch.notes.slice(1, 4).forEach((m, idx) => {
      feltNote(tBar + 2.5 * BEAT + idx * 0.01, 0.75, m, ch.amp * 0.55, (idx - 1) * 0.25);
    });
  }
  // Bassline entry: soft from bar 4, deep & rhythmic from bar 8 drop
  if (ch.bar >= 4 && ch.bar < 8) {
    warmBass(tBar, ch.len * 4 * BEAT - 0.15, ch.bass, 0.16);
  } else if (ch.bar >= 8 && ch.bar <= 13) {
    // Rhythmic syncopated architectural bass
    const totalBeats = ch.len * 4;
    for (let b = 0; b < totalBeats; b++) {
      const tb = tBar + b * BEAT;
      if (b % 4 === 0) warmBass(tb, 0.68, ch.bass, 0.30);
      else if (b % 4 === 1) warmBass(tb + 0.25, 0.40, ch.bass + 7, 0.18);
      else if (b % 4 === 2) warmBass(tb, 0.62, ch.bass, 0.26);
      else if (b % 4 === 3) warmBass(tb + 0.25, 0.32, ch.bass + 5, 0.16);
    }
  } else if (ch.bar === 14) {
    warmBass(tBar, 3.3, ch.bass, 0.20);
  }
}

// Delicate high felt arpeggio motif (Bars 4–13)
const ARP = [74, 73, 69, 66, 69, 73, 74, 78];
for (let b = 16; b < 56; b++) {
  if (b === 31) continue; // brief pre-drop breath!
  const t = b * BEAT;
  const note = ARP[b % ARP.length];
  const amp = b < 32 ? 0.036 : 0.048;
  feltNote(t, 0.38, note, amp, ((b % 2) ? 0.35 : -0.35));
}

// Percussion groove (120 BPM):
// Bars 2–3 (beats 8..15): light rim tick + brushed hat
// Bars 4–7 (beats 16..31): fuller groove + pre-drop tension buildup on bar 7
// Bars 8–13 (beats 32..55): FULL EDITORIAL DROP (kick + rim + crisp hat pocket)
// Bars 14–15 (beats 56..63): drums out cleanly!
for (let beat = 8; beat < 56; beat++) {
  const t = beat * BEAT;
  // Clean 250ms pre-drop vacuum right before beat 32 (16.0 s)
  if (beat === 31) {
    rimTick(t, 0.16, 0);
    continue;
  }
  const inDrop = beat >= 32;
  const inBuild = beat >= 16 && beat < 31;

  // Kick pattern
  if (inDrop) {
    // 4-on-the-floor warm architectural pulse with slight accent on beat 1 of each bar
    kick(t, beat % 4 === 0 ? 0.44 : 0.34);
    if (beat % 4 === 2) kick(t + 0.375, 0.18); // subtle syncopated ghost kick
  } else if (inBuild && beat % 2 === 0) {
    kick(t, 0.22);
  }

  // Rim / snare on beats 2 & 4 (odd beats 1, 3)
  if (beat % 2 === 1) {
    rimTick(t, inDrop ? 0.18 : 0.11, 0.15);
  }

  // Crisp eighth-note brushed hi-hat
  const hAmp = inDrop ? 0.085 : inBuild ? 0.055 : 0.035;
  hihat(t, hAmp * 0.72, 65, -0.22);
  hihat(t + 0.25, hAmp, 48, -0.18);
  if (inDrop && beat % 4 === 3) hihat(t + 0.375, hAmp * 0.65, 70, -0.26);
}

// ===========================================================================
// 2. PEAK-ALIGNED TACTILE SFX ON EXACT VISUAL TIMESTAMPS
// ===========================================================================
// Act 1 · Hook & Engraving
uiTick(0.04, 1720, 0.12, 0);              // hairline snap
softThud(0.45, 115, 54, 0.16);            // "We take repetitive work"
softThud(0.98, 128, 58, 0.16);            // "off your team's hands"
// Delicate ASCII engraving scramble shimmer (1.60 -> 2.75 s)
for (let k = 0; k < 18; k++) {
  const tk = 1.60 + k * 0.062;
  uiTick(tk, 1900 + (k % 5) * 260, 0.038 * (1 - k / 22), (k / 18 - 0.5) * 0.8);
}
lisbonBell(2.50, 587.33, 0.10, -0.25);    // Left bell tower ASCII ring (D5)
lisbonBell(3.00, 739.99, 0.11, 0.25);     // Right bell tower ASCII ring (F#5)

// Act 2 · Real Workflows
whoosh(3.75, 0.42, 0.11, false);          // Horizontal camera glide
[4.35, 4.57, 4.79, 5.01].forEach((tc, i) => uiTick(tc, 1180 + i * 140, 0.11, 0.3));
[5.20, 6.05, 6.85, 7.35].forEach(tc => uiConfirm(tc, 0.12, 0.28));

// Act 3 · Live ASCII Map Zoom
whoosh(7.80, 0.42, 0.11, false);
uiTick(10.50, 1420, 0.13, -0.2);          // Stage 2: Test
uiTick(13.00, 1680, 0.14, -0.2);          // Stage 3: Go live
// Pre-drop tension riser + Azul Flood whoosh -> Bar 8 Drop!
whoosh(15.10, 0.90, 0.24, true);

// Act 4 · THE DROP (16.00 s)
softThud(16.00, 140, 40, 0.36);           // Drop impact
softThud(16.46, 110, 48, 0.18);           // "in a black box."
[17.38, 17.74, 18.10].forEach((tp, i) => uiTick(tp, 1260 + i * 180, 0.13, (i - 1) * 0.35));
whoosh(19.62, 0.40, 0.16, true);          // Limestone card expansion

// Act 5 · The Meter (Slider drags, odometer roll, €19,800 chime, ASCII bars)
const sliderStarts = [20.48, 21.22, 21.96, 22.70];
sliderStarts.forEach((ts, sIdx) => {
  for (let k = 0; k < 4; k++) {
    uiTick(ts + k * 0.13, 1380 + sIdx * 110 + k * 75, 0.085, -0.35);
  }
});
// Odometer rollout ticks (23.25 -> 24.90 s)
for (let k = 0; k < 14; k++) {
  const p = k / 14;
  const tk = 23.25 + (1 - Math.pow(1 - p, 2.2)) * 1.62;
  uiTick(tk, 1600 + k * 60, 0.065, 0.30);
}
// €19,800 lock harmonic chord chime at 24.95 s
lisbonBell(24.95, 880.0, 0.095, 0.25);    // A5
lisbonBell(24.97, 1174.66, 0.075, 0.35);  // D6
// 4 ASCII Cost-of-Waiting bar ticks
[25.08, 25.42, 25.76, 26.10].forEach((tb, i) => uiTick(tb, 1120 + i * 160, 0.11, 0.25));

// Act 6 · End Card (Twin bell towers rise)
whoosh(27.62, 0.42, 0.13, false);
lisbonBell(28.12, 587.33, 0.13, 0);       // D5 tower rise bell
lisbonBell(30.00, 880.00, 0.10, 0);       // A5 azul bell-ring pulse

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
console.log(`Synthesized 32.0s 48kHz stereo WAV -> ${rawPath}`);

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
