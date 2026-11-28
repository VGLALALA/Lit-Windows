import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser, isAdmin } from "@/lib/auth";
import { decidePost, decideQueue } from "@/app/actions";
import { POST_KINDS, timeAgo } from "@/lib/util";

export const metadata = { title: "Review queue", robots: { index: false } };

const KIND_LABEL: Record<string, string> = {
  claim: "Business claim", edit: "Suggested edit", correction_flag: "Flagged mistake", removal_request: "Removal request",
  event: "Event submission", creator_work: "Creator's work", reported_reply: "Reported reply",
};
const APPROVE_LABEL: Record<string, string> = {
  claim: "Verify owner", edit: "Apply edit", correction_flag: "Mark resolved", removal_request: "Remove listing",
  event: "Approve", creator_work: "Approve", reported_reply: "Remove reply",
};
const REJECT_LABEL: Record<string, string> = { reported_reply: "Keep reply", correction_flag: "Dismiss" };

export default async function Admin() {
  const user = await requireUser("/admin");
  if (!isAdmin(user)) {
    return (<><h1>Admins only</h1><p>This page is for the town&apos;s admins. Your account doesn&apos;t have that role, and the server refuses these actions for you, too.</p></>);
  }
  const [posts, items, recent] = await Promise.all([
    q(`select p.*, u.display_name author from board_posts p left join users u on u.id = p.author_user_id where p.status = 'pending' order by p.created`),
    q(`select r.*, u.display_name submitter, b.name business_name, b.data biz,
              (select text from replies where id = r.reply_id) reply_text
         from review_queue r left join users u on u.id = r.submitted_by left join businesses b on b.id = r.business_id
        where r.status = 'pending' order by r.submitted`),
    q(`select r.id, r.kind, r.status, r.reviewed_at, r.decision_note, b.name business_name from review_queue r left join businesses b on b.id = r.business_id
        where r.status <> 'pending' and r.reviewed_at is not null order by r.reviewed_at desc limit 10`),
  ]);

  return (
    <>
      <h1>Review queue</h1>
      <p className="muted">{posts.length} board posts and {items.length} other items are waiting. Only edits a verified owner makes to their own business skip this queue.</p>

      <section id="posts" style={{ margin: "1.5rem 0" }}>
        <h2>Board posts waiting ({posts.length})</h2>
        <div style={{ display: "grid", gap: ".75rem" }}>
          {posts.map((p: any) => (
            <div key={p.id} className="card queue-item">
              <div><span className="tag">{POST_KINDS[p.kind]}</span> <b>{p.title}</b> <span className="small muted">by {p.author} · {timeAgo(p.created)}</span></div>
              <p style={{ margin: 0 }}>{p.body}</p>
              {p.hold_reason && <p className="small muted" style={{ margin: 0 }}>Held because: {p.hold_reason}</p>}
              <div className="actions">
                <form action={decidePost.bind(null, p.id, "approve")}><button className="btn btn-small btn-green">Approve &amp; publish</button></form>
                <form action={decidePost.bind(null, p.id, "reject")} style={{ display: "flex", gap: ".4rem", flex: 1 }}>
                  <input name="reason" placeholder="Reason (shown to the author)" maxLength={300} />
                  <button className="btn btn-small btn-ghost">Reject</button>
                </form>
              </div>
            </div>
          ))}
          {!posts.length && <p className="muted">Nothing waiting. 🎉</p>}
        </div>
      </section>

      <section id="queue" style={{ margin: "1.5rem 0" }}>
        <h2>Claims, edits &amp; reports ({items.length})</h2>
        <div style={{ display: "grid", gap: ".75rem" }}>
          {items.map((it: any) => (
            <div key={it.id} className="card queue-item">
              <div>
                <span className="tag">{KIND_LABEL[it.kind] || it.kind}</span>{" "}
                {it.business_id && <Link href={`/b/${it.business_id}`}><b>{it.business_name}</b></Link>}
                {it.post_id && <Link href={`/board/${it.post_id}`}><b>Board post</b></Link>}
                <span className="small muted"> · from {it.submitter || "unknown"} · {timeAgo(it.submitted)}</span>
              </div>
              <p style={{ margin: 0 }}>{it.details}</p>
              {it.kind === "claim" && it.biz && (
                <p className="small" style={{ margin: 0 }}>Verify by calling the listed number: <b>{it.biz.phone || "no phone listed"}</b>. Never a number from the claim itself.</p>
              )}
              {it.proposed && (
                <div className="diff">
                  {Object.entries(it.proposed).map(([k, v]) => {
                    const cur = k.split(".").reduce((o: any, key) => o?.[key], it.biz);
                    return <div key={k}><b>{k}</b>: {JSON.stringify(cur ?? null)} → {JSON.stringify(v)}</div>;
                  })}
                </div>
              )}
              {it.kind === "reported_reply" && (
                <div className="diff">
                  “{it.data?.snapshot || it.reply_text}”{"\n"}Reports: {it.data?.report_count ?? 1} · {Object.entries(it.data?.reasons || {}).map(([r, n]) => `${r.replace(/_/g, " ")} ×${n}`).join(", ")}
                </div>
              )}
              <div className="actions">
                <form action={decideQueue.bind(null, it.id, "approve")} style={{ display: "flex", gap: ".4rem", flex: 1 }}>
                  <input name="reason" placeholder="Note (optional)" maxLength={300} />
                  <button className="btn btn-small btn-green">{APPROVE_LABEL[it.kind] || "Approve"}</button>
                </form>
                <form action={decideQueue.bind(null, it.id, "reject")}><button className="btn btn-small btn-ghost">{REJECT_LABEL[it.kind] || "Reject"}</button></form>
              </div>
            </div>
          ))}
        </div>
      </section>

      {recent.length > 0 && (
        <section>
          <h2>Recent decisions</h2>
          <ul className="small">
            {recent.map((r: any) => <li key={r.id}>{KIND_LABEL[r.kind]}{r.business_name ? ` · ${r.business_name}` : ""}: <b>{r.status}</b> {timeAgo(r.reviewed_at)}{r.decision_note ? ` — ${r.decision_note}` : ""}</li>)}
          </ul>
        </section>
      )}
    </>
  );
}
