// Cookie-free, group-level counting. We never store who did something: only how many times, per day.
import { q } from "./db";
import { today } from "./util";
// @ts-ignore
import { normaliseQuery } from "./seed.mjs";

export async function countSearch(query: string, results: number) {
  const norm = normaliseQuery(query);
  if (!norm || norm.length < 2) return;
  await q(
    `insert into demand (query, day, region, results, n) values ($1, $2, 'unknown', $3, 1)
     on conflict (query, day, region) do update set n = demand.n + 1, results = greatest(demand.results, excluded.results)`,
    [norm, today(), results]
  );
}

export async function countBiz(businessId: string, event: string, action = "", referrer = "") {
  await q(
    `insert into biz_stats (business_id, day, event, action, referrer, region, n) values ($1, $2, $3, $4, $5, 'unknown', 1)
     on conflict (business_id, day, event, action, referrer, region) do update set n = biz_stats.n + 1`,
    [businessId, today(), event, action, referrer]
  );
}

/** Top unmet searches: what Fergie looks for and can't find. */
export async function demandGaps(limit = 12, days = 90) {
  return q<{ query: string; n: number; local: number; nearby: number; elsewhere: number }>(
    `select query, sum(n)::int n,
            sum(n) filter (where region = 'fergie')::int local,
            sum(n) filter (where region = 'nearby')::int nearby,
            sum(n) filter (where region in ('elsewhere','unknown'))::int elsewhere
       from demand where day >= current_date - $1::int
      group by query having max(results) = 0 and sum(n) >= 2
      order by n desc limit $2`,
    [days, limit]
  );
}
