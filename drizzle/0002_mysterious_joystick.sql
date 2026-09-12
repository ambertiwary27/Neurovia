CREATE TABLE `family_members` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_email` text NOT NULL,
	`name` text NOT NULL,
	`relationship` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_family_patient` ON `family_members` (`patient_email`);--> statement-breakpoint
CREATE TABLE `memory_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_email` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`happened_on` text,
	`family_member` text DEFAULT '' NOT NULL,
	`object_key` text NOT NULL,
	`content_type` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `memory_items_object_key_unique` ON `memory_items` (`object_key`);--> statement-breakpoint
CREATE INDEX `idx_memory_patient_created` ON `memory_items` (`patient_email`,`created_at`);