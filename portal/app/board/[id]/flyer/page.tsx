import Link from "next/link";
import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { POST_KINDS, siteUrl } from "@/lib/util";
import { PrintButton } from "@/components/ShareButtons";

export const metadata = { title: "Printable flyer" };

/** The Corkboard bounty: a board post as a real paper flyer with tear-off tabs. */
export default async function Flyer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await one(`select * from board_posts where id = $1 and status = 'approved'`, [id]);
  if (!p) notFound();
  const url = `${await siteUrl()}/board/${id}`;
  const qr = await QRCode.toString(url, { type: "svg", margin: 1 });
  const short = url.replace(/^https?:\/\//, "");
  return (
    <>
      <div className="no-print" style={{ display: "flex", gap: ".5rem", marginBottom: "1rem", alignItems: "center" }}>
        <Link href={`/board/${id}`}>← Back</Link><PrintButton label="🖨 Print flyer" />
      </div>
      <div className="printable flyer">
        <p style={{ letterSpacing: ".2em", fontSize: ".85rem", textTransform: "uppercase", margin: 0 }}>{POST_KINDS[p.kind] || p.kind}</p>
        <h1 style={{ fontSize: "2.6rem" }}>{p.title}</h1>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 200px", gap: "1.5rem", alignItems: "start" }}>
          <p style={{ fontSize: "1.3rem", whiteSpace: "pre-wrap" }}>{p.body}</p>
          <div>
            <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <p style={{ fontSize: ".8rem", textAlign: "center" }}>Scan to reply or see updates</p>
          </div>
        </div>
        <p style={{ fontSize: ".85rem", color: "#555" }}>From the Fergie community board · {short}</p>
        <div className="tabs" aria-label="Tear-off tabs">
          {Array.from({ length: 8 }).map((_, i) => <div key={i}><b>{p.title.slice(0, 28)}</b><br />{short}</div>)}
        </div>
      </div>
    </>
  );
}
