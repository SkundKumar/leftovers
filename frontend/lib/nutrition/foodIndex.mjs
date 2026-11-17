import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cosine } from "../rag/vector.mjs";

let cachedIndex = null;
let cachedVectors = null;

function configuredModel() {
  const model = process.env.EMBEDDING_MODEL?.replace(/^models\//, "");
  if (!model) throw new Error("EMBEDDING_MODEL is missing");
  return model;
}

export function loadFoodIndex(queryVector) {
  const expectedModel = configuredModel();
  const dataDir = join(process.cwd(), "data");
  if (!cachedIndex) {
    cachedIndex = JSON.parse(
      readFileSync(join(dataDir, "food-index.json"), "utf8")
    );
    const vectorBuffer = readFileSync(join(dataDir, "food-vectors.bin"));
    cachedVectors = new Float32Array(
      vectorBuffer.buffer,
      vectorBuffer.byteOffset,
      vectorBuffer.byteLength / Float32Array.BYTES_PER_ELEMENT
    );
  }

  const indexModel = cachedIndex.meta?.model?.replace(/^models\//, "");
  if (indexModel !== expectedModel) {
    throw new Error(
      `Food index model mismatch: index=${indexModel || "missing"} configured=${expectedModel}`
    );
  }
  const indexDims = cachedIndex.meta?.dims;
  if (indexDims !== queryVector.length) {
    throw new Error(
      `Food index dimensions mismatch: index=${indexDims || "missing"} query=${queryVector.length}`
    );
  }
  if (cachedIndex.meta?.count !== cachedIndex.items?.length) {
    throw new Error("Food index item count does not match its metadata");
  }
  if (cachedVectors.length !== cachedIndex.items.length * indexDims) {
    throw new Error("Food vector file length does not match the food index");
  }

  return cachedIndex.items.map((food, index) => ({
    food,
    similarity: cosine(
      queryVector,
      cachedVectors.subarray(index * indexDims, (index + 1) * indexDims)
    ),
  }));
}

export function resetFoodIndexCache() {
  cachedIndex = null;
  cachedVectors = null;
}
