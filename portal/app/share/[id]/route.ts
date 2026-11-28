// Counts a business-page share (group-level, no identifiers). Called by navigator.sendBeacon.
import { one } from "@/lib/db";
import { countBiz } from "@/lib/track";

const HOW = new Set(["copy_link", "facebook", "text_message", "email"]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const how = new URL(req.url).searchParams.get("how") || "";
  if (HOW.has(how) && (await one(`select 1 from businesses where id = $1`, [id]))) await countBiz(id, "share", how);
  return new Response(null, { status: 204 });
}
