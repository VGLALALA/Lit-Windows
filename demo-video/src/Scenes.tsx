import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { T, SITE, scene } from "./theme";
import { Backdrop, Browser, Callout, Chapter, Subtitles, Voice, clamp, fadeIn } from "./components";
import { Storefront } from "./Storefront";

/* ---------------- 1. Intro: the street wakes up ---------------- */
const SHOPS = [
  ["bannock-bakehouse", "Bannock Bakehouse", "food-drink"], ["chapter-and-verse", "Chapter and Verse", "shopping"],
  ["highland-grind", "Highland Grind", "food-drink"], ["fergie-public-library", "Fergie Public Library", "community"],
  ["tartan-and-thread", "Tartan and Thread", "shopping"], ["the-toy-chest", "The Toy Chest", "shopping"],
  ["riverside-pharmacy", "Riverside Pharmacy", "health"],
];

export const Intro: React.FC = () => {
  const s = scene("intro");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dawn = interpolate(frame, [s.lines[0].from, s.lines[1].from + 20], [0, 1], clamp);
  const sky = `linear-gradient(${mix("#0c1430", "#f6b7a0", dawn)}, ${mix("#2a3360", "#fde7c7", dawn)})`;
  const titleAt = s.lines[1].from;
  const title = "Lit Windows";
  return (
    <AbsoluteFill style={{ background: sky }}>
      <div style={{ position: "absolute", right: 220, top: interpolate(dawn, [0, 1], [120, 70]), width: 110, height: 110, borderRadius: 55,
        background: dawn < 0.5 ? "#f3efe2" : "radial-gradient(#fff6c8, #ffd36b)", boxShadow: `0 0 ${40 + dawn * 60}px ${dawn < 0.5 ? "#f3efe299" : "#ffd36b"}` }} />
      {/* stars fade with dawn */}
      {Array.from({ length: 40 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: `${(i * 53) % 100}%`, top: `${(i * 29) % 45}%`, width: 3, height: 3, borderRadius: 2, background: "#fff", opacity: (1 - dawn) * (0.4 + 0.6 * Math.abs(Math.sin(frame / 20 + i))) }} />
      ))}
      <div style={{ position: "absolute", bottom: 150, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 4 }}>
        {SHOPS.map(([id, name, cat], i) => {
          const g = spring({ frame: frame - (s.lines[0].from + 25 + i * 10), fps, config: { damping: 20 } });
          return <Storefront key={id} id={id} name={name} category={cat} glow={g} style={{ width: 250, height: 383 }} />;
        })}
      </div>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 150, background: `linear-gradient(#b9b2a6 0 26px, #3b3d40 26px)` }}>
        <div style={{ position: "absolute", top: 82, left: 0, right: 0, height: 6, background: `repeating-linear-gradient(90deg, ${T.yellow} 0 70px, transparent 70px 120px)`, transform: `translateX(${-(frame * 3) % 120}px)` }} />
      </div>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 120 }}>
        <div style={{ display: "flex", fontFamily: T.serif, fontSize: 168, fontWeight: 700, color: T.yellow, textShadow: "0 6px 40px rgba(0,0,0,.6), 0 0 60px #ffd60a66" }}>
          {title.split("").map((ch, i) => {
            const p = spring({ frame: frame - titleAt - i * 2, fps, config: { damping: 12, stiffness: 140 } });
            return <span key={i} style={{ display: "inline-block", opacity: p, transform: `translateY(${(1 - p) * 60}px) rotate(${(1 - p) * -12}deg)`, whiteSpace: "pre" }}>{ch}</span>;
          })}
        </div>
        <div style={{ fontFamily: T.sans, fontSize: 46, color: T.ink, opacity: fadeIn(frame, titleAt + 24), textShadow: "0 2px 16px #000", background: "rgba(11,11,11,.55)", padding: "8px 26px", borderRadius: 14 }}>
          Fergie&apos;s own front door to the internet
        </div>
      </AbsoluteFill>
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 2. The problem ---------------- */
export const Problem: React.FC = () => {
  const s = scene("problem");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const posts = [
    { t: "Lost dog near Mill Pond — anyone?", ad: false }, { t: "SPONSORED · 40% off national chain", ad: true },
    { t: "Bridge St closed until the 29th", ad: false }, { t: "SPONSORED · You won't believe…", ad: true },
    { t: "Is the bakery open Monday?", ad: false }, { t: "SPONSORED · Big-box mega sale", ad: true },
    { t: "Who fixes bikes around here?", ad: false }, { t: "SPONSORED · Download our app", ad: true },
  ];
  const scroll = (frame * 2.2) % (posts.length * 130);
  const words = ["Who", "owns", "the", "town's", "front", "door?"];
  return (
    <AbsoluteFill>
      <Backdrop hue="#ff5a3c" />
      <Chapter n={1} label="The problem" />
      <div style={{ position: "absolute", left: 120, top: 300, width: 860 }}>
        <div style={{ fontFamily: T.serif, fontSize: 104, lineHeight: 1.05, fontWeight: 700, color: T.ink }}>
          {words.map((w, i) => {
            const p = spring({ frame: frame - 10 - i * 6, fps, config: { damping: 16 } });
            return <span key={i} style={{ display: "inline-block", marginRight: 26, opacity: p, transform: `translateY(${(1 - p) * 40}px)`, color: i >= 4 ? T.yellow : T.ink }}>{w}</span>;
          })}
        </div>
        <div style={{ marginTop: 30, fontFamily: T.sans, fontSize: 40, color: T.ink2, opacity: fadeIn(frame, s.lines[1].from) }}>
          Lost dogs, road closures and local shops, buried between ads on someone else&apos;s feed.
        </div>
      </div>
      <div style={{ position: "absolute", right: 140, top: 140, width: 640, height: 760, overflow: "hidden", borderRadius: 24, border: `2px solid ${T.line}`, background: "#121212",
        maskImage: "linear-gradient(transparent, #000 15%, #000 85%, transparent)" }}>
        <div style={{ transform: `translateY(${-scroll}px)` }}>
          {[...posts, ...posts, ...posts].map((p, i) => (
            <div key={i} style={{ margin: 18, height: 94, borderRadius: 16, padding: "0 24px", display: "flex", alignItems: "center",
              background: p.ad ? "#2a1a17" : "#1c1c1c", border: `1px solid ${p.ad ? "#ff5a3c55" : T.line}`, color: p.ad ? "#ff9f8c" : T.ink2,
              fontFamily: T.sans, fontSize: 28, fontWeight: p.ad ? 700 : 500, filter: p.ad ? undefined : "blur(0.4px)" }}>{p.t}</div>
          ))}
        </div>
      </div>
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 3. Main Street ---------------- */
export const Street: React.FC = () => {
  const s = scene("street");
  const frame = useCurrentFrame();
  const panStart = s.lines[1].from - 10, panEnd = s.lines[2].from + 10;
  const imgH = 760, imgW = Math.round(10616 * (imgH / 728));
  const x = interpolate(frame, [panStart, panEnd], [0, -(imgW - 1920)], { ...clamp, easing: Easing.inOut(Easing.sin) });
  return (
    <AbsoluteFill>
      <Backdrop />
      <Sequence name="Home page" durationInFrames={panStart + 15}>
        <Browser src="home.png" range={[0, panStart]} zoom={[1, 1.18]} origin="50% 62%" />
        <Callout at={40} x={1020} y={610} text="Every downtown business, drawn by hand" />
      </Sequence>
      <Sequence name="Street pan" from={panStart} durationInFrames={panEnd - panStart + 25}>
        <AbsoluteFill style={{ opacity: fadeIn(frame - panStart, 0, 12) }}>
          <Img src={staticFile("shots/street-wide.png")} style={{ position: "absolute", top: 150, left: x, height: imgH, width: imgW, borderRadius: 20 }} />
          <div style={{ position: "absolute", top: 58, left: 480, right: 80, display: "flex", justifyContent: "space-between", fontFamily: T.sans, fontSize: 34, color: T.ink }}>
            <span><b style={{ color: T.yellow }}>●</b> Lit window = open right now</span>
            <span style={{ color: T.ink2 }}>Real hours · holidays · seasons · Fergie&apos;s time zone</span>
          </div>
        </AbsoluteFill>
      </Sequence>
      <Sequence name="Night + no account" from={panEnd}>
        <Browser src="home-now.png" range={[0, 200]} zoom={[1.0, 1.12]} origin="50% 60%" tilt={-6} />
        <Callout at={30} x={300} y={250} text="No account needed" />
      </Sequence>
      <Chapter n={2} label="Main Street" />
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 4. What Fergie is missing ---------------- */
export const Needs: React.FC = () => {
  const s = scene("needs");
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Backdrop />
      <Sequence name="Needs page" durationInFrames={s.lines[1].from + 70}>
        <Browser src="needs.png" imgHeight={1502} path="/needs" range={[10, s.lines[1].from + 40]} zoom={[1, 1.35]} origin="12% 26%" />
        <Callout at={s.lines[0].from + 30} x={700} y={420} text="Searched for. Not in town." />
      </Sequence>
      <Sequence name="Search miss" from={s.lines[1].from + 55}>
        <Browser src="search-miss.png" path="/directory?q=bike+repair" range={[0, 150]} zoom={[1, 1.15]} origin="30% 25%" tilt={5} />
        <Callout at={25} x={560} y={430} text="Counted, never tracked" />
      </Sequence>
      <div style={{ position: "absolute", right: 110, top: 70, fontFamily: T.serif, fontWeight: 700, fontSize: 96, color: T.yellow, opacity: fadeIn(frame, s.lines[1].from) * interpolate(frame, [s.lines[1].from + 50, s.lines[1].from + 60], [1, 0], clamp), textShadow: "0 6px 30px #000" }}>
        63 → 0
      </div>
      <Chapter n={3} label="What Fergie is missing" />
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 5. Business pages ---------------- */
const JSONLD = `{
  "@type": "Bakery",
  "name": "Bannock Bakehouse",
  "address": { "streetAddress": "59 Market Square" },
  "openingHoursSpecification": [
    { "dayOfWeek": "Tuesday", "opens": "07:00", "closes": "17:00" },
    …
  ]
}`;

export const Business: React.FC = () => {
  const s = scene("business");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const codeIn = spring({ frame: frame - s.lines[2].from, fps, config: { damping: 18 } });
  const typed = Math.floor(interpolate(frame, [s.lines[2].from + 10, s.lines[2].from + 90], [0, JSONLD.length], clamp));
  return (
    <AbsoluteFill>
      <Backdrop />
      <Browser src="business.png" imgHeight={1617} path="/b/bannock-bakehouse" range={[s.lines[2].from, s.durationInFrames]} scroll={[0, 120]} zoom={[1, 1.04]} origin="50% 0%"
        style={{ transform: `translateX(${-codeIn * 260}px) scale(${1 - codeIn * 0.12})` }} />
      <Callout at={s.lines[0].from + 40} x={1320} y={298} dir="left" text="Source + date on every fact" until={s.lines[1].from} />
      <Callout at={s.lines[1].from + 10} x={903} y={504} text="Straight to the business" until={s.lines[2].from} />
      <div style={{ position: "absolute", right: 90, top: 210, width: 760, padding: 34, borderRadius: 20, background: "#0f0f0f", border: `2px solid ${T.yellow}`,
        fontFamily: "Consolas, ui-monospace, monospace", fontSize: 25, lineHeight: 1.45, color: T.ink, whiteSpace: "pre",
        opacity: codeIn, transform: `translateX(${(1 - codeIn) * 300}px)`, boxShadow: "0 30px 90px rgba(0,0,0,.7)" }}>
        <div style={{ color: T.yellow, fontFamily: T.sans, fontWeight: 800, fontSize: 28, marginBottom: 14 }}>schema.org · JSON-LD</div>
        {JSONLD.slice(0, typed)}<span style={{ opacity: frame % 20 < 10 ? 1 : 0, color: T.yellow }}>▍</span>
      </div>
      <Chapter n={4} label="Business pages" />
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 6. Community board ---------------- */
export const Board: React.FC = () => {
  const s = scene("board");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = s.lines[1].from;
  const og = spring({ frame: frame - at, fps, config: { damping: 14 } });
  const fl = spring({ frame: frame - at - 40, fps, config: { damping: 14 } });
  const dim = interpolate(frame, [at, at + 15], [1, 0.35], clamp);
  return (
    <AbsoluteFill>
      <Backdrop />
      <div style={{ position: "absolute", inset: 0, opacity: dim }}>
        <Browser src="board.png" path="/board" range={[0, at]} zoom={[1, 1.12]} origin="50% 45%" />
      </div>
      <Callout at={40} x={1140} y={240} text="Every post reviewed by a person" until={at} />
      <div style={{ position: "absolute", right: 140, top: 150, width: 820, transform: `rotate(${(1 - og) * 14 + 3}deg) translateY(${(1 - og) * -500}px)`, opacity: og }}>
        <div style={{ fontFamily: T.sans, fontWeight: 800, fontSize: 28, color: T.yellow, marginBottom: 10 }}>Share preview</div>
        <Img src={staticFile("shots/og.png")} style={{ width: 820, borderRadius: 14, boxShadow: "0 30px 80px rgba(0,0,0,.7)" }} />
      </div>
      <div style={{ position: "absolute", left: 110, top: 430, width: 700, height: 420, overflow: "hidden", borderRadius: 10, background: "#fff",
        transform: `rotate(${(1 - fl) * -16 - 4}deg) translateY(${(1 - fl) * 700}px)`, opacity: fl, boxShadow: "0 30px 80px rgba(0,0,0,.7)" }}>
        <Img src={staticFile("shots/flyer.png")} style={{ width: 1720, marginLeft: -510, marginTop: -150 }} />
        <div style={{ position: "absolute", bottom: 14, left: 14, background: T.yellow, color: T.black, fontFamily: T.sans, fontWeight: 800, fontSize: 26, padding: "6px 14px", borderRadius: 10 }}>Tear-off flyer + QR</div>
      </div>
      <Chapter n={5} label="The corkboard" />
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 7. Owners & admins ---------------- */
export const Roles: React.FC = () => {
  const s = scene("roles");
  const [a, b, c] = s.lines.map((l) => l.from);
  return (
    <AbsoluteFill>
      <Backdrop />
      <Sequence name="Owner edit" durationInFrames={b + 10}>
        <Browser src="edit.png" path="/b/bannock-bakehouse/edit" range={[0, b]} zoom={[1, 1.2]} origin="30% 30%" tilt={-5} />
        <Callout at={a + 50} x={760} y={330} text="Verified owner → live instantly" />
      </Sequence>
      <Sequence name="Admin queue" from={b} durationInFrames={c - b + 10}>
        <Browser src="admin.png" path="/admin" range={[0, c - b]} zoom={[1, 1.15]} origin="40% 40%" tilt={5} />
        <Callout at={30} x={330} y={640} text="Checked on the server" dir="right" />
      </Sequence>
      <Sequence name="Demo logins" from={c}>
        <Browser src="login.png" path="/login" range={[0, 120]} zoom={[1, 1.22]} origin="50% 30%" />
        <Callout at={20} x={560} y={355} text="One click per role" />
      </Sequence>
      <Chapter n={6} label="Owners & admins" />
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 8. Privacy ---------------- */
export const Privacy: React.FC = () => {
  const s = scene("privacy");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const second = s.lines[1].from;
  const tiles = [
    { big: "0", label: "tracking cookies" },
    { big: "0", label: "visitor IDs" },
    { big: "Σ", label: "daily counts only" },
  ];
  const out = interpolate(frame, [second - 10, second + 10], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 60, flexDirection: "row", opacity: out }}>
        {tiles.map((t, i) => {
          const p = spring({ frame: frame - s.lines[0].from - 50 - i * 22, fps, config: { damping: 13 } });
          return (
            <div key={i} style={{ width: 440, height: 440, borderRadius: 32, background: T.card, border: `3px solid ${T.yellow}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              transform: `scale(${p}) rotate(${(1 - p) * 8}deg)`, boxShadow: `0 0 80px ${T.yellow}33` }}>
              <div style={{ fontFamily: T.serif, fontSize: 220, fontWeight: 700, color: T.yellow, lineHeight: 1 }}>{t.big}</div>
              <div style={{ fontFamily: T.sans, fontSize: 40, color: T.ink, marginTop: 12 }}>{t.label}</div>
            </div>
          );
        })}
      </AbsoluteFill>
      <Sequence name="Owner counts" from={second}>
        <Browser src="me.png" imgHeight={1164} path="/me" range={[0, 200]} zoom={[1, 1.25]} origin="50% 55%" />
        <Callout at={30} x={420} y={560} text="Counts, never who" />
      </Sequence>
      <Chapter n={7} label="Groups, not people" />
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

/* ---------------- 9. Outro ---------------- */
export const Outro: React.FC = () => {
  const s = scene("outro");
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 6, fps, config: { damping: 14 } });
  const glow = 0.6 + 0.4 * Math.sin(frame / 8);
  return (
    <AbsoluteFill>
      <Backdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30, transform: `scale(${0.9 + p * 0.1})`, opacity: p }}>
        <div style={{ width: 150, height: 150, borderRadius: 18, border: `8px solid ${T.ink}`, background: T.yellow, boxShadow: `0 0 ${60 + glow * 80}px ${T.yellow}`, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, padding: 8 }}>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{ background: i === 1 ? "#fff6c8" : T.yellow, borderRadius: 4, boxShadow: "inset 0 0 0 3px #0b0b0b33" }} />)}
        </div>
        <div style={{ fontFamily: T.serif, fontSize: 150, fontWeight: 700, color: T.yellow }}>Lit Windows</div>
        <div style={{ fontFamily: T.sans, fontSize: 50, color: T.ink, background: T.card, border: `2px solid ${T.yellow}`, padding: "12px 34px", borderRadius: 999 }}>{SITE}</div>
        <div style={{ fontFamily: T.sans, fontSize: 30, color: T.ink2, marginTop: 20, opacity: fadeIn(frame, 40) }}>
          Fergie is a fictional town · Voice: Windows text-to-speech · Music: original, generated in code
        </div>
      </AbsoluteFill>
      <Voice s={s} />
      <Subtitles s={s} />
    </AbsoluteFill>
  );
};

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}
