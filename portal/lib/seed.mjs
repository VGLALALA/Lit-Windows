// Schema + one-time import of the Fergie seed data (data/seed).
// Shared by the app (lazy, for the embedded PGlite database) and scripts/db-setup.mjs (for hosted Postgres).
//
// Privacy note: activity.csv is collapsed into group-level daily counts on import.
// visitor_id, session_id and user_id are never stored. See app/privacy.
import fs from "node:fs";
import path from "node:path";

export const SCHEMA = [
  `create table if not exists meta (key text primary key, value text)`,
  `create table if not exists users (
     id text primary key, display_name text not null, email text unique, roles text[] not null default '{}',
     is_demo boolean not null default false, account_status text not null default 'active',
     password_hash text, joined date, data jsonb not null default '{}')`,
  `create table if not exists sessions (token text primary key, user_id text not null, created timestamptz not null default now())`,
  `create table if not exists categories (id text primary key, name text not null)`,
  `create table if not exists businesses (
     id text primary key, name text not null, category text, neighbourhood text, status text,
     claim_status text not null default 'unclaimed', owner_user_id text, last_updated date,
     hidden boolean not null default false, data jsonb not null)`,
  `create table if not exists business_roles (user_id text, business_id text, role text, public boolean)`,
  `create table if not exists board_posts (
     id text primary key, author_user_id text, kind text, title text, body text, neighbourhood text,
     created timestamp, status text, hold_reason text, reviewed_by text, rejection_reason text, data jsonb not null default '{}')`,
  `create table if not exists replies (
     id text primary key, post_id text, parent_reply_id text, depth int, author_user_id text,
     created timestamp, text text, status text, removal_reason text)`,
  `create table if not exists review_queue (
     id text primary key, kind text, business_id text, post_id text, reply_id text, submitted_by text,
     submitted timestamp, status text, reviewed_by text, reviewed_at timestamp, details text,
     proposed jsonb, decision_note text, data jsonb not null default '{}')`,
  `create table if not exists events (id text primary key, starts timestamptz, moderation_status text, data jsonb not null)`,
  `create table if not exists notices (id text primary key, issued timestamp, expires timestamp, resolved timestamp, data jsonb not null)`,
  `create table if not exists shoutouts (id text primary key, business_id text, author_user_id text, status text, created timestamp, text text)`,
  `create table if not exists business_updates (id text primary key, business_id text, created timestamp, expires timestamp, data jsonb not null)`,
  // Group-level counters only. No visitor, session or user identifiers.
  `create table if not exists demand (query text, day date, region text, results int not null default 0, n int not null default 0,
     primary key (query, day, region))`,
  `create table if not exists biz_stats (business_id text, day date, event text, action text, referrer text, region text,
     n int not null default 0, primary key (business_id, day, event, action, referrer, region))`,
  `create table if not exists ledger (id serial primary key, business_id text, item text, amount_cents int,
     status text not null default 'owed', created timestamptz not null default now())`,
];

const COLUMNS = {
  users: ["id", "display_name", "email", "roles", "is_demo", "account_status", "password_hash", "joined", "data"],
  categories: ["id", "name"],
  businesses: ["id", "name", "category", "neighbourhood", "status", "claim_status", "owner_user_id", "last_updated", "hidden", "data"],
  business_roles: ["user_id", "business_id", "role", "public"],
  board_posts: ["id", "author_user_id", "kind", "title", "body", "neighbourhood", "created", "status", "hold_reason", "reviewed_by", "rejection_reason", "data"],
  replies: ["id", "post_id", "parent_reply_id", "depth", "author_user_id", "created", "text", "status", "removal_reason"],
  review_queue: ["id", "kind", "business_id", "post_id", "reply_id", "submitted_by", "submitted", "status", "reviewed_by", "reviewed_at", "details", "proposed", "decision_note", "data"],
  events: ["id", "starts", "moderation_status", "data"],
  notices: ["id", "issued", "expires", "resolved", "data"],
  shoutouts: ["id", "business_id", "author_user_id", "status", "created", "text"],
  business_updates: ["id", "business_id", "created", "expires", "data"],
  demand: ["query", "day", "region", "results", "n"],
  biz_stats: ["business_id", "day", "event", "action", "referrer", "region", "n"],
};

async function bulk(db, table, rows) {
  const cols = COLUMNS[table].join(", ");
  for (let i = 0; i < rows.length; i += 400) {
    const chunk = rows.slice(i, i + 400);
    await db.query(
      `insert into ${table} (${cols}) select ${cols} from jsonb_populate_recordset(null::${table}, $1::jsonb) on conflict do nothing`,
      [JSON.stringify(chunk)]
    );
  }
}

const readJson = (dir, name) => JSON.parse(fs.readFileSync(path.join(dir, name + ".json"), "utf8"));

// Minimal RFC-4180 CSV parser (handles quoted fields).
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.length > 1);
}

export function normaliseQuery(q) {
  return String(q || "").toLowerCase().replace(/[^a-z0-9&' -]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function findSeedDir() {
  const candidates = [
    process.env.SEED_DIR,
    path.join(process.cwd(), "..", "data", "seed"),
    path.join(process.cwd(), "data", "seed"),
  ].filter(Boolean);
  return candidates.find((d) => fs.existsSync(path.join(d, "businesses.json")));
}

async function importSeed(db, dir) {
  const users = readJson(dir, "users");
  await bulk(db, "users", users.map((u) => ({
    id: u.id, display_name: u.display_name, email: u.email, roles: u.roles, is_demo: !!u.is_demo,
    account_status: u.account_status || "active", password_hash: null, joined: u.joined,
    data: { bio: u.bio, profile: u.profile },
  })));

  await bulk(db, "categories", readJson(dir, "categories"));

  const businesses = readJson(dir, "businesses");
  await bulk(db, "businesses", businesses.map((b) => ({
    id: b.id, name: b.name, category: b.category, neighbourhood: b.address?.neighbourhood, status: b.status,
    claim_status: b.claim?.status || "unclaimed", owner_user_id: b.claim?.owner_user_id || null,
    last_updated: b.last_updated, hidden: false, data: b,
  })));

  await bulk(db, "business_roles", readJson(dir, "business_roles"));

  const posts = readJson(dir, "board_posts");
  await bulk(db, "board_posts", posts.map((p) => ({
    id: p.id, author_user_id: p.author_user_id, kind: p.kind, title: p.title, body: p.body,
    neighbourhood: p.neighbourhood, created: p.created, status: p.status, hold_reason: p.hold_reason,
    reviewed_by: p.reviewed_by, rejection_reason: p.rejection_reason,
    data: { posting_as: p.posting_as, links: p.links, reaction_counts: p.reaction_counts },
  })));

  await bulk(db, "replies", readJson(dir, "replies").map((r) => ({
    id: r.id, post_id: r.post_id, parent_reply_id: r.parent_reply_id, depth: r.depth,
    author_user_id: r.author_user_id, created: r.created, text: r.text, status: r.status, removal_reason: r.removal_reason,
  })));

  await bulk(db, "review_queue", readJson(dir, "review_queue").map((q) => {
    const { id, kind, business_id, post_id, reply_id, submitted_by, submitted, status, reviewed_by, details, proposed, ...rest } = q;
    return {
      id, kind, business_id: business_id || null, post_id: post_id || null, reply_id: reply_id || null,
      submitted_by, submitted, status, reviewed_by, reviewed_at: null, details, proposed: proposed || null,
      decision_note: null, data: rest,
    };
  }));

  await bulk(db, "events", readJson(dir, "events").map((e) => ({
    id: e.id, starts: e.starts, moderation_status: e.moderation_status, data: e,
  })));
  await bulk(db, "notices", readJson(dir, "notices").map((n) => ({
    id: n.id, issued: n.issued, expires: n.expires, resolved: n.resolved, data: n,
  })));
  await bulk(db, "shoutouts", readJson(dir, "shoutouts"));
  await bulk(db, "business_updates", readJson(dir, "business_updates").map((u) => ({
    id: u.id, business_id: u.business_id, created: u.created, expires: u.expires, data: u,
  })));

  // town.json and news.json are static reference data: stored whole in meta.
  await db.query(`insert into meta values ('town', $1) on conflict (key) do update set value = excluded.value`, [
    fs.readFileSync(path.join(dir, "town.json"), "utf8"),
  ]);
  await db.query(`insert into meta values ('news', $1) on conflict (key) do update set value = excluded.value`, [
    fs.readFileSync(path.join(dir, "news.json"), "utf8"),
  ]);
  await db.query(`insert into meta values ('groups', $1) on conflict (key) do update set value = excluded.value`, [
    fs.readFileSync(path.join(dir, "groups.json"), "utf8"),
  ]);

  // Collapse tracked activity into anonymous daily counts.
  const csv = parseCsv(fs.readFileSync(path.join(dir, "activity.csv"), "utf8"));
  const head = csv.shift();
  const col = Object.fromEntries(head.map((h, i) => [h, i]));
  const demand = new Map(), stats = new Map();
  for (const r of csv) {
    const day = r[col.timestamp].slice(0, 10);
    const region = r[col.visitor_region] || "unknown";
    const event = r[col.event];
    if (event === "search") {
      const query = normaliseQuery(r[col.query]);
      if (!query) continue;
      const k = `${query}|${day}|${region}`;
      const cur = demand.get(k) || { query, day, region, results: 0, n: 0 };
      cur.n++;
      cur.results = Math.max(cur.results, Number(r[col.results_count]) || 0);
      demand.set(k, cur);
    } else if (r[col.business_id]) {
      const action = r[col.action] || "";
      const referrer = r[col.referrer] || "";
      const k = [r[col.business_id], day, event, action, referrer, region].join("|");
      const cur = stats.get(k) || { business_id: r[col.business_id], day, event, action, referrer, region, n: 0 };
      cur.n++;
      stats.set(k, cur);
    }
  }
  await bulk(db, "demand", [...demand.values()]);
  await bulk(db, "biz_stats", [...stats.values()]);
}

export async function ensureSeeded(db, seedDir = findSeedDir()) {
  // Fast path for production cold starts: one query when already seeded.
  try {
    if ((await db.query(`select 1 from meta where key = 'seeded'`)).length) return false;
  } catch { /* tables don't exist yet */ }
  for (const s of SCHEMA) await db.query(s);
  const done = await db.query(`select value from meta where key = 'seeded'`);
  if (done.length) return false;
  if (!seedDir) throw new Error("Fergie seed data not found. Set SEED_DIR or run from the repo's portal/ folder.");
  await importSeed(db, seedDir);
  await db.query(`insert into meta values ('seeded', $1) on conflict (key) do nothing`, [new Date().toISOString()]);
  return true;
}
