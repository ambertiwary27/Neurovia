CREATE TABLE `doctor_profiles` (
  `doctor_email` text PRIMARY KEY NOT NULL,
  `registration_number` text DEFAULT '' NOT NULL,
  `hpr_id` text DEFAULT '' NOT NULL,
  `specialty` text DEFAULT 'General medicine' NOT NULL,
  `clinic_name` text DEFAULT '' NOT NULL,
  `city` text DEFAULT '' NOT NULL,
  `state` text DEFAULT '' NOT NULL,
  `phone` text DEFAULT '' NOT NULL,
  `bio` text DEFAULT '' NOT NULL,
  `verification_status` text DEFAULT 'pending' NOT NULL,
  `doctor_code` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_doctor_profiles_code` ON `doctor_profiles` (`doctor_code`);
--> statement-breakpoint
CREATE INDEX `idx_doctor_profiles_location` ON `doctor_profiles` (`state`,`city`,`specialty`);
--> statement-breakpoint
CREATE TABLE `doctor_patient_links` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `doctor_email` text NOT NULL,
  `patient_email` text NOT NULL,
  `caregiver_email` text NOT NULL,
  `status` text DEFAULT 'active' NOT NULL,
  `created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_doctor_patient_unique` ON `doctor_patient_links` (`doctor_email`,`patient_email`);
--> statement-breakpoint
CREATE INDEX `idx_doctor_patient_caregiver` ON `doctor_patient_links` (`caregiver_email`,`patient_email`);
--> statement-breakpoint
CREATE TABLE `appointments` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `doctor_email` text NOT NULL,
  `patient_email` text NOT NULL,
  `caregiver_email` text NOT NULL,
  `starts_at` text NOT NULL,
  `duration_minutes` integer DEFAULT 30 NOT NULL,
  `mode` text DEFAULT 'video' NOT NULL,
  `status` text DEFAULT 'scheduled' NOT NULL,
  `reason` text DEFAULT '' NOT NULL,
  `meeting_room` text NOT NULL,
  `created_by` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_appointments_patient_start` ON `appointments` (`patient_email`,`starts_at`);
--> statement-breakpoint
CREATE INDEX `idx_appointments_doctor_start` ON `appointments` (`doctor_email`,`starts_at`);
--> statement-breakpoint
CREATE TABLE `safety_zones` (
  `patient_email` text PRIMARY KEY NOT NULL,
  `caregiver_email` text NOT NULL,
  `label` text DEFAULT 'Home safety zone' NOT NULL,
  `center_lat` real NOT NULL,
  `center_lng` real NOT NULL,
  `radius_meters` integer DEFAULT 300 NOT NULL,
  `enabled` integer DEFAULT 0 NOT NULL,
  `patient_consent_at` text,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `patient_locations` (
  `patient_email` text PRIMARY KEY NOT NULL,
  `latitude` real NOT NULL,
  `longitude` real NOT NULL,
  `accuracy_meters` real NOT NULL,
  `inside_zone` integer DEFAULT 1 NOT NULL,
  `recorded_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `safety_alerts` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `patient_email` text NOT NULL,
  `caregiver_email` text NOT NULL,
  `kind` text NOT NULL,
  `message` text NOT NULL,
  `latitude` real NOT NULL,
  `longitude` real NOT NULL,
  `created_at` text NOT NULL,
  `acknowledged_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_safety_alerts_caregiver_created` ON `safety_alerts` (`caregiver_email`,`created_at`);
--> statement-breakpoint
PRAGMA optimize;
