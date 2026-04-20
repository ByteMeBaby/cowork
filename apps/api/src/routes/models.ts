import { Hono } from "hono";

interface GoogleModel {
  name: string;
  displayName?: string;
  supportedGenerationMethods?: string[];
}

interface GoogleListModelsResponse {
  models?: GoogleModel[];
}

interface ChatModelOption {
  id: string;
  name: string;
}

const LOCAL_MODELS: ChatModelOption[] = [
  {
    id: "qwen/qwen3-vl-8b",
    name: "Qwen3-VL 8B (LM Studio, local)",
  },
];

/**
 * Fall back to a hand-curated list of GA model ids when the live ListModels
 * call is unavailable (no API key, no network, rate limited, etc.).
 */
const FALLBACK_GOOGLE_MODELS: ChatModelOption[] = [
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash" },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro" },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash" },
];

async function fetchGoogleModels(): Promise<ChatModelOption[]> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    return [];
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
    );
    if (!res.ok) {
      return FALLBACK_GOOGLE_MODELS;
    }
    const data = (await res.json()) as GoogleListModelsResponse;
    const models = (data.models ?? [])
      .filter((m) =>
        m.supportedGenerationMethods?.includes("generateContent"),
      )
      .map((m) => {
        const id = m.name.replace(/^models\//, "");
        return { id, name: m.displayName ?? id };
      })
      // Hide preview/exp variants by default — they rotate and break.
      .filter((m) => !/(exp|preview|tuning)/i.test(m.id))
      // Surface the freshest 2.x models first, then 1.5.
      .sort((a, b) => b.id.localeCompare(a.id));
    return models.length > 0 ? models : FALLBACK_GOOGLE_MODELS;
  } catch {
    return FALLBACK_GOOGLE_MODELS;
  }
}

const modelsRoute = new Hono().get("/", async (c) => {
  const googleModels = await fetchGoogleModels();
  return c.json({
    // LOCAL_MODELS first so the frontend's `models[0]` default selects the
    // local Qwen3-VL build before falling through to the Google models.
    models: [...LOCAL_MODELS, ...googleModels],
  });
});

export default modelsRoute;
