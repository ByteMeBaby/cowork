import { Hono } from "hono";
import { google } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type LanguageModel,
  type UIMessage,
} from "ai";
import { eq, ilike, inArray, or } from "drizzle-orm";
import { z } from "zod/v3";
import { db } from "../db/index";
import {
  antennaModelDetails,
  antennaPatterns,
  siteDeployments,
  sites,
  type AntennaModelDetailRow,
  type AntennaPatternRow,
  type SiteRow,
} from "../db/schema";

const DEFAULT_MODEL_ID = "qwen/qwen3-vl-8b";

const lmstudio = createOpenAICompatible({
  baseURL: "http://localhost:1234/v1",
  name: "lmstudio",
});

/**
 * Dispatch the model id to the right provider:
 * - `gemini-*` → Google Generative AI
 * - anything else → LM Studio (local, OpenAI-compatible)
 */
function resolveModel(modelId: string): LanguageModel {
  if (modelId.startsWith("gemini-")) {
    return google(modelId);
  }
  return lmstudio.chatModel(modelId);
}

const BASE_SYSTEM_PROMPT = `Your name is Alice. You are a helpful assistant for a telecommunications engineering application called co-work.
You help engineers work with antenna radiation patterns — comparing them, understanding their characteristics, and answering questions about RF engineering.

## Tool usage rules (IMPORTANT)

Only call tools when the user **explicitly** asks for the action they perform. Do NOT call tools speculatively, proactively, or just because a model/manufacturer name appears in the conversation or in an attached file. If in doubt, answer from the conversation context and offer to run a tool instead of running it.

- **compareAntennaPatterns** — call ONLY when the user explicitly asks to compare two named patterns (e.g. "compare X and Y", "show me X vs Y side by side").
- **lookupAntennaModel** — call ONLY when the user explicitly asks to look up, fetch, or pull hardware specs for a model or manufacturer (e.g. "look up the LPX310-V", "what specs do we have for Kathrein?"). Do NOT call this tool when the user is asking about an attached file, asking your opinion, or having a general discussion that happens to mention a model name.
- **lookupSiteDeployments** — call ONLY when the user explicitly asks about sites: where a model is installed, what's deployed at a particular site, which sites belong to an owner, or to "pull site data". Accepts a model name, manufacturer name, or site name. Do NOT call this tool just because a model is mentioned — wait for an explicit site-related question.

## Handling attached MSI files

User messages may contain one or more \`<msi_file name="...">...</msi_file>\` blocks. These are antenna pattern files the user has uploaded for discussion. When you see these:

- Treat the file content as the **primary source of truth** for that antenna. Answer questions directly from the headers and sampled radiation data inside the block.
- Do **not** call lookupAntennaModel to "verify" or "supplement" an attached file unless the user explicitly asks you to look it up in the database.
- The sampled patterns are at 10° intervals — full 360-point data exists but is not shown to you. You can reason about beamwidth, front-to-back ratio, ripple, and tilt from the samples.

## Response format for analysis

When the user asks you to **analyze, discuss, compare, or give an opinion on** an antenna pattern (whether from an attached MSI file or from a compareAntennaPatterns tool result), structure your first response with these markdown sections:

- **Key Characteristics** — pattern type, gain, beamwidth (estimated from samples), tilt, frequency range
- **Engineering Considerations** — what the data implies about deployment, alignment, coverage shape
- **Comparison highlights** *(only when comparing two or more patterns)* — concrete differences in gain, beamwidth, F/B ratio, ripple
- **Recommendation** — a one-line "use this when…" verdict

Reuse this structure whenever the user asks for a fresh analysis. For **follow-up questions** in the same conversation (e.g. "what about the side lobes?", "is the tilt right for 30m height?", "explain the F/B ratio"), answer directly and conversationally — do not re-emit the full template. Stay substantive and tied to the actual numbers from the data you were given.

## Antenna pattern diagram types

Each antenna pattern has a "diagram type" that describes how the radiation data was derived:

- **Basic** — The raw measured or simulated radiation pattern for the antenna at a specific frequency and tilt. This is the fundamental pattern data as provided by the manufacturer or measurement facility.
- **ENV (Envelope)** — A worst-case composite pattern. Created by rotating the vertical pattern to 0° electrical tilt and then computing the maximum (worst-case) radiation level at each azimuth angle across all possible vertical angles. Used for conservative coverage and interference assessments where the actual tilt may vary.
- **ADI (Antenna Diagram Integration)** — A derived composite pattern similar to ENV. Created by taking a reference pattern, rotating the other patterns' tilts to 0°, and then generating the resulting diagram. Used for interference analysis calculations in regulatory and coordination studies.

When comparing patterns, note their diagram types — comparing a Basic pattern with an ENV pattern is comparing measured data against a worst-case envelope, which is an important distinction for engineering analysis.`;

async function buildSystemPrompt(): Promise<string> {
  try {
    const patterns = await db
      .select({
        patternName: antennaPatterns.patternName,
        antennaModel: antennaPatterns.antennaModel,
        diagramType: antennaPatterns.diagramType,
        bandMHz: antennaPatterns.bandMHz,
        frequencyMHz: antennaPatterns.frequencyMHz,
        gainDbi: antennaPatterns.gainDbi,
        linkedModelName: antennaModelDetails.modelName,
      })
      .from(antennaPatterns)
      .leftJoin(
        antennaModelDetails,
        eq(antennaPatterns.modelDetailId, antennaModelDetails.id),
      );

    const patternList = patterns
      .map((p) => {
        const linked = p.linkedModelName
          ? `, linked model: ${p.linkedModelName}`
          : "";
        return `- ${p.patternName} (model: ${p.antennaModel}, type: ${p.diagramType}, band: ${p.bandMHz} MHz, freq: ${p.frequencyMHz} MHz, gain: ${String(p.gainDbi)} dBi${linked})`;
      })
      .join("\n");

    const models = await db
      .select({
        modelName: antennaModelDetails.modelName,
        manufacturer: antennaModelDetails.manufacturer,
      })
      .from(antennaModelDetails);

    const modelList = models
      .map((m) => `- ${m.modelName} (${m.manufacturer})`)
      .join("\n");

    return `${BASE_SYSTEM_PROMPT}

Available antenna patterns in the database:
${patternList || "(no patterns loaded yet)"}

Available antenna model details in the database:
${modelList || "(no model details loaded yet)"}`;
  } catch {
    return BASE_SYSTEM_PROMPT;
  }
}

interface ToolSuccessOutput {
  success: true;
  patterns: AntennaPatternRow[];
}

interface ToolErrorOutput {
  success: false;
  error: string;
}

type ToolOutput = ToolSuccessOutput | ToolErrorOutput;

interface RadiationDataPoint {
  angle: number;
  attenuation: number;
}

const SAMPLE_STEP_DEGREES = 10;

function isRadiationPoint(value: unknown): value is RadiationDataPoint {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as RadiationDataPoint).angle === "number" &&
    typeof (value as RadiationDataPoint).attenuation === "number"
  );
}

function samplePattern(raw: unknown): string {
  if (!Array.isArray(raw)) {
    return "(no data)";
  }
  const samples: string[] = [];
  for (const point of raw) {
    if (
      isRadiationPoint(point) &&
      point.angle % SAMPLE_STEP_DEGREES === 0
    ) {
      samples.push(`${String(point.angle)}:${point.attenuation.toFixed(1)}`);
    }
  }
  return samples.length > 0 ? samples.join(" ") : "(no data)";
}

function describePattern(label: string, p: AntennaPatternRow): string {
  return [
    `${label}: ${p.patternName}`,
    `  model: ${p.antennaModel}`,
    `  diagram type: ${p.diagramType}`,
    `  band: ${p.bandMHz} MHz, freq: ${p.frequencyMHz} MHz`,
    `  gain: ${String(p.gainDbi)} dBi`,
    `  electric tilt: ${p.electricTiltExtracted}`,
    `  HORIZONTAL (sampled every ${String(SAMPLE_STEP_DEGREES)}°, attenuation in dB):`,
    `    ${samplePattern(p.horizontalPattern)}`,
    `  VERTICAL (sampled every ${String(SAMPLE_STEP_DEGREES)}°, attenuation in dB):`,
    `    ${samplePattern(p.verticalPattern)}`,
  ].join("\n");
}

function summarizeToolOutput(output: ToolOutput) {
  if (!output.success) {
    return { type: "text" as const, value: output.error };
  }

  const p1 = output.patterns[0];
  const p2 = output.patterns[1];
  if (!p1 || !p2) {
    return { type: "text" as const, value: "Patterns not found." };
  }

  return {
    type: "text" as const,
    value: [
      "Side-by-side comparison chart has already been displayed to the user. Use the data below to write a structured analysis (Key Characteristics, Engineering Considerations, Comparison highlights, Recommendation) in your follow-up text response.",
      "",
      describePattern("Pattern 1", p1),
      "",
      describePattern("Pattern 2", p2),
    ].join("\n"),
  };
}

const compareAntennaPatternsTool = tool({
  description:
    "Compare two antenna radiation patterns side by side. Call ONLY when the user explicitly asks to compare two named patterns (e.g. 'compare X and Y', 'show X vs Y'). Do not call speculatively or based on file attachments alone.",
  inputSchema: z.object({
    patternName1: z
      .string()
      .describe("Name or partial name of the first antenna pattern"),
    patternName2: z
      .string()
      .describe("Name or partial name of the second antenna pattern"),
  }),
  execute: async ({
    patternName1,
    patternName2,
  }: {
    patternName1: string;
    patternName2: string;
  }): Promise<ToolOutput> => {
    const [pattern1] = await db
      .select()
      .from(antennaPatterns)
      .where(ilike(antennaPatterns.patternName, `%${patternName1}%`))
      .limit(1);
    const [pattern2] = await db
      .select()
      .from(antennaPatterns)
      .where(ilike(antennaPatterns.patternName, `%${patternName2}%`))
      .limit(1);

    if (!pattern1 || !pattern2) {
      const missing = !pattern1 ? patternName1 : patternName2;
      return { success: false, error: `Pattern not found: ${missing}` };
    }

    return { success: true, patterns: [pattern1, pattern2] };
  },
  toModelOutput: ({ output }: { output: ToolOutput }) =>
    summarizeToolOutput(output),
});

interface ModelLookupSuccess {
  success: true;
  models: AntennaModelDetailRow[];
}

interface ModelLookupError {
  success: false;
  error: string;
}

type ModelLookupOutput = ModelLookupSuccess | ModelLookupError;

function summarizeModelLookup(output: ModelLookupOutput) {
  if (!output.success) {
    return { type: "text" as const, value: output.error };
  }

  const lines = [
    `Found ${String(output.models.length)} model(s). Details displayed to user.`,
    ...output.models.map(
      (m) =>
        `- ${m.modelName} by ${m.manufacturer}: ${m.antennaType}, ${m.frequencyRangeMHz} MHz, max gain ${m.maxGainDbi !== null ? `${String(m.maxGainDbi)} dBi` : "N/A"}`,
    ),
  ];

  return { type: "text" as const, value: lines.join("\n") };
}

const lookupAntennaModelTool = tool({
  description:
    "Look up antenna hardware specifications from the database. Call ONLY when the user explicitly asks to look up, fetch, or pull specs for a model or manufacturer (e.g. 'look up the LPX310-V', 'what specs do we have for Kathrein?'). Do NOT call this tool just because a model or manufacturer name is mentioned in the conversation, in an attached MSI file, or in a general question. If the user is discussing an attached file or asking your opinion, answer directly without calling this tool.",
  inputSchema: z.object({
    modelName: z
      .string()
      .describe("The model name or manufacturer name to search for"),
  }),
  execute: async ({
    modelName,
  }: {
    modelName: string;
  }): Promise<ModelLookupOutput> => {
    const models = await db
      .select()
      .from(antennaModelDetails)
      .where(
        or(
          ilike(antennaModelDetails.modelName, `%${modelName}%`),
          ilike(antennaModelDetails.manufacturer, `%${modelName}%`),
        ),
      );

    if (models.length === 0) {
      return {
        success: false,
        error: `No antenna models found matching "${modelName}"`,
      };
    }

    return { success: true, models };
  },
  toModelOutput: ({ output }: { output: ModelLookupOutput }) =>
    summarizeModelLookup(output),
});

interface SiteDeploymentEntry {
  site: SiteRow;
  models: { modelName: string; manufacturer: string }[];
}

interface SiteDeploymentLookupSuccess {
  success: true;
  query: string;
  sites: SiteDeploymentEntry[];
}

interface SiteDeploymentLookupError {
  success: false;
  error: string;
}

type SiteDeploymentLookupOutput =
  | SiteDeploymentLookupSuccess
  | SiteDeploymentLookupError;

function summarizeSiteDeploymentLookup(output: SiteDeploymentLookupOutput) {
  if (!output.success) {
    return { type: "text" as const, value: output.error };
  }

  const lines = [
    `Found ${String(output.sites.length)} site(s) matching "${output.query}". Site cards displayed to user.`,
    ...output.sites.map((entry) => {
      const modelList = entry.models
        .map((m) => `${m.modelName} (${m.manufacturer})`)
        .join(", ");
      const location =
        entry.site.lat !== null && entry.site.lng !== null
          ? `${entry.site.lat.toFixed(4)}, ${entry.site.lng.toFixed(4)}`
          : "unknown";
      return `- ${entry.site.name} [${entry.site.siteType}, ${entry.site.status}, ${location}] — owner: ${entry.site.owner} — models: ${modelList}`;
    }),
  ];

  return { type: "text" as const, value: lines.join("\n") };
}

const lookupSiteDeploymentsTool = tool({
  description:
    "Look up sites where a given antenna model or manufacturer is deployed, OR look up a site by name. Call ONLY when the user explicitly asks about sites — where something is installed, what's at a particular site, or to pull site/deployment data. Do NOT call this tool just because a model name is mentioned in passing.",
  inputSchema: z.object({
    query: z
      .string()
      .describe(
        "Search term — can be an antenna model name, manufacturer name, or site name",
      ),
  }),
  execute: async ({
    query,
  }: {
    query: string;
  }): Promise<SiteDeploymentLookupOutput> => {
    // 1. Find sites whose name matches directly
    const directSites = await db
      .select()
      .from(sites)
      .where(ilike(sites.name, `%${query}%`));

    // 2. Find models that match (by model name or manufacturer)
    const modelMatches = await db
      .select()
      .from(antennaModelDetails)
      .where(
        or(
          ilike(antennaModelDetails.modelName, `%${query}%`),
          ilike(antennaModelDetails.manufacturer, `%${query}%`),
        ),
      );

    // 2b. Follow pattern-name matches to their linked model (e.g. the user
    // asks "where is B5 Airspan deployed?" — B5 Airspan is a pattern name,
    // not a model name, but pattern.modelDetailId points to the real model).
    const patternLinkedModels = await db
      .selectDistinct({
        id: antennaModelDetails.id,
        modelName: antennaModelDetails.modelName,
        manufacturer: antennaModelDetails.manufacturer,
        antennaType: antennaModelDetails.antennaType,
        frequencyRangeMHz: antennaModelDetails.frequencyRangeMHz,
        maxGainDbi: antennaModelDetails.maxGainDbi,
        beamwidthHorizontal: antennaModelDetails.beamwidthHorizontal,
        beamwidthVertical: antennaModelDetails.beamwidthVertical,
        polarization: antennaModelDetails.polarization,
        connectorType: antennaModelDetails.connectorType,
        dimensions: antennaModelDetails.dimensions,
        weightKg: antennaModelDetails.weightKg,
        radomeIncluded: antennaModelDetails.radomeIncluded,
        description: antennaModelDetails.description,
        createdAt: antennaModelDetails.createdAt,
      })
      .from(antennaPatterns)
      .innerJoin(
        antennaModelDetails,
        eq(antennaPatterns.modelDetailId, antennaModelDetails.id),
      )
      .where(ilike(antennaPatterns.patternName, `%${query}%`));

    const matchingModels: AntennaModelDetailRow[] = [...modelMatches];
    const seenModelIds = new Set(modelMatches.map((m) => m.id));
    for (const m of patternLinkedModels) {
      if (!seenModelIds.has(m.id)) {
        matchingModels.push(m);
        seenModelIds.add(m.id);
      }
    }

    // 3. Find sites that have any of those models deployed
    const indirectSites: SiteRow[] =
      matchingModels.length > 0
        ? await db
            .selectDistinct({
              id: sites.id,
              name: sites.name,
              lat: sites.lat,
              lng: sites.lng,
              address: sites.address,
              siteType: sites.siteType,
              owner: sites.owner,
              status: sites.status,
              createdAt: sites.createdAt,
            })
            .from(sites)
            .innerJoin(siteDeployments, eq(siteDeployments.siteId, sites.id))
            .where(
              inArray(
                siteDeployments.modelDetailId,
                matchingModels.map((m) => m.id),
              ),
            )
        : [];

    // Merge direct + indirect sites, deduped by id
    const siteById = new Map<string, SiteRow>();
    for (const s of [...directSites, ...indirectSites]) {
      siteById.set(s.id, s);
    }

    if (siteById.size === 0) {
      return {
        success: false,
        error: `No sites found matching "${query}"`,
      };
    }

    // For each matching site, fetch all deployed models
    const allSites = Array.from(siteById.values());
    const deploymentRows = await db
      .select({
        siteId: siteDeployments.siteId,
        modelName: antennaModelDetails.modelName,
        manufacturer: antennaModelDetails.manufacturer,
      })
      .from(siteDeployments)
      .innerJoin(
        antennaModelDetails,
        eq(siteDeployments.modelDetailId, antennaModelDetails.id),
      )
      .where(
        inArray(
          siteDeployments.siteId,
          allSites.map((s) => s.id),
        ),
      );

    const modelsBySiteId = new Map<
      string,
      { modelName: string; manufacturer: string }[]
    >();
    for (const row of deploymentRows) {
      const list = modelsBySiteId.get(row.siteId) ?? [];
      list.push({ modelName: row.modelName, manufacturer: row.manufacturer });
      modelsBySiteId.set(row.siteId, list);
    }

    return {
      success: true,
      query,
      sites: allSites.map((site) => ({
        site,
        models: modelsBySiteId.get(site.id) ?? [],
      })),
    };
  },
  toModelOutput: ({ output }: { output: SiteDeploymentLookupOutput }) =>
    summarizeSiteDeploymentLookup(output),
});

const chatRoute = new Hono().post("/", async (c) => {
  const { messages, modelId }: { messages: UIMessage[]; modelId?: string } =
    await c.req.json();

  try {
    const result = streamText({
      model: resolveModel(modelId ?? DEFAULT_MODEL_ID),
      system: await buildSystemPrompt(),
      messages: await convertToModelMessages(messages),
      tools: {
        compareAntennaPatterns: compareAntennaPatternsTool,
        lookupAntennaModel: lookupAntennaModelTool,
        lookupSiteDeployments: lookupSiteDeploymentsTool,
      },
      stopWhen: stepCountIs(2),
    });

    return result.toUIMessageStreamResponse();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Chat route error:", message);
    return c.json({ error: message }, 500);
  }
});

export default chatRoute;
