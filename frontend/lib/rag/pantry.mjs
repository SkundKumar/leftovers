// Helpers for the user's pantry text. No imports.

export function parseList(str) {
  if (Array.isArray(str)) str = str.join(",");
  return String(str || "")
    .split(/[,;\n]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function singular(w) {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("oes")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function words(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(singular);
}

// Does a pantry item cover a recipe ingredient? Conservative on purpose: every word of
// the recipe ingredient must appear in the pantry item, so "red onion" covers "onion"
// but "butter" does NOT cover "peanut butter" and "chicken" does NOT cover "chicken
// breast". Coverage therefore never overstates what the user has.
export function covers(pantryItem, ingredientName) {
  const p = words(pantryItem);
  const r = words(ingredientName);
  if (!p.length || !r.length) return false;
  const pset = new Set(p);
  return r.every((w) => pset.has(w));
}

const STAPLES = new Set(["salt", "water", "pepper", "black pepper", "oil", "ice"]);

export function coverage(meal, pantryItems) {
  const used = [];
  const missing = [];
  for (const ing of meal.ingredients) {
    if (STAPLES.has(ing.name)) continue; // assumed available
    if (pantryItems.some((p) => covers(p, ing.name))) used.push(ing.name);
    else missing.push(ing.name);
  }
  const total = used.length + missing.length;
  return { used, missing, ratio: total ? used.length / total : 0 };
}
