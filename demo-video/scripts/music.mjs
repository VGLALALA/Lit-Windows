// Composes an original, royalty-free ambient track (public/music.wav): warm pads + a gentle music-box arpeggio.
// Everything is synthesised here, so there's no licence question.
import fs from "node:fs";
import path from "node:path";

const root = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const SR = 44100, SECONDS = Number(process.argv[2] || 180), BPM = 84;
const beat = 60 / BPM, bar = beat * 4;
const N = Math.floor(SR * SECONDS);
const L = new Float32Array(N), R = new Float32Array(N);
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

// I – vi – IV – V in C, with colour tones (maj7 / m7 / add9 / sus)
const chords = [
  [48, 55, 59, 64, 67], // Cmaj7
  [45, 52, 55, 60, 64], // Am7
  [41, 48, 52, 57, 60], // Fmaj7
  [43, 50, 55, 59, 62], // G
  [48, 55, 60, 64, 71], // Cmaj7 (high)
  [40, 47, 55, 59, 64], // Em7
  [41, 48, 53, 57, 64], // F add9
  [43, 50, 53, 55, 62], // G7sus
];

function addPad(t0, dur, notes, gain) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(dur * SR);
  for (const [k, m] of notes.entries()) {
    const f = midi(m), pan = 0.3 + 0.4 * (k / notes.length);
    for (const det of [-0.004, 0.004]) {
      const w = 2 * Math.PI * f * (1 + det);
      for (let i = 0; i < n && s0 + i < N; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 1.6) * Math.min(1, (dur - t) / 1.6);
        const v = (Math.sin(w * t) + 0.25 * Math.sin(2 * w * t) + 0.08 * Math.sin(3 * w * t)) * env * gain;
        L[s0 + i] += v * (1 - pan); R[s0 + i] += v * pan;
      }
    }
  }
}

function addPluck(t0, m, gain, pan) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(1.8 * SR), f = midi(m), w = 2 * Math.PI * f;
  for (let i = 0; i < n && s0 + i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 3.2) * Math.min(1, t / 0.004);
    const v = (Math.sin(w * t) + 0.35 * Math.sin(2 * w * t) * Math.exp(-t * 6) + 0.1 * Math.sin(4.01 * w * t) * Math.exp(-t * 9)) * env * gain;
    L[s0 + i] += v * (1 - pan); R[s0 + i] += v * pan;
  }
}

function addKick(t0, gain) {
  const s0 = Math.floor(t0 * SR), n = Math.floor(0.35 * SR);
  for (let i = 0; i < n && s0 + i < N; i++) {
    const t = i / SR, f = 50 + 70 * Math.exp(-t * 30);
    const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9) * gain;
    L[s0 + i] += v; R[s0 + i] += v;
  }
}

const bars = Math.ceil(SECONDS / bar);
const arp = [0, 2, 4, 3, 1, 3, 4, 2];
for (let b = 0; b < bars; b++) {
  const t = b * bar, ch = chords[b % chords.length];
  addPad(t, bar + 1.2, ch, 0.018);
  addPad(t, bar + 1.2, [ch[0] - 12], 0.03); // bass
  const section = Math.floor(b / 8);
  if (b >= 2) for (let s = 0; s < 8; s++) {
    if (section % 3 === 0 && s % 2) continue; // sparser in the first section
    addPluck(t + s * beat / 2, ch[arp[s]] + 12, 0.05, s % 2 ? 0.65 : 0.35);
  }
  if (b >= 8 && b < bars - 4) for (let k = 0; k < 4; k += 2) addKick(t + k * beat, 0.12);
}

// Simple stereo echo for space, then fade in/out and normalise.
const d = Math.floor(beat * 0.75 * SR);
for (let i = d; i < N; i++) { L[i] += R[i - d] * 0.28; R[i] += L[i - d] * 0.28; }
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR, fade = Math.min(1, t / 3, (SECONDS - t) / 5);
  L[i] *= fade; R[i] *= fade;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.85 / peak;

const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), 46 + i * 4);
}
fs.mkdirSync(path.join(root, "public"), { recursive: true });
fs.writeFileSync(path.join(root, "public", "music.wav"), buf);
console.log(`music.wav: ${SECONDS}s at ${BPM} bpm`);
