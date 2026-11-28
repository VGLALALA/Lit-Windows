import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { Audio } from "@remotion/media";
import { T, SITE, type SceneTiming } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Each voiceover line, placed at its measured start. */
export const Voice: React.FC<{ s: SceneTiming }> = ({ s }) => (
  <>
    {s.lines.map((l, i) => (
      <Sequence key={i} name={`VO ${s.id} ${i + 1}`} from={l.from} durationInFrames={l.duration + 2} layout="none">
        <Audio src={staticFile(l.file)} />
      </Sequence>
    ))}
  </>
);

/** Karaoke subtitles: words light up yellow as they're spoken. */
export const Subtitles: React.FC<{ s: SceneTiming }> = ({ s }) => {
  const frame = useCurrentFrame();
  const line = s.lines.find((l) => frame >= l.from - 4 && frame < l.from + l.duration + 10);
  if (!line) return null;
  const words = line.text.split(" ");
  const p = (frame - line.from) / line.duration;
  const appear = interpolate(frame, [line.from - 4, line.from + 4], [0, 1], clamp);
  const leave = interpolate(frame, [line.from + line.duration + 2, line.from + line.duration + 10], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64, pointerEvents: "none" }}>
      <div style={{
        maxWidth: 1500, padding: "18px 34px", borderRadius: 18, background: "rgba(11,11,11,0.86)",
        border: `2px solid ${T.yellow}55`, boxShadow: "0 12px 40px rgba(0,0,0,.5)",
        fontFamily: T.sans, fontSize: 44, lineHeight: 1.3, fontWeight: 600, textAlign: "center",
        opacity: appear * leave, transform: `translateY(${(1 - appear) * 16}px)`,
      }}>
        {words.map((w, i) => {
          const lit = p * words.length * 1.08 > i;
          return <span key={i} style={{ color: lit ? T.yellow : T.ink, transition: "none" }}>{w}{i < words.length - 1 ? " " : ""}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Chapter tag in the corner. */
export const Chapter: React.FC<{ n: number; label: string }> = ({ n, label }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 18], [-40, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", top: 56, left: 80, display: "flex", gap: 14, alignItems: "center", opacity: interpolate(frame, [0, 18], [0, 1], clamp), transform: `translateX(${x}px)` }}>
      <div style={{ background: T.yellow, color: T.black, fontFamily: T.sans, fontWeight: 800, fontSize: 26, borderRadius: 10, padding: "6px 14px" }}>{String(n).padStart(2, "0")}</div>
      <div style={{ color: T.ink, fontFamily: T.serif, fontSize: 34, fontWeight: 700, textShadow: "0 2px 12px #000" }}>{label}</div>
    </div>
  );
};

/** A browser window showing a page of the live site, with a slow camera move inside. */
export const Browser: React.FC<{
  src: string; imgHeight?: number; path?: string;
  /** [startFrame, endFrame] of the move; zoom from→to; scrollY from→to in image px */
  range?: [number, number]; zoom?: [number, number]; scroll?: [number, number]; origin?: string;
  scale?: number; tilt?: number; style?: React.CSSProperties;
}> = ({ src, imgHeight = 1080, path = "/", range = [0, 300], zoom = [1, 1.06], scroll = [0, 0], origin = "50% 30%", scale = 0.8, tilt = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = interpolate(frame, range, [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const W = 1920 * scale, H = 1080 * scale, bar = 56;
  const z = interpolate(t, [0, 1], zoom);
  const y = interpolate(t, [0, 1], scroll);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 70, ...style }}>
      <div style={{
        width: W, height: H + bar, borderRadius: 18, overflow: "hidden", background: T.card,
        boxShadow: `0 40px 120px rgba(0,0,0,.7), 0 0 0 2px ${T.yellow}66`,
        transform: `perspective(2400px) rotateY(${tilt}deg) translateY(${(1 - enter) * 60}px) scale(${0.94 + enter * 0.06})`,
        opacity: enter,
      }}>
        <div style={{ height: bar, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", background: "#1d1d1d", borderBottom: `1px solid ${T.line}` }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
          <div style={{ marginLeft: 18, flex: 1, height: 34, borderRadius: 17, background: "#0f0f0f", color: T.ink2, fontFamily: T.sans, fontSize: 20, display: "flex", alignItems: "center", padding: "0 18px", gap: 8 }}>
            <span style={{ color: T.yellow }}>🔒</span><span style={{ color: T.ink }}>{SITE}</span><span>{path === "/" ? "" : path}</span>
          </div>
        </div>
        <div style={{ position: "relative", width: W, height: H, overflow: "hidden" }}>
          <Img src={staticFile(`shots/${src}`)} style={{
            position: "absolute", left: 0, top: 0, width: W, height: (imgHeight / 1080) * H,
            transform: `translateY(${-y * scale}px) scale(${z})`, transformOrigin: origin,
          }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Yellow callout label that pops in at a frame, with a pointer dot. */
export const Callout: React.FC<{ at: number; x: number; y: number; text: string; dir?: "left" | "right"; until?: number }> = ({ at, x, y, text, dir = "right", until = 99999 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 14, stiffness: 160 } });
  const out = interpolate(frame, [until, until + 10], [1, 0], clamp);
  if (frame < at) return null;
  const pulse = 1 + 0.25 * Math.sin((frame - at) / 6);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: out }}>
      <div style={{ position: "absolute", width: 26, height: 26, borderRadius: 13, background: T.yellow, transform: `translate(-50%,-50%) scale(${s * pulse})`, boxShadow: `0 0 0 10px ${T.yellow}33` }} />
      <div style={{
        position: "absolute", top: -30, [dir === "right" ? "left" : "right"]: 34, whiteSpace: "nowrap",
        background: T.yellow, color: T.black, fontFamily: T.sans, fontWeight: 800, fontSize: 32, padding: "10px 22px", borderRadius: 14,
        transform: `scale(${s})`, transformOrigin: dir === "right" ? "left center" : "right center", boxShadow: "0 14px 40px rgba(0,0,0,.55)",
      } as React.CSSProperties}>{text}</div>
    </div>
  );
};

/** Soft animated yellow glow + film grain-ish vignette for depth. */
export const Backdrop: React.FC<{ hue?: string }> = ({ hue = T.yellow }) => {
  const frame = useCurrentFrame();
  const x = 50 + 18 * Math.sin(frame / 90), y = 40 + 12 * Math.cos(frame / 110);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${x}% ${y}%, ${hue}22, transparent 45%), radial-gradient(circle at ${100 - x}% ${100 - y}%, ${hue}14, transparent 40%), ${T.black}` }}>
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${T.line}55 1px, transparent 1px), linear-gradient(90deg, ${T.line}55 1px, transparent 1px)`, backgroundSize: "80px 80px", opacity: 0.35, transform: `translateY(${(frame * 0.4) % 80}px)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.75))" }} />
    </AbsoluteFill>
  );
};

export const fadeIn = (frame: number, at: number, len = 15) => interpolate(frame, [at, at + len], [0, 1], clamp);
export { clamp };
