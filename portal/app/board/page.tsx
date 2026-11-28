import Link from "next/link";
import { q } from "@/lib/db";
import { POST_KINDS, timeAgo, town, neighbourhoodName } from "@/lib/util";

export const metadata = { title: "Community board", description: "Lost & found, road closures, help offered and wanted: Fergie's community board." };

export default async function Board({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const params: unknown[] = [];
  let where = `p.status = 'approved'`;
  if (kind && POST_KINDS[kind]) { params.push(kind); where += ` and p.kind = $1`; }
  const [posts, t] = await Promise.all([
    q(`select p.id, p.kind, p.title, p.body, p.neighbourhood, p.created,
              (select count(*)::int from replies r where r.post_id = p.id and r.status = 'visible') replies
         from board_posts p where ${where} order by p.created desc limit 60`, params),
    town(),
  ]);
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: ".5rem" }}>
        <h1>Community board</h1>
        <Link className="btn" href="/board/new">+ Post to the board</Link>
      </div>
      <p className="muted">Every post is read by a person before it goes up. Each one has a link you can share, and a flyer you can print for a real corkboard.</p>
      <nav className="chips" aria-label="Post kinds">
        <Link className="chip" href="/board" aria-current={!kind}>Everything</Link>
        {Object.entries(POST_KINDS).map(([k, v]) => <Link key={k} className="chip" href={`/board?kind=${k}`} aria-current={kind === k}>{v}</Link>)}
      </nav>
      <div className="cork">
        {posts.map((p: any) => (
          <Link key={p.id} href={`/board/${p.id}`} className="note">
            <span className="kind">{POST_KINDS[p.kind] || p.kind}</span>
            <h3>{p.title}</h3>
            <p>{p.body.length > 120 ? p.body.slice(0, 118) + "…" : p.body}</p>
            <p className="small" style={{ marginTop: ".4rem", color: "#7a6a4a" }}>
              {timeAgo(p.created)}{p.neighbourhood ? ` · ${neighbourhoodName(t, p.neighbourhood)}` : ""} · {p.replies} {p.replies === 1 ? "reply" : "replies"}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
