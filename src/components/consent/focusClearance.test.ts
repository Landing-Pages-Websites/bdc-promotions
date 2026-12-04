import assert from "node:assert/strict";
import { test } from "node:test";
import { focusScrollDelta } from "./focusClearance";

test("exposes bottom overlap including outline and leaves visible controls still", () => {
  assert.equal(focusScrollDelta(300, 330, 0, 320, 8), 18);
  assert.equal(focusScrollDelta(290, 312, 0, 320, 8), 0);
});

test("reverse tabbing exposes the top including outline", () => {
  assert.equal(focusScrollDelta(-10, 20, 0, 320, 8), -18);
  assert.equal(focusScrollDelta(3, 30, 0, 320, 8), -5);
});

test("remeasured viewport/banner changes adjust clearance without fixed heights", () => {
  assert.equal(focusScrollDelta(200, 240, 0, 260, 8), 0);
  assert.equal(focusScrollDelta(200, 240, 0, 220, 8), 28);
  assert.equal(focusScrollDelta(25, 45, 30, 220, 8), -13);
});

test("oversized controls retain their start", () => {
  assert.equal(focusScrollDelta(100, 400, 0, 200, 8), 92);
});
