import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { q, one } from "@/lib/db";
import { currentUser, canEditDirectly, isVerifiedOwner } from "@/lib/auth";
import { openState, townNow, fmtIntervals, DAY_NAMES, DAY_KEYS, openingHoursSpec } from "@/lib/hours";
import { categories, town, neighbourhoodName, fmtDate, siteUrl } from "@/lib/util";
import { countBiz } from "@/lib/track";
import { Storefront } from "@/components/Storefront";
import { ShareButtons } from "@/components/ShareButtons";
import { claimBusiness, flagMistake, requestRemoval } from "@/app/actions";

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

async function load(id: string) {
  return one(`select id, name, category, neighbourhood, claim_status, owner_user_id, hidden, data from businesses where id = $1`, [id]);
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = await load((await params).id);
  if (!b || b.hidden) return { title: "Not found" };
  return {
    title: b.name,
    description: b.data.description,
    openGraph: { title: `${b.name} · Fergie`, description: b.data.description, type: "website" },
  };
}

/** Which source, and how fresh, for a given field (latest entry wins). */
function sourceOf(b: any, field: string) {
  const s = [...(b.sources || [])].reverse().find((x: any) => x.fields?.includes(field));
  return s ? `${s.source} · ${fmtDate(s.as_of)}` : "source unknown";
}
const Src = ({ b, f }: { b: any; f: string }) => <span className="src" title="Where this fact came from, and when">{sourceOf(b, f)}</span>;

const ATTR_LABELS: Record<string, string> = {
  wheelchair: "Wheelchair access", toilets_wheelchair: "Accessible toilet", changing_table: "Changing table", parking: "Parking",
  indoor_seating: "Indoor seating", outdoor_seating: "Outdoor seating", takeaway: "Takeaway", delivery: "Delivery",
  reservation: "Reservations", internet_access: "Wi-Fi", dog: "Dogs welcome", air_conditioning: "Air conditioning", kid_friendly: "Kid-friendly",
};

export default async function BusinessPage({ params, searchParams }: P) {
  const { id } = await params;
  const sp = await searchParams;
  const row = await load(id);
  if (!row || row.hidden) notFound();
  const b = row.data;
  const [user, cats, t, base] = await Promise.all([currentUser(), categories(), town(), siteUrl()]);
  const [updates, shoutouts, people, canEdit, isOwner, myClaim] = await Promise.all([
    q(`select data from business_updates where business_id = $1 and (expires is null or expires > now()) order by created desc limit 5`, [id]),
    q(`select s.text, s.created, u.display_name from shoutouts s left join users u on u.id = s.author_user_id
        where s.business_id = $1 and s.status in ('approved','visible','published') order by s.created desc limit 6`, [id]),
    q(`select r.role, u.display_name from business_roles r join users u on u.id = r.user_id
        where r.business_id = $1 and r.public and u.account_status = 'active'`, [id]),
    canEditDirectly(user, id),
    isVerifiedOwner(user, id),
    user ? one(`select status from review_queue where kind = 'claim' and business_id = $1 and submitted_by = $2 order by submitted desc limit 1`, [id, user.id]) : null,
  ]);
  await countBiz(id, "page_view", "", sp.src === "qr" ? "qr" : "");

  const now = townNow();
  const st = openState(b, now);
  const url = `${base}/b/${id}`;
  const todayKey = DAY_KEYS[now.dow];
  const upcomingEx = (b.hours_exceptions || []).filter((e: any) => e.date >= now.date).slice(0, 4);
  const deals = (b.deals || []).filter((d: any) => !d.ends || d.ends >= now.date);
  const attrs = Object.entries(b.attributes || {}).filter(([k]) => ATTR_LABELS[k]);

  const sameAs = [b.website, ...Object.values(b.social || {})].filter(Boolean);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": b.schema_type || "LocalBusiness",
    "@id": url,
    name: b.name,
    description: b.description,
    url,
    ...(sameAs.length > 0 && { sameAs }),
    ...(b.phone && { telephone: b.phone }),
    address: { "@type": "PostalAddress", streetAddress: b.address.street, addressLocality: b.address.town, addressRegion: b.address.province, addressCountry: "CA" },
    ...(b.geo && { geo: { "@type": "GeoCoordinates", latitude: b.geo.lat, longitude: b.geo.lon } }),
    ...(b.hours && { openingHoursSpecification: openingHoursSpec(b) }),
    ...(b.price_level && { priceRange: b.price_level }),
    ...(b.payment?.length && { paymentAccepted: b.payment.join(", ") }),
    ...(b.cuisine?.length && { servesCuisine: b.cuisine }),
    ...(b.founded_year && { foundingDate: String(b.founded_year) }),
    ...(b.languages?.length && { knowsLanguage: b.languages }),
    ...(b.booking_url && { potentialAction: { "@type": "ReserveAction", target: b.booking_url } }),
    ...(attrs.length && {
      amenityFeature: attrs.filter(([, v]) => typeof v === "string" && v !== "unknown").map(([k, v]) => ({
        "@type": "LocationFeatureSpecification", name: ATTR_LABELS[k], value: v === "yes" ? true : v === "no" ? false : String(v),
      })),
    }),
    dateModified: b.last_updated,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="small"><Link href="/directory">← Directory</Link> · <Link href={`/directory?cat=${row.category}`}>{cats[row.category]}</Link></p>

      {sp.saved === "live" && <p className="notice-ok">Saved. Your changes are live now, marked as from the verified owner.</p>}
      {sp.saved === "admin" && <p className="notice-ok">Saved. Your changes are live now, marked as from an admin.</p>}
      {sp.saved === "review" && <p className="notice-ok">Thanks! Your suggestion is waiting for an admin to review.</p>}
      {sp.claimed && <p className="notice-ok">Claim sent. An admin will verify it, usually by calling the number on the listing.</p>}
      {sp.flagged && <p className="notice-ok">Thanks for flagging that. An admin will check it.</p>}
      {sp.removal && <p className="notice-ok">Removal request sent to the town&apos;s admins.</p>}

      <div className="split">
        <article>
          <div style={{ display: "flex", gap: "1rem", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ width: 120 }}><Storefront id={row.id} name={b.name} category={row.category} state={st.state} decor={b.decor} /></div>
            <div style={{ flex: 1, minWidth: 220 }}>
              <h1>{b.name}</h1>
              <p className="muted">{b.subcategory || cats[row.category]} · {neighbourhoodName(t, row.neighbourhood)}{b.price_level ? ` · ${b.price_level}` : ""}</p>
              <span className={`pill pill--${st.state}`}>{st.label}</span>{" "}
              {row.claim_status === "verified" ? <span className="tag">✓ Owner-verified listing</span> : <span className="tag">Not yet claimed by its owner</span>}
            </div>
          </div>

          <p style={{ marginTop: "1rem", fontSize: "1.1rem" }}>{b.description} <Src b={b} f="description" /></p>

          <div className="contact-row" aria-label="Contact">
            {b.phone && <a className="btn" href={`/go/${id}/call`}>📞 Call {b.phone.replace("+1-", "")}</a>}
            {b.website && <a className="btn btn-ghost" href={`/go/${id}/website`} rel="noopener">Website ↗</a>}
            {b.booking_url && <a className="btn btn-ghost" href={`/go/${id}/booking`} rel="noopener">Book ↗</a>}
            {b.social?.facebook && <a className="btn btn-ghost btn-small" href={`/go/${id}/facebook`}>Facebook</a>}
            {b.social?.instagram && <a className="btn btn-ghost btn-small" href={`/go/${id}/instagram`}>Instagram</a>}
          </div>
          <p className="small muted">These go straight to {b.name}. We don&apos;t take bookings or messages for them.</p>

          {b.owner_content?.text && (
            <section style={{ margin: "1.5rem 0" }}>
              <h2>In their own words</h2>
              <blockquote className="owner-words">{b.owner_content.text}</blockquote>
              <p className="small muted">Written by the verified owner · edited {fmtDate(b.owner_content.edited)}</p>
            </section>
          )}

          {deals.length > 0 && (
            <section className="card" style={{ margin: "1rem 0" }}>
              <h2>Deals</h2>
              <ul>{deals.map((d: any, i: number) => <li key={i}>{d.text}{d.ends ? <span className="muted small"> · until {fmtDate(d.ends)}</span> : null}</li>)}</ul>
            </section>
          )}

          {updates.length > 0 && (
            <section style={{ margin: "1.5rem 0" }}>
              <h2>Latest from {b.name}</h2>
              {updates.map(({ data: u }: any) => (
                <div key={u.id} className="card" style={{ marginBottom: ".5rem" }}>
                  <span className="tag">{u.kind.replace(/_/g, " ")}</span> <span className="small muted">{fmtDate(u.created)}</span>
                  <p style={{ margin: ".3rem 0 0" }}>{u.text}</p>
                </div>
              ))}
            </section>
          )}

          {shoutouts.length > 0 && (
            <section style={{ margin: "1.5rem 0" }}>
              <h2>Neighbours say</h2>
              <p className="small muted">Shout-outs, not star ratings. Nobody here can leave a bad review to sink a small business.</p>
              {shoutouts.map((s: any, i: number) => (
                <blockquote key={i} className="card" style={{ margin: "0 0 .5rem" }}>
                  “{s.text}” <span className="small muted">— {s.display_name || "a neighbour"}, {fmtDate(s.created)}</span>
                </blockquote>
              ))}
            </section>
          )}

          {history(b)}

          <section style={{ margin: "1.5rem 0" }}>
            <h2>Share</h2>
            <ShareButtons url={url} title={`${b.name} in Fergie`} countUrl={`/share/${id}`} />
          </section>
        </article>

        <aside>
          <section className="card">
            <h2>Hours <Src b={b} f="hours" /></h2>
            {b.hours ? (
              <table className="hours"><tbody>
                {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => (
                  <tr key={d} className={d === todayKey ? "today" : ""}><td>{DAY_NAMES[d]}</td><td>{fmtIntervals(b.hours[d])}</td></tr>
                ))}
              </tbody></table>
            ) : <p>{b.hours_note || "Hours aren't listed. Call ahead."}</p>}
            {b.hours && b.hours_note && <p className="small">{b.hours_note}</p>}
            {b.seasonal && <p className="small">Seasonal: open {b.seasonal.open_from} to {b.seasonal.open_to}</p>}
            {upcomingEx.length > 0 && (
              <><h3 style={{ marginTop: ".8rem" }}>Special hours</h3>
                <ul className="small">{upcomingEx.map((e: any) => <li key={e.date}>{fmtDate(e.date)}: {e.closed ? "Closed" : fmtIntervals(e.hours)}{e.note ? ` (${e.note})` : ""}</li>)}</ul></>
            )}
          </section>

          <section className="card" style={{ marginTop: "1rem" }}>
            <h2>Details</h2>
            <dl className="facts">
              <dt>Address</dt><dd>{b.address.street}, {b.address.town} <Src b={b} f="address" /></dd>
              {b.phone && (<><dt>Phone</dt><dd>{b.phone} <Src b={b} f="phone" /></dd></>)}
              {b.payment?.length > 0 && (<><dt>Pays by</dt><dd>{b.payment.join(", ")}</dd></>)}
              {b.languages?.length > 1 && (<><dt>Languages</dt><dd>{b.languages.join(", ")}</dd></>)}
              {b.area_served && (<><dt>Serves</dt><dd>{Array.isArray(b.area_served) ? b.area_served.join(", ") : b.area_served}</dd></>)}
              {b.accepting_new_patients != null && (<><dt>New patients</dt><dd>{b.accepting_new_patients ? "Accepting" : "Not accepting"}</dd></>)}
              {b.founded_year && (<><dt>Since</dt><dd>{b.founded_year}</dd></>)}
              {people.length > 0 && (<><dt>People</dt><dd>{people.map((p: any) => `${p.display_name} (${p.role})`).join(", ")}</dd></>)}
            </dl>
            {attrs.length > 0 && (
              <>
                <h3 style={{ marginTop: ".8rem" }}>Getting in &amp; around <span className="src">{b.attributes.attributes_source || "unknown"} · {fmtDate(b.attributes.attributes_as_of)}</span></h3>
                <ul className="small">
                  {attrs.map(([k, v]) => <li key={k}>{ATTR_LABELS[k]}: <b>{Array.isArray(v) ? v.join(", ").replace(/_/g, " ") : String(v)}</b>{k === "wheelchair" && b.attributes.wheelchair_note ? ` — ${b.attributes.wheelchair_note}` : ""}</li>)}
                </ul>
              </>
            )}
            {b.data_note && <p className="small muted">{b.data_note}</p>}
            <p className="small muted">Last updated {fmtDate(b.last_updated)}</p>
          </section>

          <section className="card" style={{ marginTop: "1rem" }} id="flag">
            <h2>Is this right?</h2>
            {canEdit && <p><Link className="btn" href={`/b/${id}/edit`}>Edit this listing</Link></p>}
            {isOwner && <p><Link className="btn btn-ghost" href={`/b/${id}/poster`}>🖨 Print a window poster</Link></p>}
            {!isOwner && <p><Link className="small" href={`/b/${id}/poster`}>Printable window poster with QR code</Link></p>}
            {user ? (
              <>
                {!canEdit && <p><Link href={`/b/${id}/edit`}>Suggest a correction</Link> <span className="small muted">(an admin reviews it)</span></p>}
                <details>
                  <summary>Flag a mistake</summary>
                  <form action={flagMistake.bind(null, id)} className="form">
                    <label htmlFor="field">What&apos;s wrong?</label>
                    <select id="field" name="field" defaultValue="hours">
                      <option value="hours">Hours</option><option value="phone">Phone</option><option value="address">Address</option>
                      <option value="closed">It has closed</option><option value="other">Something else</option>
                    </select>
                    <label htmlFor="details">Tell us more</label>
                    <textarea id="details" name="details" required maxLength={800} />
                    <div className="row"><button className="btn btn-small">Send to an admin</button></div>
                  </form>
                </details>
                {row.claim_status !== "verified" && (
                  myClaim?.status === "pending" ? <p className="small">Your claim is waiting for an admin.</p> : (
                    <details>
                      <summary>Is this your business? Claim it, free</summary>
                      <form action={claimBusiness.bind(null, id)} className="form">
                        <label htmlFor="cd">How can an admin confirm it&apos;s yours?</label>
                        <textarea id="cd" name="details" placeholder="e.g. Call the shop number and ask for me" maxLength={600} />
                        <div className="row"><button className="btn btn-small">Send claim</button></div>
                      </form>
                    </details>
                  )
                )}
                {isOwner && (
                  <details>
                    <summary>Remove this listing</summary>
                    <form action={requestRemoval.bind(null, id)} className="form">
                      <textarea name="details" placeholder="Why should it come down? (e.g. we've closed)" maxLength={600} />
                      <div className="row"><button className="btn btn-small">Ask an admin to remove it</button></div>
                    </form>
                  </details>
                )}
              </>
            ) : (
              <p className="small"><Link href={`/login?next=/b/${id}`}>Sign in</Link> to flag a mistake or claim this business. Reading needs no account.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}

function history(b: any) {
  if (!b.history?.length) return null;
  return (
    <section style={{ margin: "1.5rem 0" }}>
      <h2>A bit of history</h2>
      <ul>{b.history.map((h: any, i: number) => <li key={i}><b>{h.year}</b> — {h.event}</li>)}</ul>
    </section>
  );
}
