"use server";
// Every mutation in the portal lives here, and every one checks permissions on the server.
import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, one } from "@/lib/db";
import {
  currentUser, requireUser, requireAdmin, startSession, endSession, hashPassword, verifyPassword,
  canEditDirectly, isVerifiedOwner,
} from "@/lib/auth";
import { nowLocal, today, setPath, POST_KINDS } from "@/lib/util";

const id = (prefix: string) => `${prefix}_${crypto.randomBytes(5).toString("hex")}`;
const str = (f: FormData, k: string, max = 2000) => String(f.get(k) ?? "").trim().slice(0, max);
const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/");

/* ---------- Sign-in ---------- */

const DEMO: Record<string, string> = { admin: "u_demo_admin", resident: "u_demo_resident", owner: "u_demo_owner" };

export async function demoLogin(role: string, next: string) {
  const userId = DEMO[role];
  if (!userId) throw new Error("Unknown demo role");
  await startSession(userId);
  redirect(safeNext(next || (role === "admin" ? "/admin" : "/me")));
}

export async function signIn(_: unknown, f: FormData) {
  const email = str(f, "email", 200).toLowerCase();
  const user = await one(`select id, password_hash from users where lower(email) = $1 and account_status = 'active'`, [email]);
  if (!user || !verifyPassword(str(f, "password", 200), user.password_hash)) return { error: "That email and password don't match." };
  await startSession(user.id);
  redirect(safeNext(str(f, "next") || "/me"));
}

export async function signUp(_: unknown, f: FormData) {
  const name = str(f, "name", 60), email = str(f, "email", 200).toLowerCase(), pw = str(f, "password", 200);
  const neighbourhood = str(f, "neighbourhood", 40) || null;
  if (name.length < 2) return { error: "Tell us what to call you." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "That email doesn't look right." };
  if (pw.length < 8) return { error: "Use at least 8 characters for your password." };
  if (await one(`select 1 from users where lower(email) = $1`, [email])) return { error: "There's already an account with that email." };
  const uid = id("u");
  await q(
    `insert into users (id, display_name, email, roles, password_hash, joined, data) values ($1, $2, $3, '{resident}', $4, $5, $6)`,
    [uid, name, email, hashPassword(pw), today(), JSON.stringify({ profile: { neighbourhood } })]
  );
  await startSession(uid);
  redirect(safeNext(str(f, "next") || "/me"));
}

export async function signOut() {
  await endSession();
  redirect("/");
}

/** Principle 3: anything about you is removable. Erases the account and anonymises what you wrote. */
export async function eraseAccount() {
  const u = await requireUser("/me");
  if (u.is_demo) throw new Error("Demo accounts can't be erased; they're shared for judging.");
  await q(`update users set display_name = 'Former resident', email = null, password_hash = null, account_status = 'erased', data = '{}' where id = $1`, [u.id]);
  await q(`delete from sessions where user_id = $1`, [u.id]);
  await endSession();
  redirect("/?erased=1");
}

/* ---------- Businesses ---------- */

export async function claimBusiness(businessId: string, f: FormData) {
  const u = await requireUser(`/b/${businessId}`);
  const b = await one(`select claim_status from businesses where id = $1`, [businessId]);
  if (!b) throw new Error("No such business");
  if (b.claim_status === "verified") throw new Error("This business already has a verified owner.");
  const dup = await one(`select 1 from review_queue where kind = 'claim' and business_id = $1 and submitted_by = $2 and status = 'pending'`, [businessId, u.id]);
  if (!dup) {
    await q(
      `insert into review_queue (id, kind, business_id, submitted_by, submitted, status, details) values ($1, 'claim', $2, $3, $4, 'pending', $5)`,
      [id("rq"), businessId, u.id, nowLocal(), str(f, "details", 600) || "I own or run this business."]
    );
    await q(`update businesses set claim_status = 'pending' where id = $1 and claim_status = 'unclaimed'`, [businessId]);
  }
  revalidatePath(`/b/${businessId}`);
  redirect(`/b/${businessId}?claimed=1`);
}

export async function flagMistake(businessId: string, f: FormData) {
  const u = await requireUser(`/b/${businessId}`);
  const field = str(f, "field", 40), details = str(f, "details", 800);
  if (!details) redirect(`/b/${businessId}?flag=empty#flag`);
  await q(
    `insert into review_queue (id, kind, business_id, submitted_by, submitted, status, details, data) values ($1, 'correction_flag', $2, $3, $4, 'pending', $5, $6)`,
    [id("rq"), businessId, u.id, nowLocal(), details, JSON.stringify({ field })]
  );
  redirect(`/b/${businessId}?flagged=1#flag`);
}

const EDITABLE = ["description", "phone", "website", "booking_url", "hours_note", "owner_content.text", "deal"] as const;
const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** Parse "7:00-17:00, 19:00-22:00" / "closed" / "" (unknown) into the seed's hours format. */
function isValidClock(h: number, m: number) {
  return m >= 0 && m <= 59 && ((h >= 0 && h <= 23) || (h === 24 && m === 0));
}

function parseDay(s: string): string[][] | null | "invalid" {
  const t = s.trim().toLowerCase();
  if (!t) return null;
  if (t === "closed") return [];
  const out: string[][] = [];
  for (const part of t.split(",")) {
    const m = part.trim().match(/^(\d{1,2}):?(\d{2})?\s*[-–]\s*(\d{1,2}):?(\d{2})?$/);
    if (!m) return "invalid";
    const h1 = Number(m[1]), m1 = Number(m[2] || "0");
    const h2 = Number(m[3]), m2 = Number(m[4] || "0");
    if (!isValidClock(h1, m1) || !isValidClock(h2, m2)) return "invalid";
    const a = `${m[1].padStart(2, "0")}:${m[2] || "00"}`, b = `${m[3].padStart(2, "0")}:${m[4] || "00"}`;
    out.push([a, b]);
  }
  return out;
}

export async function saveBusiness(businessId: string, _: unknown, f: FormData) {
  const u = await requireUser(`/b/${businessId}/edit`);
  const row = await one(`select data from businesses where id = $1 and not hidden`, [businessId]);
  if (!row) throw new Error("No such business");
  const b = row.data;
  const owner = await isVerifiedOwner(u, businessId);

  const proposed: Record<string, unknown> = {};
  for (const k of EDITABLE) {
    if (k === "deal") continue;
    if (k === "owner_content.text" && !owner) continue;
    if (!f.has(k)) continue;
    const v = str(f, k, k === "owner_content.text" ? 1500 : 400) || null;
    const cur = k === "owner_content.text" ? b.owner_content?.text ?? null : b[k] ?? null;
    if (v !== cur) proposed[k] = v;
  }
  for (const d of DAY_KEYS) {
    if (!f.has(`hours.${d}`)) continue;
    const parsed = parseDay(str(f, `hours.${d}`, 80));
    if (parsed === "invalid") return { error: `Couldn't read the hours for ${d}. Use e.g. 7:00-17:00, or "closed".` };
    if (JSON.stringify(parsed) !== JSON.stringify(b.hours?.[d] ?? null)) proposed[`hours.${d}`] = parsed;
  }
  for (const k of ["website", "booking_url"]) {
    const v = proposed[k] as string | null | undefined;
    if (v && !/^https?:\/\//.test(v)) return { error: "Links must start with http:// or https://" };
  }
  if (!Object.keys(proposed).length) return { error: "Nothing changed." };

  if (await canEditDirectly(u, businessId)) {
    const source = owner ? "verified owner" : "admin";
    await applyEdit(businessId, proposed, source, u.id);
    revalidatePath(`/b/${businessId}`);
    redirect(`/b/${businessId}?saved=${owner ? "live" : "admin"}`);
  }
  // Everyone else: suggestion goes to the review queue.
  await q(
    `insert into review_queue (id, kind, business_id, submitted_by, submitted, status, details, proposed) values ($1, 'edit', $2, $3, $4, 'pending', $5, $6)`,
    [id("rq"), businessId, u.id, nowLocal(), str(f, "reason", 400) || "Suggested correction", JSON.stringify(proposed)]
  );
  redirect(`/b/${businessId}?saved=review`);
}

async function applyEdit(businessId: string, proposed: Record<string, unknown>, source: string, editorId: string) {
  const row = await one(`select data from businesses where id = $1`, [businessId]);
  if (!row) return;
  const b = row.data;
  const fields = new Set<string>();
  for (const [k, v] of Object.entries(proposed)) {
    if (k.startsWith("owner_content")) {
      b.owner_content = { ...(b.owner_content || {}), text: v, edited: today(), edited_by: editorId };
      fields.add("owner_content");
    } else {
      setPath(b, k, v);
      fields.add(k.split(".")[0]);
    }
  }
  // Freshness: every fact keeps a source and an as-of date (Principle 3).
  b.sources = [...(b.sources || []), { fields: [...fields], source, as_of: today() }];
  b.last_updated = today();
  await q(`update businesses set data = $2, last_updated = $3 where id = $1`, [businessId, JSON.stringify(b), today()]);
}

export async function requestRemoval(businessId: string, f: FormData) {
  const u = await requireUser(`/b/${businessId}`);
  const b = await one(`select 1 from businesses where id = $1 and not hidden`, [businessId]);
  if (!b) throw new Error("No such business");
  if (!(await canEditDirectly(u, businessId))) throw new Error("Only the verified owner or an admin can request removal.");
  await q(
    `insert into review_queue (id, kind, business_id, submitted_by, submitted, status, details) values ($1, 'removal_request', $2, $3, $4, 'pending', $5)`,
    [id("rq"), businessId, u.id, nowLocal(), str(f, "details", 600) || "Please remove this listing."]
  );
  redirect(`/b/${businessId}?removal=1`);
}

/** Paid extras never change order or placement: only decoration on the owner's own storefront. */
const DECOR: Record<string, { label: string; cents: number }> = {
  none: { label: "Plain", cents: 0 }, flowers: { label: "Window boxes", cents: 500 }, lights: { label: "String lights", cents: 500 },
};
export async function setDecor(businessId: string, f: FormData) {
  const u = await requireUser("/me");
  if (!(await isVerifiedOwner(u, businessId))) throw new Error("Only the verified owner can decorate this storefront.");
  const choice = str(f, "decor", 20);
  if (!DECOR[choice]) throw new Error("Unknown decoration");
  const row = await one(`select data from businesses where id = $1`, [businessId]);
  if (!row) throw new Error("No such business");
  if ((row.data.decor || "none") === choice) redirect("/me");
  row.data.decor = choice;
  await q(`update businesses set data = $2 where id = $1`, [businessId, JSON.stringify(row.data)]);
  if (DECOR[choice].cents) {
    await q(`insert into ledger (business_id, item, amount_cents) values ($1, $2, $3)`, [businessId, `Storefront decoration: ${DECOR[choice].label} (1 month)`, DECOR[choice].cents]);
  }
  revalidatePath("/");
  redirect("/me?decor=1");
}

/* ---------- Community board ---------- */

export async function createPost(_: unknown, f: FormData) {
  const u = await requireUser("/board/new");
  const kind = str(f, "kind", 20), title = str(f, "title", 120), body = str(f, "body", 1500);
  if (!POST_KINDS[kind]) return { error: "Pick what kind of post this is." };
  if (title.length < 4) return { error: "Give your post a short title." };
  if (body.length < 10) return { error: "Add a few more words so neighbours know what's going on." };
  // Principle 4: no phone numbers or emails in public posts. Contact happens through replies.
  const combined = `${title}\n${body}`;
  if (/\b\d{3}[-.\s]?\d{4}\b/.test(combined) || /@\w+\./.test(combined)) {
    return { error: "Please leave out phone numbers and emails. Neighbours can reply to your post instead." };
  }
  const pid = id("post");
  await q(
    `insert into board_posts (id, author_user_id, kind, title, body, neighbourhood, created, status, hold_reason, data)
     values ($1, $2, $3, $4, $5, $6, $7, 'pending', 'New post: waiting for an admin', '{}')`,
    [pid, u.id, kind, title, body, str(f, "neighbourhood", 40) || null, nowLocal()]
  );
  redirect(`/board/${pid}?new=1`);
}

export async function createReply(postId: string, f: FormData) {
  const u = await requireUser(`/board/${postId}`);
  const text = str(f, "text", 800);
  const parent = str(f, "parent", 40) || null;
  const post = await one(`select status from board_posts where id = $1`, [postId]);
  if (!post || post.status !== "approved") throw new Error("You can only reply to a public post.");
  if (text.length < 2) redirect(`/board/${postId}#reply`);
  let depth = 1;
  if (parent) {
    const p = await one(`select depth from replies where id = $1 and post_id = $2`, [parent, postId]);
    if (!p) throw new Error("No such reply");
    if (p.depth >= 2) throw new Error("Replies can only be nested two levels deep.");
    depth = p.depth + 1;
  }
  await q(
    `insert into replies (id, post_id, parent_reply_id, depth, author_user_id, created, text, status) values ($1, $2, $3, $4, $5, $6, $7, 'visible')`,
    [id("rep"), postId, parent, depth, u.id, nowLocal(), text]
  );
  revalidatePath(`/board/${postId}`);
  redirect(`/board/${postId}#replies`);
}

export async function reportReply(postId: string, replyId: string, f: FormData) {
  const u = await requireUser(`/board/${postId}`);
  const reason = str(f, "reason", 20) || "unkind";
  const r = await one(`select text from replies where id = $1 and post_id = $2`, [replyId, postId]);
  if (!r) throw new Error("No such reply");
  const existing = await one(`select id, data from review_queue where kind = 'reported_reply' and reply_id = $1 and status = 'pending'`, [replyId]);
  let reportCount = 1;
  if (existing) {
    const d = existing.data || {};
    reportCount = (d.report_count || 1) + 1;
    d.report_count = reportCount;
    d.reasons = { ...(d.reasons || {}), [reason]: ((d.reasons || {})[reason] || 0) + 1 };
    await q(`update review_queue set data = $2 where id = $1`, [existing.id, JSON.stringify(d)]);
  } else {
    await q(
      `insert into review_queue (id, kind, post_id, reply_id, submitted_by, submitted, status, details, data) values ($1, 'reported_reply', $2, $3, $4, $5, 'pending', 'Reported by a resident', $6)`,
      [id("rq"), postId, replyId, u.id, nowLocal(), JSON.stringify({ report_count: 1, reasons: { [reason]: 1 }, snapshot: r.text })]
    );
  }
  // Personal info is hidden right away, as are replies with 3+ reports while they wait for review.
  if (reason === "personal_info" || reportCount >= 3) {
    await q(`update replies set status = 'hidden_pending_review' where id = $1`, [replyId]);
  }
  redirect(`/board/${postId}?reported=1#replies`);
}

/* ---------- Admin review ---------- */

export async function decidePost(postId: string, decision: "approve" | "reject", f: FormData) {
  const admin = await requireAdmin();
  const reason = str(f, "reason", 300) || null;
  await q(
    `update board_posts set status = $2, reviewed_by = $3, rejection_reason = $4, hold_reason = null where id = $1`,
    [postId, decision === "approve" ? "approved" : "rejected", admin.id, decision === "reject" ? reason || "Doesn't fit the board" : null]
  );
  revalidatePath("/admin"); revalidatePath("/board"); revalidatePath("/");
  redirect("/admin#posts");
}

export async function decideQueue(queueId: string, decision: "approve" | "reject", f: FormData) {
  const admin = await requireAdmin();
  const item = await one(`select * from review_queue where id = $1`, [queueId]);
  if (!item || item.status !== "pending") redirect("/admin");
  const note = str(f, "reason", 300) || null;
  let status = decision === "approve" ? "approved" : "rejected";

  if (item.kind === "claim") {
    if (decision === "approve") {
      await q(`update businesses set claim_status = 'verified', owner_user_id = $2 where id = $1`, [item.business_id, item.submitted_by]);
      const row = await one(`select data from businesses where id = $1`, [item.business_id]);
      if (row) {
        row.data.claim = { status: "verified", owner_user_id: item.submitted_by };
        await q(`update businesses set data = $2 where id = $1`, [item.business_id, JSON.stringify(row.data)]);
      }
      await q(`update users set roles = array_append(roles, 'business_owner') where id = $1 and not ('business_owner' = any(roles))`, [item.submitted_by]);
      // Other pending claims on the same business can't also win.
      await q(`update review_queue set status = 'rejected', reviewed_by = $2, reviewed_at = $3, decision_note = 'Another claim was verified' where kind = 'claim' and business_id = $1 and status = 'pending' and id <> $4`,
        [item.business_id, admin.id, nowLocal(), queueId]);
    } else {
      const others = await one(`select 1 from review_queue where kind = 'claim' and business_id = $1 and status = 'pending' and id <> $2`, [item.business_id, queueId]);
      if (!others) await q(`update businesses set claim_status = 'unclaimed' where id = $1 and claim_status = 'pending'`, [item.business_id]);
    }
  } else if (item.kind === "edit" && decision === "approve") {
    await applyEdit(item.business_id, item.proposed || {}, "resident correction, admin-approved", admin.id);
  } else if (item.kind === "correction_flag" && decision === "approve") {
    status = "resolved";
  } else if (item.kind === "removal_request" && decision === "approve") {
    await q(`update businesses set hidden = true where id = $1`, [item.business_id]);
  } else if (item.kind === "reported_reply") {
    status = decision === "approve" ? "removed" : "kept";
    await q(`update replies set status = $2, removal_reason = $3 where id = $1`,
      [item.reply_id, decision === "approve" ? "removed" : "visible", decision === "approve" ? note || "Removed by a moderator" : null]);
  } else if (item.kind === "event" && decision === "approve") {
    status = "approved";
  }
  await q(`update review_queue set status = $2, reviewed_by = $3, reviewed_at = $4, decision_note = $5 where id = $1`,
    [queueId, status, admin.id, nowLocal(), note]);
  revalidatePath("/admin");
  if (item.business_id) revalidatePath(`/b/${item.business_id}`);
  redirect("/admin#queue");
}
