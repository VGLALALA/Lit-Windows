import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { q, one } from "./db";

export type User = {
  id: string; display_name: string; email: string | null; roles: string[]; is_demo: boolean; account_status: string;
};

const COOKIE = "fergie_session";

/** The signed-in user, or null. The session cookie is the only cookie the site sets. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return one<User>(
    `select u.id, u.display_name, u.email, u.roles, u.is_demo, u.account_status
       from sessions s join users u on u.id = s.user_id
      where s.token = $1 and u.account_status = 'active'`,
    [token]
  );
}

export async function startSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  await q(`insert into sessions (token, user_id) values ($1, $2)`, [token, userId]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q(`delete from sessions where token = $1`, [token]);
  jar.delete(COOKIE);
}

export const isAdmin = (u: User | null) => !!u?.roles?.includes("admin");

/** Server-side guards: every mutating action calls one of these. Hiding buttons is never the only check. */
export async function requireUser(next = "/"): Promise<User> {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await requireUser("/admin");
  if (!isAdmin(u)) throw new Error("Forbidden: admin only");
  return u;
}

/** A verified owner of this business (claim approved by an admin). */
export async function isVerifiedOwner(u: User | null, businessId: string) {
  if (!u) return false;
  const r = await one(`select 1 from businesses where id = $1 and claim_status = 'verified' and owner_user_id = $2`, [businessId, u.id]);
  return !!r;
}

export async function canEditDirectly(u: User | null, businessId: string) {
  return isAdmin(u) || (await isVerifiedOwner(u, businessId));
}

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string | null) {
  if (!stored?.startsWith("scrypt$")) return false;
  const parts = stored.split("$");
  if (parts.length !== 3) return false;
  const [, s, h] = parts;
  if (!s || !h) return false;
  const expected = Buffer.from(h, "hex");
  const salt = Buffer.from(s, "hex");
  if (!salt.length || expected.length !== 64) return false;
  const hash = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(hash, expected);
}
