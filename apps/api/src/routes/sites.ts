import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db/index";
import {
  antennaModelDetails,
  siteDeployments,
  sites,
  type AntennaModelDetailRow,
  type SiteRow,
} from "../db/schema";

interface SiteWithModels {
  site: SiteRow;
  models: AntennaModelDetailRow[];
}

const sitesRoute = new Hono()
  .get("/", async (c) => {
    const allSites = await db.select().from(sites);
    return c.json({ sites: allSites });
  })
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    const [site] = await db.select().from(sites).where(eq(sites.id, id));

    if (!site) {
      return c.json({ error: "Site not found" }, 404);
    }

    const deployedRows = await db
      .select({
        model: antennaModelDetails,
      })
      .from(siteDeployments)
      .innerJoin(
        antennaModelDetails,
        eq(siteDeployments.modelDetailId, antennaModelDetails.id),
      )
      .where(eq(siteDeployments.siteId, id));

    const result: SiteWithModels = {
      site,
      models: deployedRows.map((r) => r.model),
    };

    return c.json({ result });
  });

export default sitesRoute;
