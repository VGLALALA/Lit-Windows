// Contact links go straight to the business (Principle 2). We only add one to a daily count on the way.
import { NextResponse } from "next/server";
import { one } from "@/lib/db";
import { countBiz } from "@/lib/track";

export async function GET(req: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const b = await one(`select data from businesses where id = $1 and not hidden`, [id]);
  if (!b) return NextResponse.redirect(new URL("/directory", req.url));
  const d = b.data;
  const phone = d.phone ? d.phone.replace(/[^+\d]/g, "") : "";
  const raw =
    action === "call" && /\d/.test(phone) ? `tel:${phone}` :
    action === "website" && d.website ? d.website :
    action === "booking" && d.booking_url ? d.booking_url :
    action === "facebook" && d.social?.facebook ? d.social.facebook :
    action === "instagram" && d.social?.instagram ? d.social.instagram : null;
  const target = raw && (action === "call" ? raw.startsWith("tel:") : /^https?:\/\//.test(raw)) ? raw : null;
  if (!target) return NextResponse.redirect(new URL(`/b/${id}`, req.url));
  await countBiz(id, "contact_click", action);
  return new NextResponse(null, { status: 302, headers: { Location: target, "Referrer-Policy": "no-referrer" } });
}
