import { Fragment } from "react";
import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser, isAdmin } from "@/lib/auth";
import { eraseAccount, setDecor } from "@/app/actions";
import { POST_KINDS, timeAgo } from "@/lib/util";
import { openState } from "@/lib/hours";
import { Storefront } from "@/components/Storefront";

export const metadata = { title: "Your Fergie", robots: { index: false } };

const ACTION_LABEL: Record<string, string> = { call: "Calls", website: "Website visits", directions: "Directions", booking: "Bookings", facebook: "Facebook", instagram: "Instagram" };

export default async function Me({ searchParams }: { searchParams: Promise<{ decor?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser("/me");
  const [owned, posts, submissions] = await Promise.all([
    q(`select id, name, category, data from businesses where owner_user_id = $1 and claim_status = 'verified' and not hidden order by name`, [user.id]),
    q(`select id, title, kind, status, created, rejection_reason from board_posts where author_user_id = $1 order by created desc limit 10`, [user.id]),
    q(`select r.id, r.kind, r.status, r.submitted, r.decision_note, b.name from review_queue r left join businesses b on b.id = r.business_id
        where r.submitted_by = $1 order by r.submitted desc limit 10`, [user.id]),
  ]);

  return (
    <>
      <h1>Hi, {user.display_name}</h1>
      <p className="muted">
        {owned.length ? "Your businesses, your posts and what you've sent in." : "Your posts and what you've sent in."}
        {isAdmin(user) && <> · <Link href="/admin">Go to the review queue →</Link></>}
      </p>
      {sp.decor && <p className="notice-ok">Your storefront is redecorated. Have a look on Main Street.</p>}

      {owned.map((b: any) => <OwnerPanel key={b.id} b={b} />)}

      <div className="split" style={{ marginTop: "1.5rem" }}>
        <section>
          <h2>Your board posts</h2>
          {posts.length ? (
            <ul>{posts.map((p: any) => <li key={p.id}><Link href={`/board/${p.id}`}>{p.title}</Link> <span className="small muted">· {POST_KINDS[p.kind]} · {p.status}{p.rejection_reason ? ` (${p.rejection_reason})` : ""} · {timeAgo(p.created)}</span></li>)}</ul>
          ) : <p className="muted">None yet. <Link href="/board/new">Post something →</Link></p>}
          <h2>What you&apos;ve sent in</h2>
          {submissions.length ? (
            <ul>{submissions.map((s: any) => <li key={s.id}>{s.kind.replace(/_/g, " ")}{s.name ? ` · ${s.name}` : ""}: <b>{s.status}</b> <span className="small muted">{timeAgo(s.submitted)}{s.decision_note ? ` — ${s.decision_note}` : ""}</span></li>)}</ul>
          ) : <p className="muted">No claims, corrections or reports yet.</p>}
        </section>
        <aside className="card">
          <h2>Your data</h2>
          <p className="small">We hold your display name, your email and your password (hashed), plus anything you post. Fergie doesn&apos;t set tracking cookies or keep a history of the pages you view.</p>
          {user.is_demo ? <p className="small muted">This is a shared demo account, so it can&apos;t be erased.</p> : (
            <form action={eraseAccount}>
              <button className="btn btn-ghost btn-small">Erase my account</button>
              <p className="small muted">Removes your name and email. Your posts stay up, credited to “Former resident”.</p>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}

async function OwnerPanel({ b }: { b: any }) {
  const [totals, actions, refs, weekly, ledger, owedRows] = await Promise.all([
    q(`select event, sum(n)::int n from biz_stats where business_id = $1 and day >= current_date - 30 group by event`, [b.id]),
    q(`select action, sum(n)::int n from biz_stats where business_id = $1 and event = 'contact_click' and day >= current_date - 30 group by action order by n desc`, [b.id]),
    q(`select coalesce(nullif(referrer, ''), 'direct') referrer, sum(n)::int n from biz_stats where business_id = $1 and event = 'page_view' and day >= current_date - 90 group by 1 order by n desc`, [b.id]),
    q(`select date_trunc('week', day)::date wk, sum(n)::int n from biz_stats where business_id = $1 and event = 'page_view' and day >= current_date - 91 group by 1 order by 1`, [b.id]),
    q(`select item, amount_cents, status, created from ledger where business_id = $1 order by created desc limit 5`, [b.id]),
    q<{ total: number }>(`select coalesce(sum(amount_cents), 0)::int total from ledger where business_id = $1 and status = 'owed'`, [b.id]),
  ]);
  const t = Object.fromEntries(totals.map((r: any) => [r.event, r.n]));
  const maxRef = Math.max(1, ...refs.map((r: any) => r.n));
  const maxWk = Math.max(1, ...weekly.map((w: any) => w.n));
  const owed = owedRows[0]?.total ?? 0;
  const st = openState(b.data);

  return (
    <section className="card" style={{ marginTop: "1rem" }}>
      <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end" }}>
        <div style={{ width: 90 }}><Storefront id={b.id} name={b.name} category={b.category} state={st.state} decor={b.data.decor} /></div>
        <div style={{ flex: 1 }}>
          <h2 style={{ marginBottom: ".2rem" }}>{b.name}</h2>
          <span className={`pill pill--${st.state}`}>{st.label}</span>
          <div className="row" style={{ display: "flex", gap: ".4rem", flexWrap: "wrap", marginTop: ".6rem" }}>
            <Link className="btn btn-small" href={`/b/${b.id}/edit`}>Edit listing (goes live)</Link>
            <Link className="btn btn-small btn-ghost" href={`/b/${b.id}`}>View page</Link>
            <Link className="btn btn-small btn-ghost" href={`/b/${b.id}/poster`}>Print window poster</Link>
          </div>
        </div>
      </div>

      <h3 style={{ marginTop: "1.2rem" }}>Last 30 days <span className="small muted">· counts only, never who</span></h3>
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        <div><span className="stat">{t.page_view || 0}</span>page views</div>
        <div><span className="stat">{t.contact_click || 0}</span>people reached out</div>
        <div><span className="stat">{t.share || 0}</span>shares</div>
      </div>
      {actions.length > 0 && <p className="small">{actions.map((a: any) => `${ACTION_LABEL[a.action] || a.action}: ${a.n}`).join(" · ")}</p>}

      <div className="split" style={{ marginTop: ".8rem" }}>
        <div>
          <h3>Weekly page views (13 weeks)</h3>
          <svg viewBox={`0 0 ${Math.max(1, weekly.length) * 22} 80`} style={{ width: "100%", height: 90 }} role="img" aria-label="Weekly page views bar chart">
            {weekly.map((w: any, i: number) => {
              const h = (w.n / maxWk) * 70;
              return <g key={i}><rect x={i * 22 + 3} y={76 - h} width="16" height={h} rx="2" fill="var(--accent)"><title>{`Week of ${w.wk}: ${w.n}`}</title></rect></g>;
            })}
          </svg>
        </div>
        <div>
          <h3>How people found you (90 days)</h3>
          <div className="bars">
            {refs.map((r: any) => (
              <Fragment key={r.referrer}><span>{r.referrer.replace(/_/g, " ")}</span><div className="bar" style={{ width: `${(r.n / maxRef) * 100}%` }} /><span>{r.n}</span></Fragment>
            ))}
          </div>
          <p className="small muted">“qr” is people who scanned your window poster.</p>
        </div>
      </div>

      <details style={{ marginTop: "1rem" }}>
        <summary>Dress up your storefront (optional, $5/month)</summary>
        <p className="small">Paid extras only change how <i>your</i> storefront looks. They never move you up the street or push anyone else down. The order on Main Street is by address, always.</p>
        <form action={setDecor.bind(null, b.id)} style={{ display: "flex", gap: ".5rem", flexWrap: "wrap", alignItems: "center" }}>
          <select name="decor" defaultValue={b.data.decor || "none"} style={{ width: "auto" }}>
            <option value="none">Plain (free)</option><option value="flowers">Window boxes ($5)</option><option value="lights">String lights ($5)</option>
          </select>
          <button className="btn btn-small">Save</button>
        </form>
        {ledger.length > 0 && (
          <p className="small" style={{ marginTop: ".5rem" }}>Owed to the town: <b>${(owed / 100).toFixed(2)}</b> (demo: tracked only, never charged). {ledger.map((l: any) => l.item).join("; ")}</p>
        )}
      </details>
    </section>
  );
}
