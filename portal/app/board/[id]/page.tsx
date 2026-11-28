import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { q, one } from "@/lib/db";
import { currentUser, isAdmin } from "@/lib/auth";
import { POST_KINDS, timeAgo, town, neighbourhoodName, siteUrl, fmtDate } from "@/lib/util";
import { ShareButtons } from "@/components/ShareButtons";
import { createReply, reportReply } from "@/app/actions";

type P = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

async function load(id: string) {
  return one(`select p.*, u.display_name author from board_posts p left join users u on u.id = p.author_user_id where p.id = $1`, [id]);
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await load((await params).id);
  if (!p || p.status !== "approved") return { title: "Board post", robots: { index: false } };
  const description = p.body.slice(0, 180);
  return {
    title: p.title, description,
    openGraph: { title: p.title, description, type: "article", siteName: "Fergie community board" },
    twitter: { card: "summary_large_image", title: p.title, description },
  };
}

export default async function PostPage({ params, searchParams }: P) {
  const { id } = await params;
  const sp = await searchParams;
  const [p, user, t, base] = await Promise.all([load(id), currentUser(), town(), siteUrl()]);
  if (!p) notFound();
  const mine = user && user.id === p.author_user_id;
  // Pending/rejected posts are visible only to their author and admins. Checked here, on the server.
  if (p.status !== "approved" && !mine && !isAdmin(user)) notFound();

  const replies = p.status === "approved" ? await q(
    `select r.*, u.display_name from replies r left join users u on u.id = r.author_user_id where r.post_id = $1 and r.status <> 'deleted' order by r.created`, [id]) : [];
  const top = replies.filter((r: any) => !r.parent_reply_id);
  const children = (rid: string) => replies.filter((r: any) => r.parent_reply_id === rid);
  const url = `${base}/board/${id}`;

  const Reply = ({ r }: { r: any }) => (
    <li className={`depth-${r.depth}`}>
      {r.status === "visible" ? (
        <>
          <p style={{ margin: 0 }}>{r.text}</p>
          <span className="small muted">{r.display_name || "A neighbour"} · {timeAgo(r.created)}</span>
          {user && user.id !== r.author_user_id && (
            <details style={{ display: "inline-block", marginLeft: ".6rem" }}>
              <summary className="small">Report</summary>
              <form action={reportReply.bind(null, id, r.id)} style={{ display: "flex", gap: ".3rem", marginTop: ".3rem" }}>
                <select name="reason" defaultValue="unkind" style={{ width: "auto" }}>
                  <option value="unkind">Unkind</option><option value="personal_info">Shares personal info</option>
                  <option value="spam">Spam</option><option value="off_topic">Off topic</option><option value="wrong_info">Wrong info</option>
                </select>
                <button className="btn btn-small btn-ghost">Send</button>
              </form>
            </details>
          )}
          {user && r.depth < 2 && (
            <details style={{ display: "inline-block", marginLeft: ".6rem" }}>
              <summary className="small">Reply</summary>
              <form action={createReply.bind(null, id)} className="form" style={{ marginTop: ".3rem" }}>
                <input type="hidden" name="parent" value={r.id} />
                <textarea name="text" required maxLength={800} style={{ minHeight: "3.5rem" }} />
                <div className="row"><button className="btn btn-small">Reply</button></div>
              </form>
            </details>
          )}
        </>
      ) : (
        <p className="muted small" style={{ margin: 0 }}>
          {r.status === "hidden_pending_review" ? "[Hidden while a moderator checks a report]" : r.text?.startsWith("[") ? r.text : `[Removed by a moderator${r.removal_reason ? `: ${r.removal_reason.replace(/_/g, " ")}` : ""}]`}
        </p>
      )}
      {children(r.id).length > 0 && <ul className="replies">{children(r.id).map((c: any) => <Reply key={c.id} r={c} />)}</ul>}
    </li>
  );

  return (
    <>
      <p className="small"><Link href="/board">← Board</Link></p>
      {sp.new && <p className="notice-ok">Thanks! Your post is waiting for an admin. Only you can see it until then.</p>}
      {sp.reported && <p className="notice-ok">Thanks. A moderator will take a look.</p>}
      {p.status !== "approved" && (
        <p className="card"><b>Status: {p.status}</b>{p.hold_reason ? ` — ${p.hold_reason}` : ""}{p.rejection_reason ? ` — ${p.rejection_reason}` : ""}</p>
      )}
      <div className="split">
        <article>
          <span className="tag">{POST_KINDS[p.kind] || p.kind}</span>
          <h1>{p.title}</h1>
          <p className="muted small">{p.author || "A neighbour"} · {fmtDate(p.created)}{p.neighbourhood ? ` · ${neighbourhoodName(t, p.neighbourhood)}` : ""}</p>
          <p style={{ fontSize: "1.1rem", whiteSpace: "pre-wrap" }}>{p.body}</p>

          {p.status === "approved" && (
            <section id="replies" style={{ marginTop: "2rem" }}>
              <h2>{replies.length} {replies.length === 1 ? "reply" : "replies"}</h2>
              <ul className="replies">{top.map((r: any) => <Reply key={r.id} r={r} />)}</ul>
              <div id="reply" style={{ marginTop: "1rem" }}>
                {user ? (
                  <form action={createReply.bind(null, id)} className="form">
                    <label htmlFor="text">Add a reply</label>
                    <textarea id="text" name="text" required maxLength={800} />
                    <div className="row"><button className="btn">Reply</button></div>
                  </form>
                ) : <p><Link href={`/login?next=/board/${id}`}>Sign in to reply</Link>.</p>}
              </div>
            </section>
          )}
        </article>
        {p.status === "approved" && (
          <aside>
            <section className="card">
              <h2>Spread the word</h2>
              <ShareButtons url={url} title={p.title} />
              <p style={{ marginTop: ".8rem" }}><Link className="btn btn-ghost" href={`/board/${id}/flyer`}>🖨 Print a tear-off flyer</Link></p>
              <p className="small muted">For the corkboard at the general store, the library or the post office. Not everyone in Fergie is online.</p>
            </section>
          </aside>
        )}
      </div>
    </>
  );
}
