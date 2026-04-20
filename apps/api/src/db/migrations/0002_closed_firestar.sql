CREATE TABLE "antenna_model_details" (
	"id" text PRIMARY KEY NOT NULL,
	"model_name" text NOT NULL,
	"manufacturer" text DEFAULT '' NOT NULL,
	"antenna_type" text DEFAULT '' NOT NULL,
	"frequency_range_mhz" text DEFAULT '' NOT NULL,
	"max_gain_dbi" real,
	"beamwidth_horizontal" real,
	"beamwidth_vertical" real,
	"polarization" text DEFAULT '' NOT NULL,
	"connector_type" text DEFAULT '' NOT NULL,
	"dimensions" text DEFAULT '' NOT NULL,
	"weight_kg" real,
	"radome_included" boolean DEFAULT false NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "antenna_patterns" ADD COLUMN "model_detail_id" text;--> statement-breakpoint
ALTER TABLE "antenna_patterns" ADD CONSTRAINT "antenna_patterns_model_detail_id_antenna_model_details_id_fk" FOREIGN KEY ("model_detail_id") REFERENCES "public"."antenna_model_details"("id") ON DELETE no action ON UPDATE no action;