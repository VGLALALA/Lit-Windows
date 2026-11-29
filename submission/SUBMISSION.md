# Submission

Judging starts here.
Fill in every section before the deadline.

You can link to code and files anywhere in the repo.
If judges can't reach it from this file, they can't judge it.

---

## Team

**Team name:** <!-- Team: fill in -->

| Name | Role on the team | Contact (optional) |
|---|---|---|
| | | |

---

## What we built

**Fergie Main Street** is the town's own front door, drawn as its main street. Each downtown business is a hand-drawn limestone storefront. Its window glows when the shop is open right now, worked out from its real hours in Fergie's time zone. Some storefronts are boarded up on purpose. They show what residents search for and can't find in town, like "bike repair: 63 searches, 0 listings." It's for residents, Saturday visitors and owners with five minutes a week, and everything public works without an account.

**Live URL:** <!-- Team: Required. Deploy (see "How to run it" below) and paste the URL here. -->

**Demo video:** <!-- Team: Required. -->

**Public repo:** [VGLALALA/Lit-Windows](https://github.com/VGLALALA/Lit-Windows)

**Code:** [`portal/`](../portal) (Next.js app). Key places:
- [`portal/app/actions.ts`](../portal/app/actions.ts): every write, each with its server-side permission check
- [`portal/lib/auth.ts`](../portal/lib/auth.ts): sessions and role guards
- [`portal/lib/seed.mjs`](../portal/lib/seed.mjs): schema and seed import, including collapsing tracking data into group-level counts
- [`portal/lib/hours.ts`](../portal/lib/hours.ts): "open now" logic and schema.org hours
- [`portal/components/Storefront.tsx`](../portal/components/Storefront.tsx), [`MainStreet.tsx`](../portal/components/MainStreet.tsx): the street

**Integrity:** <!-- Team: Replace this with "Confirmed" once it's true. See "Judging integrity" in JUDGING.md. --> Nothing in our repo, live site or video is written to influence judges or judging tools, and judges see exactly what every other user sees.

---

## Demo logins

| Role | One-click button on the login page? | What a judge should try |
|---|---|---|
| Demo admin | Yes, `/login` → "Demo admin" | `/admin`: approve or reject a held board post, verify a pending claim (rq_001 by the demo owner for Gorge View B&B), apply a resident's suggested edit and see the before → after, remove or keep a reported reply. |
| Demo resident | Yes, `/login` → "Demo resident" | `/board/new`: post (try including a phone number: it's refused). The post stays pending, visible only to you. Visit `/admin`: refused. On any business page, "Suggest a correction" goes to the queue. Claim an unclaimed business. |
| Demo business owner | Yes, `/login` → "Demo business owner" | `/me`: Bannock Bakehouse's counts, weekly views and how people found it (including QR scans). "Edit listing" changes go live straight away, stamped "verified owner · today". Print the window poster. Add string lights to the storefront, then see it on Main Street. |

---

## How to run it locally

Needs Node 20 or newer. No database to install: without `DATABASE_URL` the app runs on an embedded Postgres (PGlite) and imports `data/seed` on first request.

```bash
cd portal
npm install
npm run dev          # http://localhost:3000
```

Production (e.g. Vercel + Neon Postgres). There are no secrets in the repo; see `portal/.env.example`.

```bash
cd portal
DATABASE_URL=postgres://...  npm run db:setup   # creates tables, imports the Fergie seed once
# Vercel: root directory = portal, env DATABASE_URL (+ optional SITE_URL)
```

To reset the local database, delete `portal/.pglite/`.

---

## Core features checklist

| Core feature | Done? | Where to see it | Video timestamp |
|---|---|---|---|
| C1. Logins, with roles enforced on the server | Yes | `/login` (sign up, sign in, three demo buttons). Every mutation in `app/actions.ts` calls `requireUser` / `requireAdmin` / `isVerifiedOwner`. `/admin` refuses non-admins. Pending posts return 404 to anyone except the author and admins. | |
| C2. Business directory, useful without logging in | Yes | `/` (Main Street), `/directory` (search by name/what they do, category chips, "Open now"), `/b/[id]` (what, where, hours with today highlighted, holiday hours, phone/website/booking/social links straight to the business, accessibility facts) | |
| C3. Claimable business pages that verified owners can edit | Yes | "Claim it, free" on unclaimed pages → admin verifies (prompted to call the *listed* number). Verified owner's edits go live. Others' edits go to the queue. Every fact shows a source and as-of date chip. | |
| C4. Community board, with shareable posts | Yes | `/board`, `/board/[id]`: share button (native share / copy), text, email, Facebook. Each post has an Open Graph image drawn as a pinned note, plus a printable tear-off flyer with QR. | |
| C5. Admin review queue | Yes | `/admin`: held posts with hold reason, claims, suggested edits (diff), correction flags, removal requests, reported replies, events, creator works. Reasons are recorded, and recent decisions are listed. | |

---

## Modules we chose to build

| Module | What it does | Where to see it |
|---|---|---|
| Main Street | An illustrated, scrollable street of every downtown business, ordered by address. Lit windows mean open now. Sky follows Fergie's time of day, and it snows in winter. "See Saturday at noon" previews a busy street. Fully keyboard- and screen-reader-labelled, and respects reduced motion. | `/`, `/?at=saturday` |
| Owner insights (counts, not people) | Page views, contact clicks by type, shares, weekly trend, how people found you (search, social, AI assistant, QR). Paid decoration is tracked as owed and never charged, and it never changes order. | `/me` as demo owner |

---

## Data

| Dataset (manifest id) | Kind (fetched, synthetic, hand-entered) | Source and license | Why you needed it |
|---|---|---|---|
| fergie-seed | synthetic | Track seed data, The Unlicense | Required. All demo content. |

We added no new datasets. `activity.csv` is read at import and reduced to daily counts (`demand`, `biz_stats` tables) with all visitor, session and user IDs discarded.

**Output of `python data/check_data.py`:** `0 flag(s), 0 warning(s)`

---

## Principles

**1. Useful without an account.** The street, directory, business pages, board, events, notices and "What Fergie is missing" all work signed out. Accounts are only for writing.

**2. Don't stand in the way.** Contact buttons redirect straight to the business's phone, website or booking page (with `no-referrer`). We take no bookings or messages. The board's share links point at the post, and flyers send paper readers to it too.

**3. Tell the truth about everyone.** Every fact chip shows its source and date. Owner edits append a new "verified owner · today" source rather than overwriting history. Anyone signed in can flag a mistake or suggest a correction. Owners can request removal. Residents can erase their account.

**4. Groups, not people.** This was our biggest call. The track's default is an accept-all cookie banner with six-month per-visitor tracking for recommendations. We dropped it. We set no tracking cookies and keep only daily tallies. When importing the seed's 90 days of per-visitor activity, we collapse it into the same tallies and throw the IDs away. Owners see totals and coarse referrers, never visitors. Board posts with phone numbers or emails are refused. Reports of personal info hide a reply immediately, pending review.
*What we gave up:* personalised recommendations and visitor-level lead analytics for paying businesses. We think a town portal is better off not knowing who you are.

**5. Fair to every business.** Main Street is ordered by address, the directory by name. Paid decoration (window boxes, string lights) only changes how your own storefront looks. Shout-outs instead of star ratings mean one angry review can't sink a shop. Claiming is free.

**Where it could hurt someone, and what we did:**
- A fake claim could hijack a listing. Admins are told to verify by calling the number already on the listing, never one from the claim.
- Demand data could expose a person if a search is rare. Gaps need at least 2 searches to show, and the empty storefronts on the street need far more.
- Lost-pet posts can draw strangers to a home. We refuse contact details in posts, so replies happen on the platform.

---

## Key decisions and tradeoffs

- **Next.js + Postgres, embedded locally.** PGlite gives a real Postgres with zero setup for judges. The same SQL runs on Neon in production.
- **Raw SQL with JSONB for business records.** It keeps the seed's rich, optional fields intact without an ORM schema for every attribute.
- **Server actions for every write**, each starting with a permission check, so the UI hiding a button is never the only guard.
- **Replies go live immediately.** Posts are reviewed but replies aren't, because that's how a conversation about a lost dog needs to work. Any reply can be reported, and "personal info" reports hide it at once.
- **Cookie-free counting instead of the default tracking banner** (see Principle 4).
- **Our own drawn street instead of a basemap**, because the seed's coordinates sit over a real town's streets.

---

## What's not done

- The public deployment and the demo video captured from it are pending. The [video source](../demo-video) includes the current local preview scenes.
- Events are shown on the home page but there's no full events calendar, RSVP or event-submission UI (event queue items can still be approved).
- Business updates, shout-outs and groups are displayed but can't be created in the UI.
- Owner insights use the seed's referrer data. New visits record "qr" or "direct" only, since we don't read the referrer header.
- No rate limiting on sign-up or posting.

---

## How we used AI

<!-- Team: describe in your own words. Starting point: -->
Built with Claude Code, Gemini, Codex . The team chose the concept ("Main Street" plus the bounty set), the stack and the plan. Claude wrote most of the code, checked the seed data's shape and tested every role's flow in a browser.
<!-- Team: add where you overruled it. -->

---

## Work we didn't make

| What | Source | License |
|---|---|---|
| Next.js, React | vercel/next.js, facebook/react | MIT |
| PGlite | electric-sql/pglite | Apache-2.0 / PostgreSQL |
| @neondatabase/serverless | neondatabase | MIT |
| qrcode | soldair/node-qrcode | MIT |
| Fergie seed data | This track | The Unlicense |

---

## Bonus bounties claimed

| Bounty | Evidence | Video timestamp |
|---|---|---|
| The Empty Storefront | `/needs`: unmet searches from 90 days of counts, split by Fergie, nearby and further away, with monthly trends and "popular but thin" categories. The top gaps appear as boarded-up storefronts on Main Street. New zero-result searches add to the tally. | |
| The Corkboard at the General Store | `/b/bannock-bakehouse/poster`: printable window poster with QR (`?src=qr`, counted in the owner's "how people found you"). `/board/[id]/flyer`: printable flyer with QR and tear-off tabs. | |
| The Lighthouse Keeper | Every `/b/[id]` has schema.org JSON-LD with `@type` from the seed (e.g. `Bakery`), address, geo, telephone and `openingHoursSpecification` (including holiday exceptions), amenities and booking action. Plus `/sitemap.xml` and `robots.txt`. Validate at validator.schema.org. | |
