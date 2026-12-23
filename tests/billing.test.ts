import assert from "node:assert/strict";
import { test } from "node:test";
import { env } from "../src/shared/config/env";
import { allocate, freeMonth, freeMonthEnd, grantStatus, planExpiry } from "../src/shared/billing/plans";

const day = (n: number) => new Date(Date.UTC(2027, 0, n));

test("quota is taken from whatever expires first", () => {
  const sources = [
    { grantId: "late", remainingSec: 500, expiresAt: day(20) },
    { grantId: null, remainingSec: 100, expiresAt: day(31) },
    { grantId: "soon", remainingSec: 50, expiresAt: day(5) },
  ];
  assert.deepEqual(allocate(sources, 30), [{ grantId: "soon", seconds: 30 }]);
  assert.deepEqual(allocate(sources, 600), [
    { grantId: "soon", seconds: 50 },
    { grantId: "late", seconds: 500 },
    { grantId: null, seconds: 50 },
  ]);
  // Nothing is lost when a plan disappears mid-way.
  assert.equal(allocate(sources, 1000).reduce((n, a) => n + a.seconds, 0), 1000);
});

test("the free month follows Jakarta time", () => {
  assert.equal(freeMonth(new Date("2026-12-31T16:59:59Z")), "2026-12");
  assert.equal(freeMonth(new Date("2026-12-31T17:00:00Z")), "2027-01");
  assert.equal(freeMonthEnd(new Date("2026-12-23T00:00:00Z")).toISOString(), "2026-12-31T17:00:00.000Z");
});

test("grant status covers every case", () => {
  const grant = { startsAt: day(1), expiresAt: planExpiry("PERSONAL", day(1)), cancelledAt: null, quotaSec: 100, usedSec: 0 };
  assert.equal(grant.expiresAt.toISOString(), day(31).toISOString());
  assert.equal(grantStatus(grant, day(2)), "active");
  assert.equal(grantStatus(grant, new Date(day(1).getTime() - 1)), "upcoming");
  assert.equal(grantStatus(grant, day(31)), "expired");
  assert.equal(grantStatus({ ...grant, usedSec: 100 }, day(2)), "used");
  assert.equal(grantStatus({ ...grant, cancelledAt: day(2) }, day(2)), "cancelled");
});

test("the purchase contact accepts a phone number or an email address", () => {
  const read = (value: string) => {
    process.env.BILLING_CONTACT = value;
    return env.billingContact();
  };
  assert.deepEqual(read("0812-0000-0000"), { kind: "whatsapp", value: "6281200000000" });
  assert.deepEqual(read("+62 812 0000 0000"), { kind: "whatsapp", value: "6281200000000" });
  assert.deepEqual(read("beli@example.com"), { kind: "email", value: "beli@example.com" });
  assert.equal(read(""), null);
  assert.equal(read("nanti"), null);
});
