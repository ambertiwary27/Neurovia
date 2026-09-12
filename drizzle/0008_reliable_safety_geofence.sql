ALTER TABLE `patient_locations` ADD `outside_streak` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `patient_locations` ADD `outside_since` text;
--> statement-breakpoint
PRAGMA optimize;
