import test from "node:test";
import assert from "node:assert/strict";
import { cosine, normalize, rank } from "./vector.mjs";

test("identical vectors score 1", () => assert.ok(Math.abs(cosine([1, 2, 3], [1, 2, 3]) - 1) < 1e-9));
test("orthogonal vectors score 0", () => assert.equal(cosine([1, 0], [0, 1]), 0));
test("mismatched or empty vectors score 0, never NaN", () => {
  assert.equal(cosine([1, 2], [1, 2, 3]), 0);
  assert.equal(cosine([], []), 0);
  assert.equal(cosine([0, 0], [1, 1]), 0);
});
test("normalize gives unit length", () => {
  const n = normalize([3, 4]);
  assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-9);
});
test("rank sorts best first and honours excludeId", () => {
  const items = [{ id: "a", vector: [1, 0] }, { id: "b", vector: [0.9, 0.1] }, { id: "c", vector: [0, 1] }];
  const r = rank([1, 0], items);
  assert.deepEqual(r.map((x) => x.id), ["a", "b", "c"]);
  assert.deepEqual(rank([1, 0], items, { excludeId: "a" }).map((x) => x.id), ["b", "c"]);
});
