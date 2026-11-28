// Reads each voiceover WAV's length and writes src/timing.json: the single source of scene + subtitle timing.
import fs from "node:fs";
import path from "node:path";

const root = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");
const script = JSON.parse(fs.readFileSync(path.join(root, "scripts", "script.json"), "utf8"));
const FPS = 30;
const GAP = 0.45; // seconds of breath between lines
const LEAD = 0.6; // seconds before the first line of each scene

function wavSeconds(file) {
  const b = fs.readFileSync(file);
  let off = 12, rate = 44100, bytesPerSec = 88200, dataLen = 0;
  while (off < b.length - 8) {
    const id = b.toString("ascii", off, off + 4), len = b.readUInt32LE(off + 4);
    if (id === "fmt ") { rate = b.readUInt32LE(off + 12); bytesPerSec = b.readUInt32LE(off + 16); }
    if (id === "data") { dataLen = len; break; }
    off += 8 + len + (len % 2);
  }
  return dataLen / bytesPerSec;
}

const scenes = script.scenes.map((s) => {
  let t = LEAD;
  const lines = s.lines.map((text, i) => {
    const file = `vo/${s.id}-${i}.wav`;
    const secs = wavSeconds(path.join(root, "public", file));
    const line = { text, file, from: Math.round(t * FPS), duration: Math.ceil(secs * FPS) };
    t += secs + GAP;
    return line;
  });
  return { id: s.id, durationInFrames: Math.ceil((t + 0.5) * FPS), lines };
});
const total = scenes.reduce((a, s) => a + s.durationInFrames, 0);
fs.writeFileSync(path.join(root, "src", "timing.json"), JSON.stringify({ fps: FPS, scenes }, null, 2));
console.log(`Timing written: ${scenes.length} scenes, ${(total / FPS).toFixed(1)}s before transitions`);
