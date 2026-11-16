import test from "node:test";
import assert from "node:assert/strict";
import { parseList, covers, coverage } from "./pantry.mjs";

test("parseList splits and lowercases", () => assert.deepEqual(parseList(" Tomato, ONION;rice\nEggs "), ["tomato", "onion", "rice", "eggs"]));
test("covers handles plurals and is conservative", () => {
  assert.ok(covers("tomatoes", "tomato"));
  assert.ok(covers("red onion", "onion"));
  assert.ok(!covers("butter", "peanut butter"));
  assert.ok(!covers("chicken", "chicken breast"));
});
test("coverage counts used and missing, and ignores staples", () => {
  const meal = { ingredients: [{ name: "chickpeas" }, { name: "onion" }, { name: "garam masala" }, { name: "salt" }, { name: "water" }] };
  const c = coverage(meal, ["chickpea", "red onions"]);
  assert.deepEqual(c.used, ["chickpeas", "onion"]);
  assert.deepEqual(c.missing, ["garam masala"]);
  assert.ok(Math.abs(c.ratio - 2 / 3) < 1e-9);
});
