const test = require("node:test");
const assert = require("node:assert/strict");
const { place } = require("../public/arrows");

const route = (...list) => ({ points: list.map(([type]) => ({ type })), path: list.map(([, x, y]) => ({ x, y })) });
const arrows = ({ points, path }) => place(points, path).map(([tip, back, , other]) => ({
  x: tip.x, y: tip.y, direction: Math.round(Math.atan2(tip.y - (back.y + other.y) / 2, tip.x - (back.x + other.x) / 2) * 180 / Math.PI)
}));

test("every pass has arrows that point where the drone flies", () => {
  const found = arrows(route(["Turnaround", -10, 0], ["SurveyEntry", 0, 0], ["InteriorTrigger", 50, 0], ["SurveyExit", 100, 0], ["Turnaround", 110, 0],
    ["Turnaround", 110, 10], ["SurveyEntry", 100, 10], ["SurveyExit", 0, 10], ["Turnaround", -10, 10]));
  assert.deepEqual(found.map(a => [a.direction, Math.round(a.y)]), [[0, 0], [180, 10]]);
});

test("long passes have more arrows, short ones and short turns have none", () => {
  assert.equal(arrows(route(["SurveyEntry", 0, 0], ["SurveyExit", 0, 650])).length, 5);
  assert.equal(arrows(route(["SurveyEntry", 0, 0], ["SurveyExit", 0, 20])).length, 0);
  assert.equal(arrows(route(["SurveyExit", 0, 0], ["Turnaround", 10, 0], ["Turnaround", 10, 10], ["SurveyEntry", 0, 10])).length, 0);
});

test("an arrow follows the part of the curve it is on, also with points at the same place", () => {
  const [arrow] = arrows(route(["SurveyEntry", 0, 0], ["Turnaround", 0, 0], ["Turnaround", 20, 0], ["Turnaround", 20, 0], ["SurveyExit", 20, 80]));
  assert.equal(arrow.direction, 90);
  assert.ok(Number.isFinite(arrow.x + arrow.y));
});
