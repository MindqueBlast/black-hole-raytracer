import test from "node:test";
import assert from "node:assert/strict";
import { tracePixel } from "../src/physics/pixel.js";

const reference = {
  width: 1001,
  height: 601,
  x: 0.5,
  y: 0.5,
  mass: 1,
  distance: 18,
  tilt: 0.32,
  orbit: 0,
  inner: 6,
  outer: 15,
  horizonEnabled: true,
  escapeRadius: 36,
  diagnostic: 0,
};
test("central pixel is radial and terminates at one Schwarzschild radius", () => {
  const result = tracePixel(reference);
  assert.equal(result.outcome, "captured");
  assert.ok(Math.abs(result.points.at(-1).r - 1) < 1e-10);
  assert.equal(result.steps + 1, result.points.length);
  assert.equal(result.px, 500);
  assert.equal(result.py, 300);
});
test("opposite horizontal pixels have equal radii independent of camera orbit", () => {
  const a = tracePixel({ ...reference, x: 0.1 });
  const b = tracePixel({ ...reference, x: 0.9, orbit: 2 });
  assert.equal(a.outcome, "escaped");
  assert.equal(a.points.length, b.points.length);
  assert.ok(a.points.every((p, i) => Math.abs(p.r - b.points[i].r) < 1e-9));
  assert.ok(Math.abs(a.points.at(-1).r - 18) < 1e-9);
});
test("disk crossings only appear in physical mode", () => {
  const sample = { ...reference, x: 0.18, y: 0.22, tilt: (8 * Math.PI) / 180 };
  const physical = tracePixel(sample);
  assert.ok(physical.crossings.length > 0);
  assert.ok(physical.crossings.every((p) => p.r >= 3 && p.r <= 7.5));
  const check = tracePixel({ ...sample, diagnostic: 1 });
  assert.equal(check.crossings.length, 0);
  assert.deepEqual(physical.points, check.points);
});
