import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db/index";
import { antennaPatterns } from "../db/schema";

interface AntennaPatternInput {
  hidden?: boolean;
  creationDate?: string;
  patternName: string;
  diagramType: string;
  antennaModel?: string;
  bandMHz?: string;
  frequencyMHz?: string;
  gainDbi: number;
  electricTiltExtracted?: string;
  electricTiltCalc?: string;
  patternCreator?: string;
  originalFileName?: string;
  channelType?: string;
  version?: string;
  comments?: string;
  horizontalPattern?: { angle: number; attenuation: number }[] | null;
  verticalPattern?: { angle: number; attenuation: number }[] | null;
}

const antennaPatternRoute = new Hono()
  .get("/", async (c) => {
    const allPatterns = await db.select().from(antennaPatterns);
    return c.json({ patterns: allPatterns });
  })
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    const [pattern] = await db
      .select()
      .from(antennaPatterns)
      .where(eq(antennaPatterns.id, id));

    if (!pattern) {
      return c.json({ error: "Antenna pattern not found" }, 404);
    }

    return c.json({ pattern });
  })
  .post("/", async (c) => {
    const body = await c.req.json<
      AntennaPatternInput | AntennaPatternInput[]
    >();
    const inputs = Array.isArray(body) ? body : [body];

    const inserted = await db
      .insert(antennaPatterns)
      .values(
        inputs.map((p) => ({
          hidden: p.hidden ?? false,
          creationDate: p.creationDate ? new Date(p.creationDate) : new Date(),
          patternName: p.patternName,
          diagramType: p.diagramType,
          antennaModel: p.antennaModel ?? "",
          bandMHz: p.bandMHz ?? "",
          frequencyMHz: p.frequencyMHz ?? "",
          gainDbi: p.gainDbi,
          electricTiltExtracted: p.electricTiltExtracted ?? "",
          electricTiltCalc: p.electricTiltCalc ?? "",
          patternCreator: p.patternCreator ?? "",
          originalFileName: p.originalFileName ?? "",
          channelType: p.channelType ?? "",
          version: p.version ?? "",
          comments: p.comments ?? "",
          horizontalPattern: p.horizontalPattern ?? null,
          verticalPattern: p.verticalPattern ?? null,
        })),
      )
      .returning();

    return c.json({ patterns: inserted }, 201);
  });

export default antennaPatternRoute;
