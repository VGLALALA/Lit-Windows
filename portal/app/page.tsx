import Link from "next/link";
import { q } from "@/lib/db";
import { MainStreet, saturdayNoon } from "@/components/MainStreet";
import { demandGaps } from "@/lib/track";
import { POST_KINDS, fmtDate, timeAgo, town, neighbourhoodName } from "@/lib/util";

export default async function Home({ searchParams }: { searchParams: Promise<{ erased?: string; at?: string }> }) {
  const sp = await searchParams;
  const [downtown, gaps, posts, events, notices, t] = await Promise.all([
    q(`select id, name, category, data from businesses where neighbourhood = 'downtown' and not hidden and status = 'open'`),
    demandGaps(4),
    q(`select id, kind, title, body, neighbourhood, created from board_posts where status = 'approved' order by created desc limit 8`),
    q(`select data from events where moderation_status = 'approved' and starts >= now() - interval '3 hours' order by starts limit 6`),
    q(`select data from notices where resolved is null order by issued desc limit 3`),
    town(),
  ]);

  return (
    <>
      {sp.erased && <p className="notice-ok">Your account has been erased. Thanks for being part of Fergie.</p>}
      <section className="hero">
        <h1>Welcome to Fergie</h1>
        <p>{t.summary} Everything here works without an account.</p>
        <form action="/directory" className="search-big" role="search">
          <label htmlFor="q" className="skip">Search Fergie</label>
          <input id="q" name="q" placeholder="Bakery, plumber, open now, butter tarts…" />
          <button className="btn">Search</button>
        </form>
      </section>

      <MainStreet businesses={downtown} gaps={gaps} at={sp.at === "saturday" ? saturdayNoon() : undefined} />

      {notices.length > 0 && (
        <section className="notices" aria-label="Town notices">
          {notices.map(({ data: n }: any) => (
            <div key={n.id} className={`notice notice--${n.severity} notice--${n.kind}`}>
              <b>{n.kind.replace(/_/g, " ")}</b> · {n.street}{n.neighbourhood ? `, ${neighbourhoodName(t, n.neighbourhood)}` : ""} — {n.text}{" "}
              <span className="muted small">Issued {fmtDate(n.issued)} · {n.source}</span>
            </div>
          ))}
        </section>
      )}

      <div className="split">
        <section>
          <h2>The corkboard at the general store</h2>
          <p className="muted">Lost dogs, road closures and neighbours helping neighbours. <Link href="/board">See the whole board →</Link></p>
          <div className="cork">
            {posts.map((p: any) => (
              <Link key={p.id} href={`/board/${p.id}`} className="note">
                <span className="kind">{POST_KINDS[p.kind] || p.kind}</span>
                <h3>{p.title}</h3>
                <p>{p.body.length > 90 ? p.body.slice(0, 88) + "…" : p.body}</p>
                <p className="small" style={{ marginTop: ".4rem", color: "#7a6a4a" }}>{timeAgo(p.created)}{p.neighbourhood ? ` · ${neighbourhoodName(t, p.neighbourhood)}` : ""}</p>
              </Link>
            ))}
          </div>
        </section>
        <aside>
          <h2>Coming up</h2>
          <div style={{ display: "grid", gap: ".6rem" }}>
            {events.map(({ data: e }: any) => (
              <div key={e.id} className="card">
                <b>{e.title}</b>
                <div className="small muted">
                  {new Date(e.starts).toLocaleString("en-CA", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Toronto" })}
                  {" · "}{e.location_text || "Fergie"}{e.is_free ? " · Free" : ""}
                </div>
                {e.event_status !== "scheduled" && <span className="pill pill--closed">{e.event_status.replace(/_/g, " ")}</span>}
              </div>
            ))}
            {!events.length && <p className="muted">No upcoming events listed.</p>}
          </div>
          <h2 style={{ marginTop: "1.5rem" }}>What Fergie is missing</h2>
          <p className="muted small">What people search for that no one in town offers yet. These are counts only, never who searched.</p>
          <ol>
            {gaps.map((g) => <li key={g.query}><b>{g.query}</b> — {g.n} searches</li>)}
          </ol>
          <Link href="/needs">See every gap →</Link>
        </aside>
      </div>
    </>
  );
}
