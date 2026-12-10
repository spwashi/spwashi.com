// workers/lib/tilt.js: tilting a held device points the lamp as a drag across the picture would.
import test from "node:test";
import assert from "node:assert/strict";
import { canTilt, tiltVector } from "../../lib/tilt.js";

test("tilting a held device points the lamp as a drag across the picture would", () => {
  assert.deepEqual(tiltVector(45, 0), { x: 0, y: 0 }, "held at a reading tilt, the lamp is overhead");
  assert.equal(tiltVector(45, -40).x, -1, "tipped left, the light comes from the left");
  assert.equal(tiltVector(45, 90).x, 1, "past the stop it stays at the edge");
  assert.ok(tiltVector(80, 0).y > 0 && tiltVector(10, 0).y < 0, "tipped toward and away, it moves down and up");
  assert.deepEqual(tiltVector(null, null), { x: 0, y: 0 }, "a sensor with no reading leaves the lamp where it is");
});

test("tilt is offered only where there is a sensor and a finger", () => {
  const device = (sensor, coarse) => ({ DeviceOrientationEvent: sensor ? function () {} : undefined, matchMedia: () => ({ matches: coarse }) });
  assert.equal(canTilt(device(true, true)), true);
  assert.equal(canTilt(device(true, false)), false, "a laptop reports a sensor class but is held by a mouse");
  assert.equal(canTilt(device(false, true)), false);
  assert.equal(canTilt(undefined), false);
});
