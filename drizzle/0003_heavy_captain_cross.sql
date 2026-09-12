CREATE TABLE `game_progress` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`patient_email` text NOT NULL,
	`activity` text NOT NULL,
	`level` integer DEFAULT 1 NOT NULL,
	`best_score` integer DEFAULT 0 NOT NULL,
	`plays` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_game_progress_patient_activity` ON `game_progress` (`patient_email`,`activity`);