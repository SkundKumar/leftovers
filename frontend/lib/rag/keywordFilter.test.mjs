import test from "node:test";
import assert from "node:assert/strict";
import { findViolations } from "./keywordFilter.mjs";

const meal = (...names) => ({ ingredients: names.map((name) => ({ name })) });
const reasons = (m, p) => findViolations(m, p).map((v) => v.reason);

test("peanut allergy flags peanut butter", () => assert.deepEqual(reasons(meal("peanut butter", "rice"), { allergens: ["peanut"] }), ["allergen:peanut"]));
test("dairy allergy flags butter, milk and ghee", () => {
  assert.equal(findViolations(meal("butter", "milk", "ghee", "rice"), { allergens: ["dairy"] }).length, 3);
});
test("no profile means no violations", () => assert.equal(findViolations(meal("peanut butter", "chicken")).length, 0));
test("vegetarian flags chicken and fish but not vegetables", () => {
  const v = findViolations(meal("chicken breast", "salmon", "spinach"), { diet: "vegetarian" });
  assert.deepEqual(v.map((x) => x.ingredient), ["chicken breast", "salmon"]);
});
test("vegan flags egg and honey, vegetarian does not", () => {
  assert.equal(findViolations(meal("eggs", "honey", "tomato"), { diet: "vegan" }).length, 2);
  assert.equal(findViolations(meal("eggs", "honey", "tomato"), { diet: "vegetarian" }).length, 0);
});
test("worcestershire sauce is caught as fish", () => assert.equal(findViolations(meal("worcestershire sauce"), { allergens: ["fish"] }).length, 1));
test("KNOWN LIMIT: an unlisted derived ingredient is NOT caught by keywords", () => {
  // This is why the real design uses a hand-reviewed ingredient table.
  assert.equal(findViolations(meal("caesar dressing"), { allergens: ["fish", "egg"] }).length, 0);
});
