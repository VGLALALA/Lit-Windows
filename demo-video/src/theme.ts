import timing from "./timing.json";
import site from "./site.json";

export const T = {
  black: "#0b0b0b",
  card: "#161616",
  line: "#2e2c25",
  ink: "#f7f3e3",
  ink2: "#b8b29c",
  yellow: "#ffd60a",
  amber: "#ffb703",
  serif: 'Georgia, "Iowan Old Style", "Palatino Linotype", serif',
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
};

export type Line = { text: string; file: string; from: number; duration: number };
export type SceneTiming = { id: string; durationInFrames: number; lines: Line[] };

export const FPS = timing.fps;
export const TRANSITION = 15;
export const scenes = timing.scenes as SceneTiming[];
export const scene = (id: string) => scenes.find((s) => s.id === id)!;
export const totalFrames = scenes.reduce((a, s) => a + s.durationInFrames, 0) - TRANSITION * (scenes.length - 1);

/** Public URL shown in the video's address bar. */
export const SITE = (site as { base: string }).base.replace(/^https?:\/\//, "");
