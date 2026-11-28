import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { openState, fmtTime, fmtIntervals, openingHoursSpec, type TownNow } from "../lib/hours.ts";
import { normaliseQuery } from "../lib/seed.mjs";

const satNoon: TownNow = { date: "2026-11-28", minutes: 12 * 60, dow: 6, hour: 12, month: 11, mmdd: "11-28" };

describe("hours.openState", () => {
  it("reports open and closed during normal daytime hours", () => {
    const biz = { status: "open", hours: { sat: [["09:00", "17:00"]] } };
    assert.equal(openState(biz, satNoon).state, "open");
    assert.equal(openState(biz, { ...satNoon, minutes: 18 * 60, hour: 18 }).state, "closed");
  });

  it("handles past-midnight carry-over from the previous day", () => {
    const pub = { status: "open", hours: { fri: [["16:00", "02:00"]], sat: [["12:00", "02:00"]] } };
    const sat1am: TownNow = { date: "2026-11-28", minutes: 60, dow: 6, hour: 1, month: 11, mmdd: "11-28" };
    const st = openState(pub, sat1am);
    assert.equal(st.state, "open");
    assert.match(st.label, /2 am/);
  });

  it("treats zero-length intervals (00:00-00:00) as closed, not open all day", () => {
    const biz = { status: "open", hours: { sat: [["00:00", "00:00"]] } };
    assert.equal(openState(biz, satNoon).state, "closed");
  });

  it("respects permanently closed status and seasonal bounds", () => {
    assert.equal(openState({ status: "closed", hours: { sat: [["09:00", "17:00"]] } }, satNoon).state, "closed");
    const summerOnly = {
      status: "open",
      seasonal: { open_from: "05-01", open_to: "09-30" },
      hours: { sat: [["09:00", "17:00"]] },
    };
    assert.equal(openState(summerOnly, satNoon).state, "closed");
    assert.equal(openState(summerOnly, { ...satNoon, date: "2026-07-11", month: 7, mmdd: "07-11" }).state, "open");
  });

  it("applies holiday exceptions", () => {
    const biz = {
      status: "open",
      hours: { sat: [["09:00", "17:00"]] },
      hours_exceptions: [{ date: "2026-11-28", closed: true, note: "Staff day" }],
    };
    const st = openState(biz, satNoon);
    assert.equal(st.state, "closed");
    assert.match(st.label, /Staff day/);
  });

  it("formats times, intervals, and schema.org openingHoursSpecification", () => {
    assert.equal(fmtTime("00:00"), "12 am");
    assert.equal(fmtTime("12:30"), "12:30 pm");
    assert.equal(fmtTime("17:00"), "5 pm");
    assert.equal(fmtIntervals(null), "Unknown");
    assert.equal(fmtIntervals([]), "Closed");
    assert.equal(fmtIntervals([["09:00", "17:00"]]), "9 am – 5 pm");
    const spec = openingHoursSpec({ hours: { mon: [["09:00", "17:00"]] } });
    assert.equal(spec?.length, 1);
    assert.equal(spec?.[0].dayOfWeek, "https://schema.org/Monday");
  });
});

describe("seed.normaliseQuery", () => {
  it("normalises whitespace, casing, and punctuation", () => {
    assert.equal(normaliseQuery("  Butter   Tarts!! "), "butter tarts");
    assert.equal(normaliseQuery("B&B"), "b&b");
    assert.equal(normaliseQuery(""), "");
  });
});
