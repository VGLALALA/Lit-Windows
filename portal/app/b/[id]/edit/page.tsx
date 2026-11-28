import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireUser, canEditDirectly, isVerifiedOwner } from "@/lib/auth";
import { DAY_NAMES } from "@/lib/hours";
import { saveBusiness } from "@/app/actions";
import { ActionForm, Submit } from "@/components/ActionForm";

export const metadata = { title: "Edit listing" };

const dayValue = (iv: string[][] | null | undefined) => (iv == null ? "" : iv.length ? iv.map(([a, b]) => `${a}-${b}`).join(", ") : "closed");

export default async function EditBusiness({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/b/${id}/edit`);
  const row = await one(`select name, data from businesses where id = $1 and not hidden`, [id]);
  if (!row) notFound();
  const b = row.data;
  const direct = await canEditDirectly(user, id);
  const owner = await isVerifiedOwner(user, id);

  return (
    <>
      <p className="small"><Link href={`/b/${id}`}>← {row.name}</Link></p>
      <h1>{direct ? "Edit" : "Suggest a correction to"} {row.name}</h1>
      <p className={direct ? "notice-ok" : "card"}>
        {owner ? "You're the verified owner, so your changes go live as soon as you save. Each one is stamped “verified owner” with today's date."
          : direct ? "You're an admin: changes go live and are stamped “admin”."
          : "You're not this business's verified owner, so your suggestion goes to an admin first. Nothing changes until they approve it."}
      </p>
      <ActionForm action={saveBusiness.bind(null, id)}>
        <label htmlFor="description">Short description</label>
        <textarea id="description" name="description" defaultValue={b.description || ""} maxLength={400} style={{ minHeight: "4rem" }} />
        {owner && (
          <>
            <label htmlFor="oc">In your own words (what you sell, what&apos;s fresh, what you&apos;re proud of)</label>
            <textarea id="oc" name="owner_content.text" defaultValue={b.owner_content?.text || ""} maxLength={1500} />
          </>
        )}
        <label htmlFor="phone">Phone</label>
        <input id="phone" name="phone" defaultValue={b.phone || ""} maxLength={40} />
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="url" defaultValue={b.website || ""} maxLength={200} />
        <label htmlFor="booking">Booking link</label>
        <input id="booking" name="booking_url" type="url" defaultValue={b.booking_url || ""} maxLength={200} />

        <fieldset className="card" style={{ marginTop: "1rem" }}>
          <legend><b>Hours</b></legend>
          <p className="small muted">Like <code>7:00-17:00</code>, or two shifts <code>11:00-14:00, 17:00-21:00</code>. Type <code>closed</code> for closed. Leave blank if unknown.</p>
          {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => (
            <div key={d} style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: ".5rem", alignItems: "center", marginBottom: ".3rem" }}>
              <label htmlFor={`h-${d}`} style={{ margin: 0 }}>{DAY_NAMES[d]}</label>
              <input id={`h-${d}`} name={`hours.${d}`} defaultValue={dayValue(b.hours?.[d])} maxLength={80} />
            </div>
          ))}
          <label htmlFor="hn">Hours note</label>
          <input id="hn" name="hours_note" defaultValue={b.hours_note || ""} placeholder="e.g. By appointment" maxLength={120} />
        </fieldset>

        {!direct && (
          <>
            <label htmlFor="reason">How do you know? (helps the admin)</label>
            <input id="reason" name="reason" placeholder="e.g. Sign on the door says closed Mondays now" maxLength={400} />
          </>
        )}
        <div className="row"><Submit>{direct ? "Save — goes live now" : "Send suggestion for review"}</Submit><Link className="btn btn-ghost" href={`/b/${id}`}>Cancel</Link></div>
      </ActionForm>
    </>
  );
}
