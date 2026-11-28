import Link from "next/link";
import { Storefront, EmptyStorefront } from "./Storefront";
import { openState, townNow, type TownNow } from "@/lib/hours";

type Biz = { id: string; name: string; category: string; data: any };
type Gap = { query: string; n: number };

/** Time-of-day and season in Fergie decide how the street looks. */
export function skyFor(now = townNow()) {
  const h = now.hour;
  const period = h >= 6 && h < 9 ? "dawn" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 19 ? "dusk" : "night";
  const winter = [11, 12, 1, 2, 3].includes(now.month);
  return { period, winter, night: period === "night" || period === "dusk" };
}

/** "What would the street look like on Saturday at noon?" — for people browsing at night. */
export function saturdayNoon(): TownNow {
  const n = townNow();
  const d = new Date(n.date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + ((6 - n.dow + 7) % 7));
  const date = d.toISOString().slice(0, 10);
  return { date, minutes: 720, dow: 6, hour: 12, month: Number(date.slice(5, 7)), mmdd: date.slice(5) };
}

export function MainStreet({ businesses, gaps, at }: { businesses: Biz[]; gaps: Gap[]; at?: TownNow }) {
  const now = at || townNow();
  const preview = !!at;
  const sky = skyFor(now);
  // Order is by street then street number: never by payment.
  const sorted = [...businesses].sort((a, b) => {
    const [sa, na] = streetKey(a.data.address?.street), [sb, nb] = streetKey(b.data.address?.street);
    return sa.localeCompare(sb) || na - nb;
  });

  // Interleave empty lots (unmet demand) every few doors.
  const items: ({ kind: "biz"; b: Biz } | { kind: "gap"; g: Gap } | { kind: "sign"; street: string })[] = [];
  let lastStreet = "";
  let gapIdx = 0;
  sorted.forEach((b, i) => {
    const street = streetKey(b.data.address?.street)[0];
    if (street !== lastStreet) { items.push({ kind: "sign", street }); lastStreet = street; }
    items.push({ kind: "biz", b });
    if (i % 7 === 4 && gapIdx < gaps.length) items.push({ kind: "gap", g: gaps[gapIdx++] });
  });

  const openCount = sorted.filter((b) => openState(b.data, now).state === "open").length;

  return (
    <section className={`street street--${sky.period} ${sky.winter ? "street--winter" : ""}`} aria-label="Downtown Fergie, drawn as a street">
      <div className="street-sky" aria-hidden>
        {sky.night ? <div className="moon" /> : <div className="sun" />}
        {sky.period === "night" && <div className="stars" />}
        {sky.winter && <div className="snow">{Array.from({ length: 40 }).map((_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) * 0.7}s`, animationDuration: `${6 + (i % 5)}s` }} />)}</div>}
      </div>
      <div className="street-caption">
        <strong>{openCount} of {sorted.length}</strong> downtown doors {preview ? "open on Saturday at noon" : "are open right now"}
        <span className="muted"> · lit windows are open · scroll the street → · </span>
        {preview ? <Link href="/">Back to right now</Link> : <Link href="/?at=saturday">See Saturday at noon</Link>}
      </div>
      <div className="street-scroll" tabIndex={0} aria-label="Scrollable street of storefronts">
       <div className="street-inner">
        <div className="street-row">
          {items.map((it, i) => {
            if (it.kind === "sign") return (
              <div key={`s${i}`} className="street-sign" aria-hidden><span>{it.street}</span><i /></div>
            );
            if (it.kind === "gap") return (
              <Link key={`g${i}`} href={`/needs#${encodeURIComponent(it.g.query)}`} className="shop shop--empty">
                <EmptyStorefront query={it.g.query} n={it.g.n} />
              </Link>
            );
            const st = openState(it.b.data, now);
            return (
              <Link key={it.b.id} href={`/b/${it.b.id}`} className={`shop shop--${st.state}`} title={`${it.b.name}: ${st.label}`}>
                <Storefront id={it.b.id} name={it.b.name} category={it.b.category} state={st.state} night={sky.night} decor={it.b.data.decor} />
                <span className="shop-label">{st.label}</span>
              </Link>
            );
          })}
        </div>
        <div className="sidewalk" aria-hidden />
        <div className="road" aria-hidden />
       </div>
      </div>
    </section>
  );
}

function streetKey(street = ""): [string, number] {
  const m = street.match(/^(\d+)\s+(.*)$/);
  return m ? [m[2], Number(m[1])] : [street, 0];
}
