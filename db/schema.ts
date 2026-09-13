import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const profiles = sqliteTable("profiles", {
  email: text("email").primaryKey(), displayName: text("display_name").notNull(),
  role: text("role", { enum: ["patient", "caregiver", "doctor"] }).notNull().default("patient"),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  patientCode: text("patient_code").notNull().unique(), linkedPatientEmail: text("linked_patient_email"),
  consentAccepted: integer("consent_accepted", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
});

export const patientDetails = sqliteTable("patient_details", {
  patientEmail: text("patient_email").primaryKey(),
  dateOfBirth: text("date_of_birth").notNull().default(""),
  gender: text("gender").notNull().default(""),
  heightCm: integer("height_cm"),
  weightKg: integer("weight_kg"),
  bloodGroup: text("blood_group").notNull().default(""),
  homeAddress: text("home_address").notNull().default(""),
  caregiverName: text("caregiver_name").notNull().default(""),
  caregiverPhone: text("caregiver_phone").notNull().default(""),
  emergencyContactName: text("emergency_contact_name").notNull().default(""),
  emergencyContactPhone: text("emergency_contact_phone").notNull().default(""),
  doctorName: text("doctor_name").notNull().default(""),
  doctorPhone: text("doctor_phone").notNull().default(""),
  clinicName: text("clinic_name").notNull().default(""),
  lastAppointment: text("last_appointment").notNull().default(""),
  nextAppointment: text("next_appointment").notNull().default(""),
  medications: text("medications").notNull().default(""),
  allergies: text("allergies").notNull().default(""),
  medicalConditions: text("medical_conditions").notNull().default(""),
  accessibilityNeeds: text("accessibility_needs").notNull().default(""),
  emergencyInstructions: text("emergency_instructions").notNull().default(""),
  favoriteActivities: text("favorite_activities").notNull().default(""),
  favoriteFood: text("favorite_food").notNull().default(""),
  favoriteMusic: text("favorite_music").notNull().default(""),
  dailyRoutine: text("daily_routine").notNull().default(""),
  comfortNotes: text("comfort_notes").notNull().default(""),
  distressTriggers: text("distress_triggers").notNull().default(""),
  caregiverNotes: text("caregiver_notes").notNull().default(""),
  helpInstructions: text("help_instructions").notNull().default(""),
  callmebotApiKey: text("callmebot_api_key").notNull().default(""),
  profilePhotoKey: text("profile_photo_key"),
  profilePhotoContentType: text("profile_photo_content_type"),
  updatedAt: text("updated_at").notNull(),
  updatedBy: text("updated_by").notNull(),
});

export const reminders = sqliteTable("reminders", {
  id: integer("id").primaryKey({ autoIncrement: true }), patientEmail: text("patient_email").notNull(),
  title: text("title").notNull(), note: text("note").notNull().default(""), dueAt: text("due_at").notNull(),
  type: text("type").notNull().default("general"), completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by").notNull(), createdAt: text("created_at").notNull(),
}, (table) => [index("idx_reminders_patient_due").on(table.patientEmail, table.dueAt)]);

export const activitySessions = sqliteTable("activity_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }), patientEmail: text("patient_email").notNull(),
  activity: text("activity").notNull(), score: integer("score").notNull(), level: integer("level").notNull().default(1),
  durationSeconds: integer("duration_seconds").notNull().default(0), completedAt: text("completed_at").notNull(),
}, (table) => [index("idx_sessions_patient_completed").on(table.patientEmail, table.completedAt)]);

export const gameProgress = sqliteTable("game_progress", {
  id: integer("id").primaryKey({ autoIncrement: true }), patientEmail: text("patient_email").notNull(), activity: text("activity").notNull(),
  level: integer("level").notNull().default(1), bestScore: integer("best_score").notNull().default(0),
  plays: integer("plays").notNull().default(0), updatedAt: text("updated_at").notNull(),
}, (table) => [uniqueIndex("idx_game_progress_patient_activity").on(table.patientEmail, table.activity)]);

export const memoryItems = sqliteTable("memory_items", {
  id: integer("id").primaryKey({ autoIncrement: true }), patientEmail: text("patient_email").notNull(),
  kind: text("kind", { enum: ["photo", "voice"] }).notNull(), title: text("title").notNull(),
  description: text("description").notNull().default(""), happenedOn: text("happened_on"),
  familyMember: text("family_member").notNull().default(""), objectKey: text("object_key").notNull().unique(),
  contentType: text("content_type").notNull(), createdAt: text("created_at").notNull(),
}, (table) => [index("idx_memory_patient_created").on(table.patientEmail, table.createdAt)]);

export const familyMembers = sqliteTable("family_members", {
  id: integer("id").primaryKey({ autoIncrement: true }), patientEmail: text("patient_email").notNull(),
  name: text("name").notNull(), relationship: text("relationship").notNull(), notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
}, (table) => [index("idx_family_patient").on(table.patientEmail)]);

export const doctorProfiles = sqliteTable("doctor_profiles", {
  doctorEmail: text("doctor_email").primaryKey(),
  registrationNumber: text("registration_number").notNull().default(""),
  hprId: text("hpr_id").notNull().default(""),
  specialty: text("specialty").notNull().default("General medicine"),
  clinicName: text("clinic_name").notNull().default(""),
  city: text("city").notNull().default(""),
  state: text("state").notNull().default(""),
  phone: text("phone").notNull().default(""),
  bio: text("bio").notNull().default(""),
  verificationStatus: text("verification_status").notNull().default("pending"),
  doctorCode: text("doctor_code").notNull().unique(),
  updatedAt: text("updated_at").notNull(),
});

export const doctorPatientLinks = sqliteTable("doctor_patient_links", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  doctorEmail: text("doctor_email").notNull(),
  patientEmail: text("patient_email").notNull(),
  caregiverEmail: text("caregiver_email").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull(),
}, (table) => [uniqueIndex("idx_doctor_patient_unique").on(table.doctorEmail, table.patientEmail)]);

export const appointments = sqliteTable("appointments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  doctorEmail: text("doctor_email").notNull(),
  patientEmail: text("patient_email").notNull(),
  caregiverEmail: text("caregiver_email").notNull(),
  startsAt: text("starts_at").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  mode: text("mode").notNull().default("video"),
  status: text("status").notNull().default("scheduled"),
  reason: text("reason").notNull().default(""),
  meetingRoom: text("meeting_room").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (table) => [
  index("idx_appointments_patient_start").on(table.patientEmail, table.startsAt),
  index("idx_appointments_doctor_start").on(table.doctorEmail, table.startsAt),
]);

export const safetyZones = sqliteTable("safety_zones", {
  patientEmail: text("patient_email").primaryKey(),
  caregiverEmail: text("caregiver_email").notNull(),
  label: text("label").notNull().default("Home safety zone"),
  centerLat: real("center_lat").notNull(),
  centerLng: real("center_lng").notNull(),
  radiusMeters: integer("radius_meters").notNull().default(300),
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
  patientConsentAt: text("patient_consent_at"),
  updatedAt: text("updated_at").notNull(),
});

export const patientLocations = sqliteTable("patient_locations", {
  patientEmail: text("patient_email").primaryKey(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  accuracyMeters: real("accuracy_meters").notNull(),
  insideZone: integer("inside_zone", { mode: "boolean" }).notNull().default(true),
  outsideStreak: integer("outside_streak").notNull().default(0),
  outsideSince: text("outside_since"),
  recordedAt: text("recorded_at").notNull(),
});

export const safetyAlerts = sqliteTable("safety_alerts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientEmail: text("patient_email").notNull(),
  caregiverEmail: text("caregiver_email").notNull(),
  kind: text("kind").notNull(),
  message: text("message").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  createdAt: text("created_at").notNull(),
  acknowledgedAt: text("acknowledged_at"),
}, (table) => [index("idx_safety_alerts_caregiver_created").on(table.caregiverEmail, table.createdAt)]);
