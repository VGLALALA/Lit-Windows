// A share preview that looks like a note pinned to a corkboard.
import { ImageResponse } from "next/og";
import { one } from "@/lib/db";
import { POST_KINDS } from "@/lib/util";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A post on the Fergie community board";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await one(`select kind, title, body from board_posts where id = $1 and status = 'approved'`, [id]);
  const title = p?.title || "Fergie community board";
  const body = p ? (p.body.length > 160 ? p.body.slice(0, 158) + "…" : p.body) : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#c89a62", border: "24px solid #7a5432" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 900, padding: "56px 64px", background: "#fffdf3", transform: "rotate(-1.5deg)", boxShadow: "0 12px 30px rgba(0,0,0,.35)", position: "relative" }}>
          <div style={{ position: "absolute", top: -18, left: 430, width: 40, height: 40, borderRadius: 20, background: "#c0392b" }} />
          <div style={{ fontSize: 26, letterSpacing: 4, color: "#9b3b28", textTransform: "uppercase", fontWeight: 700 }}>{p ? POST_KINDS[p.kind] || p.kind : "Board"}</div>
          <div style={{ fontSize: 62, fontWeight: 700, color: "#241f1b", lineHeight: 1.1, marginTop: 12 }}>{title}</div>
          <div style={{ fontSize: 30, color: "#4a423b", marginTop: 20, lineHeight: 1.35 }}>{body}</div>
          <div style={{ fontSize: 24, color: "#7a6a4a", marginTop: 28 }}>Fergie community board</div>
        </div>
      </div>
    ),
    size
  );
}
