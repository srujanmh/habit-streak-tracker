/*
 * Pure habit/streak logic. No DOM access, so it runs in the browser
 * (as window.Habits) and in Node (via require) for the tests.
 * Dates are handled as local "YYYY-MM-DD" keys.
 */
(function (root) {
  "use strict";

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function dateKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function parseKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(key, n) {
    const d = parseKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }

  function daysBetween(fromKey, toKey) {
    const ms = parseKey(toKey) - parseKey(fromKey);
    return Math.round(ms / 86400000);
  }

  /* Toggle a day on/off; returns a new sorted array. */
  function toggleDay(days, key) {
    const set = new Set(days);
    if (set.has(key)) set.delete(key);
    else set.add(key);
    return Array.from(set).sort();
  }

  /*
   * Current streak: consecutive done days ending today. If today is not
   * done yet, the streak still counts from yesterday (the day isn't over).
   */
  function currentStreak(days, todayKey) {
    const set = new Set(days);
    let cursor = set.has(todayKey) ? todayKey : addDays(todayKey, -1);
    let count = 0;
    while (set.has(cursor)) {
      count++;
      cursor = addDays(cursor, -1);
    }
    return count;
  }

  function longestStreak(days) {
    const sorted = Array.from(new Set(days)).sort();
    let best = 0;
    let run = 0;
    let prev = null;
    for (const key of sorted) {
      run = prev && daysBetween(prev, key) === 1 ? run + 1 : 1;
      if (run > best) best = run;
      prev = key;
    }
    return best;
  }

  /*
   * Share of days done in the last `windowDays` days (including today),
   * never counting days before the habit was created. Returns 0..100.
   */
  function completionRate(days, createdKey, todayKey, windowDays) {
    windowDays = windowDays || 30;
    let start = addDays(todayKey, -(windowDays - 1));
    // Backfilled days before the creation date still count as tracked time.
    const earliest = days.length ? days.slice().sort()[0] : null;
    const tracked = createdKey && earliest && earliest < createdKey ? earliest : createdKey;
    if (tracked && tracked > start) start = tracked;
    const total = daysBetween(start, todayKey) + 1;
    if (total <= 0) return 0;
    const done = days.filter((k) => k >= start && k <= todayKey).length;
    return Math.round((done / total) * 100);
  }

  /* Keys for the last `count` days, oldest first, ending at todayKey. */
  function lastNDays(todayKey, count) {
    const out = [];
    for (let i = count - 1; i >= 0; i--) out.push(addDays(todayKey, -i));
    return out;
  }

  const api = {
    dateKey,
    parseKey,
    addDays,
    daysBetween,
    toggleDay,
    currentStreak,
    longestStreak,
    completionRate,
    lastNDays,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Habits = api;
})(typeof window !== "undefined" ? window : globalThis);
