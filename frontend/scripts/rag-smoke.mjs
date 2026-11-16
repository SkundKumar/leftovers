import { readFile } from "node:fs/promises";
import { embedQuery } from "../lib/rag/embed.mjs";
import { rank } from "../lib/rag/vector.mjs";

const index = JSON.parse(
  await readFile(new URL("../data/recipe-index.json", import.meta.url), "utf8")
);
const configuredModel = process.env.EMBEDDING_MODEL?.replace(/^models\//, "");
const indexModel = String(index.meta?.model || "").replace(/^models\//, "");

if (!configuredModel) throw new Error("EMBEDDING_MODEL is missing");
if (configuredModel !== indexModel) {
  throw new Error(
    `Embedding model mismatch: index=${indexModel}, configured=${configuredModel}`
  );
}

const query = "Ingredients available: tomato, onion, rice, chickpeas";
const vector = await embedQuery(query);
const expectedLength = index.items?.[0]?.vector?.length;
if (vector.length !== expectedLength) {
  throw new Error(
    `Embedding dimensions mismatch: query=${vector.length}, index=${expectedLength}`
  );
}

const results = rank(vector, index.items || []).slice(0, 5);
console.log("Top 5 recipes:");
for (const result of results) {
  console.log(`${result.name}: ${result.score.toFixed(6)}`);
}
