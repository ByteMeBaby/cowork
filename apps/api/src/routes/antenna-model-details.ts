import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db/index";
import { antennaModelDetails } from "../db/schema";

interface AntennaModelDetailInput {
  modelName: string;
  manufacturer?: string;
  antennaType?: string;
  frequencyRangeMHz?: string;
  maxGainDbi?: number | null;
  beamwidthHorizontal?: number | null;
  beamwidthVertical?: number | null;
  polarization?: string;
  connectorType?: string;
  dimensions?: string;
  weightKg?: number | null;
  radomeIncluded?: boolean;
  description?: string;
}

const antennaModelDetailRoute = new Hono()
  .get("/", async (c) => {
    const allDetails = await db.select().from(antennaModelDetails);
    return c.json({ modelDetails: allDetails });
  })
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    const [detail] = await db
      .select()
      .from(antennaModelDetails)
      .where(eq(antennaModelDetails.id, id));

    if (!detail) {
      return c.json({ error: "Antenna model detail not found" }, 404);
    }

    return c.json({ modelDetail: detail });
  })
  .post("/", async (c) => {
    const body = await c.req.json<
      AntennaModelDetailInput | AntennaModelDetailInput[]
    >();
    const inputs = Array.isArray(body) ? body : [body];

    const inserted = await db
      .insert(antennaModelDetails)
      .values(
        inputs.map((d) => ({
          modelName: d.modelName,
          manufacturer: d.manufacturer ?? "",
          antennaType: d.antennaType ?? "",
          frequencyRangeMHz: d.frequencyRangeMHz ?? "",
          maxGainDbi: d.maxGainDbi ?? null,
          beamwidthHorizontal: d.beamwidthHorizontal ?? null,
          beamwidthVertical: d.beamwidthVertical ?? null,
          polarization: d.polarization ?? "",
          connectorType: d.connectorType ?? "",
          dimensions: d.dimensions ?? "",
          weightKg: d.weightKg ?? null,
          radomeIncluded: d.radomeIncluded ?? false,
          description: d.description ?? "",
        })),
      )
      .returning();

    return c.json({ modelDetails: inserted }, 201);
  });

export default antennaModelDetailRoute;
