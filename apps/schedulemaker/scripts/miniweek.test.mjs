import test from "node:test";
import assert from "node:assert/strict";
import { miniWeek } from "../src/lib/miniWeek.ts";

const l = (start, end, subject, hidden) => ({ start, end, subject, hidden });
const color = (s) => ({ MA: "#ffe0b3", SV: "#d9c8f0" })[s] ?? null;

test("a box is as high up and as tall as its lesson, on one scale for the week", () => {
  const week = miniWeek([[l("08:00", "09:00", "MA")], [l("09:00", "10:00", "SV"), l("10:00", "12:00", "Rast")]], color);
  assert.deepEqual(week[0], [{ top: 0, height: 25, left: 0, width: 100, color: "#ffe0b3" }]);
  assert.deepEqual(week[1].map((b) => [b.top, b.height, b.color]), [[25, 25, "#d9c8f0"], [50, 50, null]]);
});

test("a choice is one pale box, and an option set aside is not drawn", () => {
  assert.deepEqual(miniWeek([[l("08:00", "09:00", "MA"), l("08:00", "09:00", "SV")]], color)[0],
    [{ top: 0, height: 100, left: 0, width: 100, color: null }]);
  assert.equal(miniWeek([[l("08:00", "09:00", "MA"), l("08:00", "09:00", "SV", true)]], color)[0][0].color, "#ffe0b3");
});

test("lessons that overlap stand side by side, and the next one has the width back", () => {
  const [day] = miniWeek([[l("08:00", "10:00", "MA"), l("09:00", "10:00", "SV"), l("10:00", "11:00", "MA")]], color);
  assert.deepEqual(day.map((b) => [b.left, b.width]), [[0, 50], [50, 50], [0, 100]]);
});

test("odd sheets: no times, unreadable times, no lessons, too many days", () => {
  assert.deepEqual(miniWeek([[l("", "", "MA"), l("", "", "SV")]], color)[0].map((b) => [b.top, b.height]), [[0, 50], [50, 50]]);
  assert.equal(miniWeek([[l("8.00", "09:00", "MA"), l("sen", "10:00", "SV"), l("10:00", "09:00", "SV")]], color)[0].length, 1);
  assert.deepEqual(miniWeek([], color), []);
  assert.deepEqual(miniWeek([[], []], color), [[], []]);
  assert.equal(miniWeek(Array.from({ length: 14 }, () => [l("08:00", "09:00", "MA")]), color).length, 7);
});
