import Link from "next/link";
import type { Metadata } from "next";
import { q } from "@/lib/db";
import { openState, townNow } from "@/lib/hours";
import { categories, town, neighbourhoodName } from "@/lib/util";
import { countSearch } from "@/lib/track";
import { Storefront } from "@/components/Storefront";

export const metadata: Metadata = { title: "Directory", description: "Every business in Fergie: search by name, browse by category, see what's open now." };

export default async function Directory({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; open?: string; hood?: string }> }) {
  const sp = await searchParams;
  const query = (sp.q || "").trim().slice(0, 80);
  const [cats, t] = await Promise.all([categories(), town()]);

  const params: unknown[] = [];
  const where = ["not hidden"];
  if (sp.cat && cats[sp.cat]) { params.push(sp.cat); where.push(`category = $${params.length}`); }
  if (sp.hood) { params.push(sp.hood); where.push(`neighbourhood = $${params.length}`); }
  if (query) {
    const escaped = query.replace(/[\\%_]/g, "\\$&");
    params.push(`%${escaped}%`);
    const p = `$${params.length}`;
    where.push(`(name ilike ${p} escape '\\' or data->>'description' ilike ${p} escape '\\' or data->>'subcategory' ilike ${p} escape '\\'
      or data->>'tags' ilike ${p} escape '\\' or data->'owner_content'->>'text' ilike ${p} escape '\\' or data->>'cuisine' ilike ${p} escape '\\')`);
  }
  const rows = await q(`select id, name, category, neighbourhood, claim_status, data from businesses where ${where.join(" and ")} order by status, name`, params);

  const now = townNow();
  const withState = rows.map((b: any) => ({ ...b, st: openState(b.data, now) }));
  const shown = sp.open ? withState.filter((b) => b.st.state === "open") : withState;
  if (query && !sp.cat && !sp.hood) await countSearch(query, rows.length);

  const qs = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { q: query || undefined, cat: sp.cat, open: sp.open, hood: sp.hood, ...extra };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/directory?${s}` : "/directory";
  };

  return (
    <>
      <h1>Fergie business directory</h1>
      <form className="search-big" role="search" style={{ margin: "0 0 .5rem" }}>
        <label htmlFor="dq" className="skip">Search businesses</label>
        <input id="dq" name="q" defaultValue={query} placeholder="Search by name or what they do" />
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
        {sp.open && <input type="hidden" name="open" value={sp.open} />}
        {sp.hood && <input type="hidden" name="hood" value={sp.hood} />}
        <button className="btn">Search</button>
      </form>
      <nav className="chips" aria-label="Categories">
        <Link className="chip" href={qs({ cat: undefined })} aria-current={!sp.cat}>All</Link>
        {Object.entries(cats).map(([id, name]) => (
          <Link key={id} className="chip" href={qs({ cat: id })} aria-current={sp.cat === id}>{name}</Link>
        ))}
        <Link className="chip" href={qs({ open: sp.open ? undefined : "1" })} aria-current={!!sp.open}>● Open now</Link>
      </nav>
      <p className="muted">
        {shown.length} {shown.length === 1 ? "business" : "businesses"}
        {query && <> matching “{query}”</>}{sp.hood && <> in {neighbourhoodName(t, sp.hood)}</>}
      </p>

      {query && rows.length === 0 && (
        <div className="card" style={{ marginBottom: "1rem" }}>
          <h2>Nobody in Fergie lists “{query}” yet</h2>
          <p>We added one to the town&apos;s count of things people look for and can&apos;t find. We counted the search, not you.
            If enough neighbours look, it shows up as an empty storefront on Main Street. Maybe someone opens one.</p>
          <Link href="/needs" className="btn btn-ghost">See what else Fergie is missing</Link>
        </div>
      )}

      <div className="grid">
        {shown.map((b: any) => (
          <Link key={b.id} href={`/b/${b.id}`} className="card biz-card">
            <div className="biz-mini">
              <Storefront id={b.id} name={b.name} category={b.category} state={b.st.state} decor={b.data.decor} />
              <div>
                <h3>{b.name}</h3>
                <div className="small muted">{b.data.subcategory || cats[b.category]} · {neighbourhoodName(t, b.neighbourhood)}</div>
                <span className={`pill pill--${b.st.state}`}>{b.st.label}</span>
                <p className="small" style={{ marginTop: ".4rem" }}>{b.data.description}</p>
                {b.claim_status === "verified" && <span className="tag">✓ Owner-verified</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
