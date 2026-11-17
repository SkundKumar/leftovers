import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { promises as fs } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");
const INDEX_PATH = join(DATA_DIR, "food-index.json");
const VECTORS_PATH = join(DATA_DIR, "food-vectors.bin");
const PROGRESS_PATH = join(DATA_DIR, ".food-index-progress.json");
const FDC_URL = "https://api.nal.usda.gov/fdc/v1/foods/list";
const GEMINI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";
const PAGE_SIZE = 200;
const BATCH_SIZE = 100;
const SAVE_EVERY = 500;
const BLOCKED_TERMS = [
  "baby food",
  "babyfood",
  "infant formula",
  "fast foods",
  "restaurant",
  "school lunch",
  "usda commodity",
  "formulated bar",
  "nfs",
  "supplement",
  "alcoholic",
];

const apiKey = process.env.FDC_API_KEY;
const geminiKey = process.env.GEMINI_API_KEY;
const model = process.env.EMBEDDING_MODEL?.replace(/^models\//, "");
const dims = Number(process.env.EMBED_DIMS) || 3072;

if (!apiKey) throw new Error("FDC_API_KEY is missing");
if (!geminiKey) throw new Error("GEMINI_API_KEY is missing");
if (!model) throw new Error("EMBEDDING_MODEL is missing");
if (!Number.isInteger(dims) || dims <= 0) {
  throw new Error("EMBED_DIMS must be a positive integer");
}
if (!process.env.EMBED_DIMS) {
  console.warn("[food-index] EMBED_DIMS is empty; using Gemini's verified default of 3072");
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url, options = {}, label) {
  let response;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    response = await fetch(url, options);
    if (response.ok) return response.json();
    if (![429, 503].includes(response.status) || attempt === 1) {
      const message = (await response.text()).slice(0, 400);
      throw new Error(`${label} failed (${response.status}): ${message}`);
    }
    await sleep(1000 * (attempt + 1));
  }
  throw new Error(`${label} failed`);
}

async function fetchFoods() {
  const foods = [];
  for (let pageNumber = 1; ; pageNumber += 1) {
    const url = new URL(FDC_URL);
    url.searchParams.set("api_key", apiKey);
    url.searchParams.set("dataType", "Foundation,SR Legacy");
    url.searchParams.set("pageSize", String(PAGE_SIZE));
    url.searchParams.set("pageNumber", String(pageNumber));
    const page = await fetchJson(url, {}, `USDA page ${pageNumber}`);
    if (!Array.isArray(page) || page.length === 0) break;
    foods.push(...page);
    console.log(`[food-index] fetched page=${pageNumber} foods=${foods.length}`);
  }
  return foods;
}

function nutrientValue(food, number) {
  const nutrient = food.foodNutrients?.find(
    (item) => String(item.number) === String(number)
  );
  return Number.isFinite(Number(nutrient?.amount))
    ? Number(nutrient.amount)
    : null;
}

function toFoodItem(food) {
  const description = String(food.description || "");
  const normalizedDescription = description.toLowerCase();
  if (BLOCKED_TERMS.some((term) => normalizedDescription.includes(term))) {
    return null;
  }

  const kcal = nutrientValue(food, 208) ?? nutrientValue(food, 957) ?? nutrientValue(food, 958);
  if (kcal === null) return null;

  return {
    fdcId: food.fdcId,
    description,
    dataType: food.dataType,
    per100g: {
      kcal,
      protein: nutrientValue(food, 203) ?? 0,
      carbs: nutrientValue(food, 205) ?? 0,
      fat: nutrientValue(food, 204) ?? 0,
    },
  };
}

function normalize(values) {
  const length = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0));
  if (!Number.isFinite(length) || length === 0) {
    throw new Error("Embedding vector cannot be normalized");
  }
  return values.map((value) => value / length);
}

function embeddingRequest(text) {
  const request = {
    model: `models/${model}`,
    content: { parts: [{ text }] },
    taskType: "RETRIEVAL_DOCUMENT",
    outputDimensionality: dims,
  };
  return request;
}

async function embedBatch(texts) {
  const data = await fetchJson(
    `${GEMINI_BASE_URL}/${model}:batchEmbedContents`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiKey,
      },
      body: JSON.stringify({
        requests: texts.map((text) => embeddingRequest(text)),
      }),
    },
    "Gemini batch embeddings"
  );
  const vectors = data.embeddings?.map((embedding) => embedding?.values);
  if (
    !Array.isArray(vectors) ||
    vectors.length !== texts.length ||
    vectors.some((values) => !Array.isArray(values) || values.length !== dims)
  ) {
    throw new Error("Gemini batch response had an unexpected embedding shape");
  }
  return vectors.map(normalize);
}

async function embedSingle(text) {
  const data = await fetchJson(
    `${GEMINI_BASE_URL}/${model}:embedContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiKey,
      },
      body: JSON.stringify(embeddingRequest(text)),
    },
    "Gemini embedding"
  );
  const values = data.embedding?.values;
  if (!Array.isArray(values) || values.length !== dims) {
    throw new Error("Gemini response had an unexpected embedding shape");
  }
  return normalize(values);
}

async function embedFoods(items) {
  try {
    return await embedBatch(items.map((item) => item.description));
  } catch (error) {
    console.error("[food-index] batch embeddings failed; using single requests:", error.message);
    const vectors = [];
    for (const item of items) {
      vectors.push(await embedSingle(item.description));
      await sleep(600);
    }
    return vectors;
  }
}

function readProgress() {
  if (!existsSync(PROGRESS_PATH) || !existsSync(VECTORS_PATH)) {
    return { meta: { model, dims }, items: [], vectors: 0 };
  }
  const progress = JSON.parse(readFileSync(PROGRESS_PATH, "utf8"));
  if (progress.meta?.model !== model || progress.meta?.dims !== dims) {
    return { meta: { model, dims }, items: [], vectors: 0 };
  }
  return progress;
}

async function saveProgress(items) {
  const progress = {
    meta: { model, dims },
    items,
    vectors: items.length,
  };
  writeFileSync(PROGRESS_PATH, JSON.stringify(progress));
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const rawFoods = await fetchFoods();
  const candidates = rawFoods.map(toFoodItem).filter(Boolean);
  const progress = readProgress();
  const embeddedIds = new Set(progress.items.map((item) => String(item.fdcId)));
  const pending = candidates.filter((item) => !embeddedIds.has(String(item.fdcId)));

  if (progress.items.length === 0) {
    if (existsSync(VECTORS_PATH)) unlinkSync(VECTORS_PATH);
    if (existsSync(PROGRESS_PATH)) unlinkSync(PROGRESS_PATH);
  }

  const vectorHandle = await fs.open(VECTORS_PATH, "a");
  let items = [...progress.items];
  try {
    for (let offset = 0; offset < pending.length; offset += BATCH_SIZE) {
      const batch = pending.slice(offset, offset + BATCH_SIZE);
      const vectors = await embedFoods(batch);
      const buffer = Buffer.allocUnsafe(vectors.length * dims * Float32Array.BYTES_PER_ELEMENT);
      const floats = new Float32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4);
      vectors.forEach((vector, vectorIndex) => {
        vector.forEach((value, dimensionIndex) => {
          floats[vectorIndex * dims + dimensionIndex] = value;
        });
      });
      await vectorHandle.write(buffer);
      items.push(...batch);
      if (items.length % SAVE_EVERY < batch.length || offset + batch.length === pending.length) {
        await saveProgress(items);
        console.log(`[food-index] embedded=${items.length}/${candidates.length}`);
      }
    }
  } finally {
    await vectorHandle.close();
  }

  const index = {
    meta: {
      model,
      dims,
      count: items.length,
      source: "USDA FoodData Central",
      createdAt: new Date().toISOString(),
    },
    items,
  };
  writeFileSync(INDEX_PATH, JSON.stringify(index));
  if (existsSync(PROGRESS_PATH)) unlinkSync(PROGRESS_PATH);

  const counts = items.reduce((result, item) => {
    result[item.dataType] = (result[item.dataType] || 0) + 1;
    return result;
  }, {});
  const indexSize = (await fs.stat(INDEX_PATH)).size;
  const vectorsSize = (await fs.stat(VECTORS_PATH)).size;
  console.log(`[food-index] counts=${JSON.stringify(counts)}`);
  console.log(`[food-index] sizes index=${indexSize} bytes vectors=${vectorsSize} bytes total=${indexSize + vectorsSize} bytes`);
  console.log("[food-index] samples:");
  items.slice(0, 5).forEach((item) => console.log(`- ${item.description}`));
}

main().catch((error) => {
  console.error("[food-index] failed:", error.message);
  process.exitCode = 1;
});
