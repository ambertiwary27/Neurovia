CREATE TABLE `activity_sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_email` text NOT NULL,
	`activity` text NOT NULL,
	`score` integer NOT NULL,
	`level` integer DEFAULT 1 NOT NULL,
	`duration_seconds` integer DEFAULT 0 NOT NULL,
	`completed_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`email` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`role` text DEFAULT 'patient' NOT NULL,
	`preferred_language` text DEFAULT 'en' NOT NULL,
	`patient_code` text NOT NULL,
	`linked_patient_email` text,
	`consent_accepted` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_patient_code_unique` ON `profiles` (`patient_code`);--> statement-breakpoint
CREATE TABLE `reminders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_email` text NOT NULL,
	`title` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`due_at` text NOT NULL,
	`type` text DEFAULT 'general' NOT NULL,
	`completed` integer DEFAULT false NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL
);
