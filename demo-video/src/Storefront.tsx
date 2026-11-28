// Same storefront drawing as the portal (portal/components/Storefront.tsx), with a 0–1 `glow` so windows can light up over time.
import React from "react";

const CATEGORY_COLORS: Record<string, string> = {
  "food-drink": "#c0533a", shopping: "#2f6f8f", health: "#3f8a6b", "personal-care": "#a2547a", professional: "#4a5a7a",
  "arts-culture": "#7d4a9a", "farms-markets": "#5f8a2f", "lodging-tourism": "#b07a2a", community: "#2f7f7a", pets: "#9a6a3a",
};
const WALLS = ["#ddd0b8", "#cdb994", "#e6dcc8", "#bfa883", "#a8573f", "#8e4c3b", "#7d8b74", "#c9c0ad", "#9fb1b8"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  return `#${((c(n >> 16) << 16) | (c((n >> 8) & 0xff) << 8) | c(n & 0xff)).toString(16).padStart(6, "0")}`;
}
function signLines(name: string): string[] {
  const clean = name.replace(/^The /, "");
  if (clean.length <= 14) return [clean];
  const words = clean.split(" ");
  let a = "";
  while (words.length && (a + " " + words[0]).trim().length <= 14) a = (a + " " + words.shift()).trim();
  return [a, words.join(" ")].filter(Boolean);
}

export const Storefront: React.FC<{ id: string; name: string; category: string; glow: number; style?: React.CSSProperties }> = ({ id, name, category, glow, style }) => {
  const h = hash(id), wall = WALLS[h % WALLS.length], height = 150 + (h % 5) * 12, top = 230 - height;
  const awning = CATEGORY_COLORS[category] || "#666", lines = signLines(name), roof = h % 3;
  const win = `rgb(${Math.round(38 + glow * 217)}, ${Math.round(49 + glow * 162)}, ${Math.round(60 + glow * 47)})`;
  return (
    <svg viewBox="0 0 150 230" style={style}>
      {roof === 1 && <polygon points={`8,${top + 2} 75,${top - 26} 142,${top + 2}`} fill={shade(wall, -30)} />}
      {roof === 2 && <path d={`M14 ${top} v-12 h24 v-8 h74 v8 h24 v12 z`} fill={shade(wall, -25)} />}
      <rect x="8" y={top} width="134" height={height} fill={wall} />
      <rect x="4" y={top} width="142" height="9" fill={shade(wall, -35)} />
      {Array.from({ length: Math.floor(height / 18) }).map((_, i) => <line key={i} x1="8" x2="142" y1={top + 22 + i * 18} y2={top + 22 + i * 18} stroke={shade(wall, -12)} strokeWidth="0.8" />)}
      {[30, 66, 102].map((x) => <rect key={x} x={x} y={top + 18} width="18" height="26" rx="2" fill={(h + x) % 3 === 0 ? `rgba(255,226,154,${glow})` : "#3c4a57"} stroke="#3c4a57" />)}
      <rect x="16" y={top + 56} width="118" height="34" rx="3" fill="#2a2522" />
      <rect x="18" y={top + 58} width="114" height="30" rx="2" fill="none" stroke="#c9a64a" strokeWidth="1" />
      {lines.map((l, i) => (
        <text key={i} x="75" y={top + 70 + i * 13 + (lines.length === 1 ? 6 : 0)} textAnchor="middle" fill="#f3e6c4" fontFamily="Georgia, serif" fontSize={lines.length === 1 ? 13 : 11} fontWeight="700">{l}</text>
      ))}
      <path d={`M10 ${top + 96} h130 l-8 22 h-114 z`} fill={awning} />
      {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M${20 + i * 21.7} ${top + 96} h10.8 l-1.5 22 h-10.5 z`} fill="#fff" opacity="0.28" />)}
      <rect x="18" y={top + 128} width="72" height={96 - top + 0} fill={win} stroke="#3a2e26" strokeWidth="3" style={{ filter: glow > 0.5 ? `drop-shadow(0 0 ${glow * 14}px #ffd36b)` : undefined }} />
      <line x1="54" x2="54" y1={top + 128} y2="224" stroke="#3a2e26" strokeWidth="2" />
      <rect x="100" y={top + 128} width="32" height={96 - top} fill={shade(awning, -40)} stroke="#3a2e26" strokeWidth="3" />
      <rect x="28" y={top + 136} width="30" height="13" rx="2" fill={glow > 0.5 ? "#c0392b" : "#e8e1d4"} />
      <text x="43" y={top + 145.5} textAnchor="middle" fontSize="8" fontWeight="700" fill={glow > 0.5 ? "#fff" : "#444"} fontFamily="system-ui, sans-serif">{glow > 0.5 ? "OPEN" : "CLOSED"}</text>
    </svg>
  );
};
