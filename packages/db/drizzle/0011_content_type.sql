CREATE TABLE "content_type" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "planner_entry" ADD COLUMN "content_type_id" integer;--> statement-breakpoint
ALTER TABLE "service_request" ADD COLUMN "content_type_id" integer;--> statement-breakpoint
ALTER TABLE "service_request" ADD COLUMN "content_type_other" text;--> statement-breakpoint
CREATE UNIQUE INDEX "content_type_name_lower_idx" ON "content_type" USING btree (lower("name"));--> statement-breakpoint
ALTER TABLE "planner_entry" ADD CONSTRAINT "planner_entry_content_type_id_content_type_id_fk" FOREIGN KEY ("content_type_id") REFERENCES "public"."content_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_content_type_id_content_type_id_fk" FOREIGN KEY ("content_type_id") REFERENCES "public"."content_type"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "planner_entry_content_type_idx" ON "planner_entry" USING btree ("content_type_id");--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_content_type_check" CHECK ("service_request"."content_type_id" is null or "service_request"."content_type_other" is null);--> statement-breakpoint
-- Jenis awal; bisa diubah di Setting → Jenis konten.
INSERT INTO "content_type" ("name") VALUES ('Testimoni'), ('Prestasi'), ('Berita Kegiatan');