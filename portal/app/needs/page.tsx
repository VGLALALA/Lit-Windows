import { Fragment } from "react";
import Link from "next/link";
import { q } from "@/lib/db";
import { demandGaps } from "@/lib/track";
import { EmptyStorefront } from "@/components/Storefront";

export const metadata = {
  title: "What Fergie is missing",
  description: "The things Fergie searches for that no local business offers yet. Counted, never tracked.",
};

/** The Empty Storefront bounty: real demand gaps from search counts. */
export default async function Needs() {
  const [gaps, thin, trend] = await Promise.all([
    demandGaps(20),
    q(`select query, sum(n)::int n, max(results)::int results from demand where day >= current_date - 90
        group by query having max(results) between 1 and 2 and sum(n) >= 10 order by n desc limit 8`),
    q(`select query, date_trunc('month', day)::date m, sum(n)::int n from demand where day >= current_date - 120
        and query in (select query from demand group by query having max(results) = 0 and sum(n) >= 10) group by 1, 2 order by 1, 2`),
  ]);
  const max = Math.max(1, ...gaps.map((g) => g.n));
  const byQuery: Record<string, { m: string; n: number }[]> = {};
  for (const r of trend as any[]) (byQuery[r.query] ||= []).push({ m: r.m, n: r.n });

  return (
    <>
      <h1>What Fergie is missing</h1>
      <p style={{ maxWidth: 720 }}>
        Every time someone searches the directory and finds nothing, we add one to a tally for that search, for that day.
        That&apos;s all we keep: no names, no cookies, no device, no history. Add enough of those tallies up and you get a picture
        of what the town wants and doesn&apos;t have. <b>If you&apos;re thinking of opening something, start here.</b>
      </p>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", margin: "1.5rem 0" }}>
        {gaps.slice(0, 4).map((g) => (
          <div key={g.query} id={encodeURIComponent(g.query)} style={{ maxWidth: 170 }}><EmptyStorefront query={g.query} n={g.n} /></div>
        ))}
      </div>

      <section className="card">
        <h2>Searches with no match in town (last 90 days)</h2>
        <div className="bars" style={{ gridTemplateColumns: "minmax(110px, max-content) 1fr max-content" }}>
          {gaps.map((g) => (
            <Fragment key={g.query}><b>{g.query}</b>
              <div style={{ display: "flex", height: 12, borderRadius: 6, overflow: "hidden", width: `${(g.n / max) * 100}%`, minWidth: 6 }}
                title={`From Fergie: ${g.local || 0} · Nearby: ${g.nearby || 0} · Further away: ${g.elsewhere || 0}`}>
                <span style={{ flex: g.local || 0, background: "var(--accent)" }} />
                <span style={{ flex: g.nearby || 0, background: "var(--amber)" }} />
                <span style={{ flex: g.elsewhere || 0, background: "var(--ink-2)" }} />
              </div>
              <span>{g.n}</span></Fragment>
          ))}
        </div>
        <p className="small" style={{ marginTop: ".6rem" }}>
          <span style={{ color: "var(--accent)" }}>■</span> from Fergie · <span style={{ color: "var(--amber)" }}>■</span> nearby towns · <span style={{ color: "var(--ink-2)" }}>■</span> further away or unknown.
          The region is coarse (town, nearby or elsewhere) and only came from the old tracking data. New searches are counted without one.
        </p>
      </section>

      {Object.keys(byQuery).length > 0 && (
        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Is it growing?</h2>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
            {Object.entries(byQuery).map(([query, pts]) => {
              const mx = Math.max(1, ...pts.map((p) => p.n));
              return (
                <div key={query}>
                  <b>{query}</b>
                  <svg viewBox={`0 0 ${pts.length * 30} 50`} style={{ width: "100%", height: 50 }} role="img" aria-label={`Monthly searches for ${query}`}>
                    {pts.map((p, i) => <rect key={i} x={i * 30 + 4} y={46 - (p.n / mx) * 42} width="22" height={(p.n / mx) * 42} rx="2" fill="var(--accent)"><title>{`${p.m.toString().slice(0, 7)}: ${p.n}`}</title></rect>)}
                  </svg>
                  <span className="small muted">{pts.map((p) => p.n).join(" → ")} per month</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {thin.length > 0 && (
        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Popular, but only one or two options</h2>
          <ul>{thin.map((t: any) => <li key={t.query}><Link href={`/directory?q=${encodeURIComponent(t.query)}`}>{t.query}</Link>: {t.n} searches, {t.results} {t.results === 1 ? "business" : "businesses"}</li>)}</ul>
        </section>
      )}
    </>
  );
}
