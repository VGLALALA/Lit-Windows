import Link from "next/link";
import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { siteUrl } from "@/lib/util";
import { fmtIntervals, DAY_NAMES } from "@/lib/hours";
import { PrintButton } from "@/components/ShareButtons";

export const metadata = { title: "Window poster" };

/** The Corkboard bounty: a printable shop-window poster. Its QR code carries ?src=qr so the owner can see how many people scanned. */
export default async function Poster({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await one(`select name, data from businesses where id = $1 and not hidden`, [id]);
  if (!row) notFound();
  const b = row.data;
  const url = `${await siteUrl()}/b/${id}?src=qr`;
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });

  return (
    <>
      <div className="no-print" style={{ display: "flex", gap: ".5rem", marginBottom: "1rem", alignItems: "center" }}>
        <Link href={`/b/${id}`}>← Back</Link><PrintButton label="🖨 Print poster" />
        <span className="muted small">Tape it in your window. Scans count toward your QR visits on your dashboard, as numbers only.</span>
      </div>
      <div className="printable poster">
        <p style={{ textAlign: "center", letterSpacing: ".2em", fontSize: ".8rem", margin: 0 }}>FIND US ON FERGIE&apos;S OWN TOWN PORTAL</p>
        <h1>{row.name}</h1>
        <p style={{ textAlign: "center", fontSize: "1.2rem" }}>{b.description}</p>
        <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
        <p style={{ textAlign: "center", fontWeight: 700 }}>Scan for today&apos;s hours, what&apos;s new, and how to reach us</p>
        {b.hours && (
          <table style={{ margin: "1rem auto", fontSize: "1rem" }}><tbody>
            {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => <tr key={d}><td style={{ paddingRight: "1.5rem" }}>{DAY_NAMES[d]}</td><td>{fmtIntervals(b.hours[d])}</td></tr>)}
          </tbody></table>
        )}
        <p style={{ textAlign: "center", fontSize: ".8rem", color: "#666" }}>{url.replace(/\?src=qr$/, "")}</p>
      </div>
    </>
  );
}
