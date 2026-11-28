// A hand-drawn limestone storefront. The shop window glows when the business is open right now.
import { CATEGORY_COLORS } from "@/lib/util";

const WALLS = ["#ddd0b8", "#cdb994", "#e6dcc8", "#bfa883", "#a8573f", "#8e4c3b", "#7d8b74", "#c9c0ad", "#9fb1b8"];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

/** Split a sign name into at most two lines that fit the sign board. */
function signLines(name: string): string[] {
  const clean = name.replace(/^The /, "");
  if (clean.length <= 14) return [clean];
  const words = clean.split(" ");
  let a = "";
  while (words.length && (a + " " + words[0]).trim().length <= 14) a = (a + " " + words.shift()).trim();
  const b = words.join(" ");
  return [a || clean.slice(0, 14), b.length > 16 ? b.slice(0, 15) + "…" : b].filter(Boolean);
}

type Props = {
  id: string; name: string; category: string; state: "open" | "closed" | "unknown"; night?: boolean; decor?: string;
  width?: number;
};

export function Storefront({ id, name, category, state, night = false, decor }: Props) {
  const h = hash(id);
  const wall = WALLS[h % WALLS.length];
  const height = 150 + (h % 5) * 12; // varied rooflines
  const top = 230 - height;
  const awning = CATEGORY_COLORS[category] || "#666";
  const lit = state === "open";
  const lines = signLines(name);
  const roof = h % 3; // 0 flat cornice, 1 gable, 2 stepped
  const gid = `g-${id}`;

  return (
    <svg viewBox="0 0 150 230" className="storefront-svg" role="img" aria-label={`${name}: ${state === "open" ? "open now" : state === "closed" ? "closed now" : "hours unknown"}`}>
      <defs>
        <radialGradient id={gid} cx="50%" cy="60%" r="70%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="60%" stopColor="#ffd36b" />
          <stop offset="100%" stopColor="#f0a83a" />
        </radialGradient>
      </defs>

      {/* roof */}
      {roof === 1 && <polygon points={`8,${top + 2} 75,${top - 26} 142,${top + 2}`} fill={shade(wall, -30)} />}
      {roof === 2 && <path d={`M14 ${top} v-12 h24 v-8 h74 v8 h24 v12 z`} fill={shade(wall, -25)} />}

      {/* wall + cornice */}
      <rect x="8" y={top} width="134" height={height} fill={wall} />
      <rect x="4" y={top} width="142" height="9" fill={shade(wall, -35)} />
      {/* limestone courses */}
      {Array.from({ length: Math.floor(height / 18) }).map((_, i) => (
        <line key={i} x1="8" x2="142" y1={top + 22 + i * 18} y2={top + 22 + i * 18} stroke={shade(wall, -12)} strokeWidth="0.8" />
      ))}

      {/* upper windows */}
      {[30, 66, 102].map((x) => (
        <g key={x}>
          <rect x={x} y={top + 18} width="18" height="26" rx="2" fill={night && (h + x) % 3 === 0 ? "#ffe29a" : "#3c4a57"} />
          <rect x={x - 2} y={top + 43} width="22" height="3" fill={shade(wall, -30)} />
        </g>
      ))}

      {/* sign board */}
      <rect x="16" y={top + 56} width="118" height="34" rx="3" fill="#2a2522" />
      <rect x="18" y={top + 58} width="114" height="30" rx="2" fill="none" stroke="#c9a64a" strokeWidth="1" />
      {lines.map((l, i) => (
        <text key={i} x="75" y={top + 70 + i * 13 + (lines.length === 1 ? 6 : 0)} textAnchor="middle" fill="#f3e6c4"
          fontFamily="Georgia, 'Times New Roman', serif" fontSize={lines.length === 1 ? 13 : 11} fontWeight="700">
          {l}
        </text>
      ))}

      {/* awning */}
      <path d={`M10 196 L10 ${top + 96} L140 ${top + 96} L140 196`} fill="none" />
      <path d={`M10 ${top + 96} h130 l-8 22 h-114 z`} fill={awning} />
      {Array.from({ length: 6 }).map((_, i) => (
        <path key={i} d={`M${10 + i * 21.7 + 10} ${top + 96} h10.8 l-1.5 22 h-10.5 z`} fill="#ffffff" opacity="0.28" />
      ))}
      <path d={`M18 ${top + 118} q7 7 14 0 q7 7 14 0 q7 7 14 0 q7 7 14 0 q7 7 14 0 q7 7 14 0 q7 7 14 0 q7 7 14 0`} fill={awning} />

      {/* shop window + door */}
      <rect x="18" y={top + 128} width="72" height={230 - top - 128 - 6} fill={lit ? `url(#${gid})` : state === "unknown" ? "#7b828a" : "#26313c"} stroke="#3a2e26" strokeWidth="3" />
      <line x1="54" x2="54" y1={top + 128} y2="224" stroke="#3a2e26" strokeWidth="2" />
      {lit && <rect x="18" y={top + 128} width="72" height={230 - top - 134} fill="#fff" opacity="0.08" className="flicker" />}
      <rect x="100" y={top + 128} width="32" height={230 - top - 128 - 6} fill={shade(awning, -40)} stroke="#3a2e26" strokeWidth="3" />
      <circle cx="126" cy={top + 128 + (230 - top - 134) / 2} r="2" fill="#d9b44a" />
      <rect x="104" y={top + 134} width="24" height="16" rx="1" fill={lit ? "#ffe9a8" : "#1c242c"} opacity="0.9" />

      {/* open/closed card in window */}
      <rect x="28" y={top + 136} width="30" height="13" rx="2" fill={lit ? "#c0392b" : "#e8e1d4"} />
      <text x="43" y={top + 145.5} textAnchor="middle" fontSize="8" fontWeight="700" fill={lit ? "#fff" : "#444"} fontFamily="system-ui, sans-serif">
        {lit ? "OPEN" : state === "unknown" ? "ASK" : "CLOSED"}
      </text>

      {/* paid decoration: never moves the shop, only dresses it */}
      {decor === "flowers" && (
        <g>
          <rect x="16" y="219" width="76" height="8" fill="#6b4a2f" />
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx={21 + i * 8.5} cy="217" r="3.4" fill={["#e2557a", "#f1c232", "#ffffff"][i % 3]} />
          ))}
        </g>
      )}
      {decor === "lights" && (
        <g>
          <path d={`M10 ${top + 94} q32 10 65 0 q33 10 65 0`} stroke="#333" strokeWidth="0.8" fill="none" />
          {Array.from({ length: 12 }).map((_, i) => (
            <circle key={i} cx={14 + i * 11.5} cy={top + 96 + Math.sin((i / 11) * Math.PI * 2) * 3 + 2} r="2.2"
              fill={["#ffd36b", "#ff7b7b", "#8be38b", "#7bc4ff"][i % 4]} className="twinkle" style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </g>
      )}
    </svg>
  );
}

export function EmptyStorefront({ query, n }: { query: string; n: number }) {
  return (
    <svg viewBox="0 0 150 230" className="storefront-svg" role="img" aria-label={`Empty storefront: ${n} searches for ${query}, no listings`}>
      <rect x="8" y="70" width="134" height="160" fill="#cfc6b6" />
      <rect x="4" y="70" width="142" height="9" fill="#a89d8a" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={i} x1="8" x2="142" y1={92 + i * 18} y2={92 + i * 18} stroke="#bdb3a2" strokeWidth="0.8" />
      ))}
      {/* boarded window */}
      <rect x="18" y="124" width="114" height="100" fill="#3b3631" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x="14" y={130 + i * 24} width="122" height="14" fill="#a07a4c" transform={`rotate(${i % 2 ? -4 : 3} 75 ${137 + i * 24})`} />
      ))}
      {/* the town's notice */}
      <g transform="rotate(-3 75 118)">
        <rect x="26" y="84" width="98" height="70" fill="#fffdf4" stroke="#d9cfb8" />
        <circle cx="75" cy="88" r="2.5" fill="#c0392b" />
        <text x="75" y="100" textAnchor="middle" fontSize="8" fill="#7a6a4a" fontFamily="system-ui, sans-serif" letterSpacing="1">FERGIE IS LOOKING FOR</text>
        <text x="75" y="118" textAnchor="middle" fontSize={query.length > 13 ? 11 : 14} fontWeight="700" fill="#2a2522" fontFamily="Georgia, serif">
          {query.length > 18 ? query.slice(0, 17) + "…" : query}
        </text>
        <text x="75" y="134" textAnchor="middle" fontSize="9" fill="#c0392b" fontFamily="system-ui, sans-serif" fontWeight="700">{n} searches</text>
        <text x="75" y="146" textAnchor="middle" fontSize="8" fill="#555" fontFamily="system-ui, sans-serif">0 listings in town</text>
      </g>
      <rect x="40" y="160" width="70" height="16" rx="2" fill="#c0392b" />
      <text x="75" y="171.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif" letterSpacing="1">FOR LEASE</text>
    </svg>
  );
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  const r = c(n >> 16), g = c((n >> 8) & 0xff), b = c(n & 0xff);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
