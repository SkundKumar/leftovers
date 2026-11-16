// Pure vector helpers. No imports.

export function normalize(v) {
  let sum = 0;
  for (let i = 0; i < v.length; i++) sum += v[i] * v[i];
  const norm = Math.sqrt(sum);
  if (!norm) return v.slice();
  return v.map((x) => x / norm);
}

export function dot(a, b) {
  if (!a || !b || a.length === 0 || a.length !== b.length) return 0;
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

// Cosine similarity. Returns 0 (never NaN) for empty, mismatched or zero vectors.
export function cosine(a, b) {
  if (!a || !b || a.length === 0 || a.length !== b.length) return 0;
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    d += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return d / (Math.sqrt(na) * Math.sqrt(nb));
}

// Score every item against the query and return them best-first.
// items: [{ id, vector, ...rest }]
export function rank(queryVector, items, { excludeId } = {}) {
  return items
    .filter((it) => it.id !== excludeId)
    .map((it) => ({ ...it, score: cosine(queryVector, it.vector) }))
    .sort((x, y) => y.score - x.score);
}
