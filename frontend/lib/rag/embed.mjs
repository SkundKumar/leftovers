import { normalize } from "./vector.mjs";

const BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

function getModel() {
  const model = process.env.EMBEDDING_MODEL?.replace(/^models\//, "");
  if (!model) {
    throw new Error("EMBEDDING_MODEL is missing");
  }
  return model;
}

export async function embedQuery(text) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  const model = getModel();
  const body = {
    model: `models/${model}`,
    content: { parts: [{ text }] },
    taskType: "RETRIEVAL_QUERY",
  };
  if (process.env.EMBED_DIMS) {
    body.outputDimensionality = Number(process.env.EMBED_DIMS);
  }

  const response = await fetch(`${BASE_URL}/${model}:embedContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const message = (await response.text()).slice(0, 400);
    throw new Error(`Gemini embedding request failed (${response.status}): ${message}`);
  }

  const data = await response.json();
  const values = data?.embedding?.values;
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error("Gemini embedding response did not contain embedding.values");
  }

  return normalize(values);
}
