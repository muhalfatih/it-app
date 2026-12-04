ALTER TABLE "service_request_staff" ADD COLUMN "slot" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Data lama: tiap kebutuhan dihitung sebagai satu SDM.
UPDATE "service_request_staff" SET "slot" = "position";
