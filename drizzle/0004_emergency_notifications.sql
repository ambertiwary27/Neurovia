CREATE TABLE `care_notifications` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `caregiver_email` text NOT NULL,
  `patient_email` text NOT NULL,
  `kind` text NOT NULL,
  `message` text NOT NULL,
  `created_at` text NOT NULL,
  `read_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_care_notifications_caregiver` ON `care_notifications` (`caregiver_email`,`created_at`);
