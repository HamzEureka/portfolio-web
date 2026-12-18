import test from "node:test";
import assert from "node:assert/strict";
import { timeAgoAr } from "../lib/admin/time";
test("timeAgoAr", () => {
  const now = Date.parse("2026-11-20T12:00:00Z");
  assert.equal(timeAgoAr("2026-11-20T11:59:30Z", now), "الآن"); assert.equal(timeAgoAr("2026-11-20T11:55:00Z", now), "منذ 5 دقيقة");
  assert.equal(timeAgoAr("2026-11-20T09:00:00Z", now), "منذ 3 ساعة"); assert.equal(timeAgoAr("2026-11-18T12:00:00Z", now), "منذ 2 يوم");
  assert.equal(timeAgoAr("2026-01-02T00:00:00Z", now), "2026-01-02"); assert.equal(timeAgoAr("garbage", now), "");
});
