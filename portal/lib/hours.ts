// "Is it open right now?" computed in Fergie's own time zone, from the seed's hours format:
// hours.mon..sun = [["07:00","17:00"], ...]; [] = closed; null = unknown; close < open = past midnight.

export const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export const DAY_NAMES: Record<string, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};
export const TZ = "America/Toronto";

export type TownNow = { date: string; minutes: number; dow: number; hour: number; month: number; mmdd: string };

export function townNow(d = new Date()): TownNow {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    weekday: "short", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = Number(g("hour")) % 24;
  return {
    date: `${g("year")}-${g("month")}-${g("day")}`,
    minutes: hour * 60 + Number(g("minute")),
    dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")),
    hour,
    month: Number(g("month")),
    mmdd: `${g("month")}-${g("day")}`,
  };
}

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };

export function fmtTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const hh = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 || h === 24 ? "am" : "pm";
  return `${hh}${m ? ":" + String(m).padStart(2, "0") : ""} ${h === 0 || h === 24 ? "am" : suffix}`;
}

export function fmtIntervals(iv: string[][] | null | undefined) {
  if (iv == null) return "Unknown";
  if (!iv.length) return "Closed";
  return iv.map(([a, b]) => `${fmtTime(a)} – ${fmtTime(b)}`).join(", ");
}

function addDays(date: string, n: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function inSeason(b: any, mmdd: string) {
  const s = b.seasonal;
  if (!s?.open_from || !s?.open_to) return true;
  return s.open_from <= s.open_to ? mmdd >= s.open_from && mmdd <= s.open_to : mmdd >= s.open_from || mmdd <= s.open_to;
}

/** Intervals for a calendar date, applying holiday exceptions. null = unknown. */
function intervalsFor(b: any, date: string): { iv: string[][] | null; note?: string } {
  const ex = (b.hours_exceptions || []).find((e: any) => e.date === date);
  if (ex) return { iv: ex.closed ? [] : ex.hours || [], note: ex.note };
  if (!b.hours) return { iv: null };
  const dow = new Date(date + "T12:00:00Z").getUTCDay();
  return { iv: b.hours[DAY_KEYS[dow]] ?? null };
}

export type OpenState = { state: "open" | "closed" | "unknown"; label: string };

export function openState(b: any, now: TownNow = townNow()): OpenState {
  if (b.status === "closed") return { state: "closed", label: "Permanently closed" };
  if (!inSeason(b, now.mmdd)) return { state: "closed", label: `Seasonal · opens ${b.seasonal.open_from}` };
  const today = intervalsFor(b, now.date);
  const yesterday = intervalsFor(b, addDays(now.date, -1));

  // Past-midnight carry-over from yesterday.
  for (const [o, c] of yesterday.iv || []) {
    if (toMin(c) < toMin(o) && now.minutes < toMin(c)) return { state: "open", label: `Open until ${fmtTime(c)}` };
  }
  if (today.iv == null) return { state: "unknown", label: b.hours_note || "Hours not listed" };
  for (const [o, c] of today.iv) {
    const om = toMin(o), cm = toMin(c);
    const open = cm > om ? now.minutes >= om && now.minutes < cm : cm < om ? now.minutes >= om : false;
    if (open) return { state: "open", label: `Open until ${fmtTime(c)}` };
  }
  // Find next opening within a week.
  for (let i = 0; i < 8; i++) {
    const date = addDays(now.date, i);
    const { iv } = intervalsFor(b, date);
    for (const [o] of iv || []) {
      if (i === 0 && toMin(o) <= now.minutes) continue;
      const when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[DAY_KEYS[new Date(date + "T12:00:00Z").getUTCDay()]];
      return { state: "closed", label: `Opens ${when} ${fmtTime(o)}${today.note ? ` · ${today.note}` : ""}` };
    }
  }
  return { state: "closed", label: today.note || b.hours_note || "Closed" };
}

/** schema.org openingHoursSpecification for JSON-LD. */
export function openingHoursSpec(b: any) {
  if (!b.hours) return undefined;
  const out: any[] = [];
  for (const k of ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]) {
    for (const [o, c] of b.hours[k] || []) {
      out.push({ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${DAY_NAMES[k]}`, opens: o, closes: c });
    }
  }
  for (const e of b.hours_exceptions || []) {
    if (e.closed) out.push({ "@type": "OpeningHoursSpecification", validFrom: e.date, validThrough: e.date, opens: "00:00", closes: "00:00" });
    else for (const [o, c] of e.hours || []) out.push({ "@type": "OpeningHoursSpecification", validFrom: e.date, validThrough: e.date, opens: o, closes: c });
  }
  return out;
}
