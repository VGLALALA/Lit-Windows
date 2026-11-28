import { headers } from "next/headers";
import { q, meta } from "./db";
import { townNow, TZ } from "./hours";

export async function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Local Fergie wall-clock time, matching the seed's timestamp format. */
export function nowLocal() {
  const n = townNow();
  const hh = String(Math.floor(n.minutes / 60)).padStart(2, "0");
  const mm = String(n.minutes % 60).padStart(2, "0");
  return `${n.date}T${hh}:${mm}:00`;
}
export const today = () => townNow().date;

export function fmtDate(d: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d.length === 10 ? d + "T12:00:00" : d) : d;
  return date.toLocaleDateString("en-CA", { ...opts, timeZone: d instanceof Date ? TZ : undefined });
}

export function timeAgo(d: string | Date) {
  const then = typeof d === "string" ? new Date(d) : d;
  const now = new Date(nowLocal());
  const s = Math.max(0, (now.getTime() - then.getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 14) {
    const days = Math.round(s / 86400);
    return `${days} ${days === 1 ? "day" : "days"} ago`;
  }
  return fmtDate(then);
}

export async function categories(): Promise<Record<string, string>> {
  const rows = await q<{ id: string; name: string }>(`select id, name from categories order by name`);
  return Object.fromEntries(rows.map((r) => [r.id, r.name]));
}

export async function town() {
  return (await meta<any>("town"))!;
}

export function neighbourhoodName(town: any, id: string | null | undefined) {
  return town?.neighbourhoods?.find((n: any) => n.id === id)?.name || id || "";
}

export const POST_KINDS: Record<string, string> = {
  lost_found: "Lost & found", road_closure: "Road closure", looking_for: "Looking for",
  help_offered: "Help offered", event: "Event", general: "General",
};

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function setPath(obj: any, dotted: string, value: unknown) {
  const keys = dotted.split(".");
  if (keys.some((k) => UNSAFE_KEYS.has(k))) return;
  let cur = obj;
  for (const k of keys.slice(0, -1)) { cur[k] ??= {}; cur = cur[k]; }
  cur[keys[keys.length - 1]] = value;
}

export const CATEGORY_COLORS: Record<string, string> = {
  "food-drink": "#c0533a", shopping: "#2f6f8f", "home-trades": "#7a6a3a", health: "#3f8a6b",
  "personal-care": "#a2547a", professional: "#4a5a7a", "arts-culture": "#7d4a9a", "farms-markets": "#5f8a2f",
  "lodging-tourism": "#b07a2a", "auto-transport": "#5a5a5a", community: "#2f7f7a", pets: "#9a6a3a",
};
