import {
  boolean,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export const antennaModelDetails = pgTable("antenna_model_details", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  modelName: text("model_name").notNull(),
  manufacturer: text("manufacturer").notNull().default(""),
  antennaType: text("antenna_type").notNull().default(""),
  frequencyRangeMHz: text("frequency_range_mhz").notNull().default(""),
  maxGainDbi: real("max_gain_dbi"),
  beamwidthHorizontal: real("beamwidth_horizontal"),
  beamwidthVertical: real("beamwidth_vertical"),
  polarization: text("polarization").notNull().default(""),
  connectorType: text("connector_type").notNull().default(""),
  dimensions: text("dimensions").notNull().default(""),
  weightKg: real("weight_kg"),
  radomeIncluded: boolean("radome_included").notNull().default(false),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type AntennaModelDetailRow = typeof antennaModelDetails.$inferSelect;
export type NewAntennaModelDetail = typeof antennaModelDetails.$inferInsert;

export const antennaPatterns = pgTable("antenna_patterns", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  hidden: boolean("hidden").notNull().default(false),
  creationDate: timestamp("creation_date", { withTimezone: true })
    .notNull()
    .defaultNow(),
  patternName: text("pattern_name").notNull(),
  diagramType: text("diagram_type").notNull(),
  antennaModel: text("antenna_model").notNull().default(""),
  bandMHz: text("band_mhz").notNull().default(""),
  frequencyMHz: text("frequency_mhz").notNull().default(""),
  gainDbi: real("gain_dbi").notNull(),
  electricTiltExtracted: text("electric_tilt_extracted").notNull().default(""),
  electricTiltCalc: text("electric_tilt_calc").notNull().default(""),
  patternCreator: text("pattern_creator").notNull().default(""),
  originalFileName: text("original_file_name").notNull().default(""),
  channelType: text("channel_type").notNull().default(""),
  version: text("version").notNull().default(""),
  comments: text("comments").notNull().default(""),
  modelDetailId: text("model_detail_id").references(
    () => antennaModelDetails.id,
  ),
  horizontalPattern: jsonb("horizontal_pattern"),
  verticalPattern: jsonb("vertical_pattern"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type AntennaPatternRow = typeof antennaPatterns.$inferSelect;
export type NewAntennaPattern = typeof antennaPatterns.$inferInsert;

export const sites = pgTable("sites", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  lat: real("lat"),
  lng: real("lng"),
  address: text("address").notNull().default(""),
  siteType: text("site_type").notNull().default(""),
  owner: text("owner").notNull().default(""),
  status: text("status").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SiteRow = typeof sites.$inferSelect;
export type NewSite = typeof sites.$inferInsert;

export const siteDeployments = pgTable("site_deployments", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  siteId: text("site_id")
    .notNull()
    .references(() => sites.id),
  modelDetailId: text("model_detail_id")
    .notNull()
    .references(() => antennaModelDetails.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SiteDeploymentRow = typeof siteDeployments.$inferSelect;
export type NewSiteDeployment = typeof siteDeployments.$inferInsert;
