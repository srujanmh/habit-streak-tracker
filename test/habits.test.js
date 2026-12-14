const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("../habits.js");

test("dateKey and addDays cross month and year boundaries", () => {
  assert.equal(H.dateKey(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(H.addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(H.addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(H.addDays("2028-03-01", -1), "2028-02-29");
});

test("daysBetween counts calendar days", () => {
  assert.equal(H.daysBetween("2026-12-01", "2026-12-14"), 13);
  assert.equal(H.daysBetween("2026-12-14", "2026-12-14"), 0);
});

test("toggleDay adds and removes, keeping order", () => {
  let days = H.toggleDay([], "2026-12-14");
  days = H.toggleDay(days, "2026-12-12");
  assert.deepEqual(days, ["2026-12-12", "2026-12-14"]);
  assert.deepEqual(H.toggleDay(days, "2026-12-14"), ["2026-12-12"]);
});

test("currentStreak counts back from today", () => {
  const days = ["2026-12-12", "2026-12-13", "2026-12-14"];
  assert.equal(H.currentStreak(days, "2026-12-14"), 3);
});

test("currentStreak survives an unfinished today", () => {
  const days = ["2026-12-12", "2026-12-13"];
  assert.equal(H.currentStreak(days, "2026-12-14"), 2);
});

test("currentStreak breaks after a missed day", () => {
  const days = ["2026-12-10", "2026-12-11", "2026-12-14"];
  assert.equal(H.currentStreak(days, "2026-12-14"), 1);
  assert.equal(H.currentStreak(["2026-12-11"], "2026-12-14"), 0);
});

test("longestStreak finds the best run, ignoring duplicates", () => {
  const days = ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-05", "2026-12-06", "2026-12-01"];
  assert.equal(H.longestStreak(days), 4);
  assert.equal(H.longestStreak([]), 0);
});

test("completionRate respects the window and creation date", () => {
  const today = "2026-12-14";
  const days = H.lastNDays(today, 15);
  assert.equal(H.completionRate(days, "2026-01-01", today, 30), 50);
  assert.equal(H.completionRate(days, "2026-12-10", today, 30), 100);
  assert.equal(H.completionRate([], "2026-12-14", today, 30), 0);
  // Backfilled days before creation widen the tracked window.
  assert.equal(H.completionRate(["2026-12-11", "2026-12-14"], "2026-12-14", today, 30), 50);
});

test("lastNDays returns oldest first ending today", () => {
  assert.deepEqual(H.lastNDays("2026-12-02", 3), ["2026-11-30", "2026-12-01", "2026-12-02"]);
});
