import { z } from "zod";

/**
 * Neurovia Centralized Input Validation Engine
 *
 * Enforces strict schemas (type, length, format) across all API endpoints and actions.
 * Rejecting invalid inputs immediately with 400 Bad Request, rather than silently
 * sanitizing, coercing, or escaping.
 */

// ==========================================
// 1. Core Primitives & Formats
// ==========================================

export const emailSchema = z
  .string({ required_error: "Email is required", invalid_type_error: "Email must be a string" })
  .trim()
  .min(3, "Email must be at least 3 characters")
  .max(255, "Email cannot exceed 255 characters")
  .email("Invalid email address format");

export const passwordSchema = z
  .string({ required_error: "Password is required", invalid_type_error: "Password must be a string" })
  .min(8, "Password must be at least 8 characters long")
  .max(128, "Password cannot exceed 128 characters");

export const dateStringSchema = z
  .string({ required_error: "Date is required", invalid_type_error: "Date must be a string" })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((dateStr) => {
    const [year, month, day] = dateStr.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    return (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    );
  }, "Invalid calendar date");

export const phoneSchema = z
  .string({ required_error: "Phone number is required", invalid_type_error: "Phone must be a string" })
  .trim()
  .min(7, "Phone number must have at least 7 digits")
  .max(30, "Phone number cannot exceed 30 characters")
  .regex(/^[+]?[0-9\s\-()]{7,30}$/, "Invalid phone number format");

export const latitudeSchema = z
  .number({ required_error: "Latitude is required", invalid_type_error: "Latitude must be a number" })
  .min(-90, "Latitude must be between -90 and 90")
  .max(90, "Latitude must be between -90 and 90");

export const longitudeSchema = z
  .number({ required_error: "Longitude is required", invalid_type_error: "Longitude must be a number" })
  .min(-180, "Longitude must be between -180 and 180")
  .max(180, "Longitude must be between -180 and 180");

export const SUPPORTED_LANGUAGES = [
  "en",
  "hi",
  "as",
  "bn",
  "kha",
  "mni",
  "nag",
  "ta",
  "mr",
] as const;

export const languageSchema = z.enum(SUPPORTED_LANGUAGES, {
  errorMap: () => ({
    message: `Language must be one of: ${SUPPORTED_LANGUAGES.join(", ")}`,
  }),
});

export const planTierSchema = z.enum(["normal", "lite", "pro"], {
  errorMap: () => ({ message: "Plan tier must be one of: normal, lite, pro" }),
});

export const billingIntervalSchema = z.enum(["monthly", "yearly"], {
  errorMap: () => ({ message: "Billing interval must be 'monthly' or 'yearly'" }),
});

// ==========================================
// 2. Authentication Schemas
// ==========================================

export const loginInputSchema = z
  .object({
    email: emailSchema,
    password: z
      .string({ required_error: "Password is required", invalid_type_error: "Password must be a string" })
      .min(1, "Password is required")
      .max(128, "Password cannot exceed 128 characters"),
  })
  .strict({ message: "Unknown fields detected in login payload" });

export const signupInputSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    name: z
      .string({ invalid_type_error: "Name must be a string" })
      .trim()
      .max(100, "Name cannot exceed 100 characters")
      .optional(),
    portal: z.enum(["care", "doctor"]).optional().default("care"),
  })
  .strict({ message: "Unknown fields detected in signup payload" });

export const resetPasswordInputSchema = z
  .object({
    email: emailSchema,
  })
  .strict({ message: "Unknown fields detected in password recovery payload" });

// ==========================================
// 3. Subscription Schemas
// ==========================================

export const createOrderInputSchema = z
  .object({
    planId: planTierSchema,
    interval: billingIntervalSchema.optional().default("monthly"),
  })
  .strict({ message: "Unknown fields detected in order creation payload" });

export const verifyPaymentInputSchema = z
  .object({
    razorpay_order_id: z
      .string({ required_error: "Order ID is required" })
      .trim()
      .min(5, "Order ID is too short")
      .max(100, "Order ID is too long")
      .regex(/^(order_[a-zA-Z0-9]+|order_sim_[a-zA-Z0-9_]+)$/, "Invalid Razorpay order ID format"),
    razorpay_payment_id: z
      .string({ required_error: "Payment ID is required" })
      .trim()
      .min(5, "Payment ID is too short")
      .max(100, "Payment ID is too long")
      .regex(/^(pay_[a-zA-Z0-9]+|pay_sim_[a-zA-Z0-9_]+)$/, "Invalid Razorpay payment ID format"),
    razorpay_signature: z
      .string()
      .trim()
      .min(10, "Signature is too short")
      .max(256, "Signature is too long")
      .optional(),
    planId: planTierSchema,
    interval: billingIntervalSchema.optional().default("monthly"),
  })
  .strict({ message: "Unknown fields detected in payment verification payload" });

// ==========================================
// 4. Assistant & SLM Schemas
// ==========================================

export const assistantInputSchema = z
  .object({
    question: z
      .string({ required_error: "Question is required", invalid_type_error: "Question must be a string" })
      .trim()
      .min(1, "Question cannot be empty")
      .max(800, "Question cannot exceed 800 characters"),
    language: languageSchema.optional().default("en"),
  })
  .strict({ message: "Unknown fields detected in assistant payload" });

// ==========================================
// 5. Daily Activity Input Schema
// ==========================================

export const sleepQualitySchema = z.enum(["Very Poor", "Poor", "Average", "Good", "Very Good"], {
  errorMap: () => ({ message: "Sleep quality must be: Very Poor, Poor, Average, Good, or Very Good" }),
});

export const medicationStatusSchema = z.enum(["Taken", "Partially Taken", "Missed", "Not Applicable"], {
  errorMap: () => ({ message: "Medication status must be: Taken, Partially Taken, Missed, or Not Applicable" }),
});

export const physicalActivityLevelSchema = z.enum(["None", "Low", "Moderate", "High"], {
  errorMap: () => ({ message: "Physical activity must be: None, Low, Moderate, or High" }),
});

export const routineCompletionSchema = z.enum(["Not Completed", "Partially Completed", "Mostly Completed", "Completed"], {
  errorMap: () => ({ message: "Routine completion must be: Not Completed, Partially Completed, Mostly Completed, or Completed" }),
});

export const dailyActivitySchema = z
  .object({
    patient_email: z.string().trim().max(255).optional(),
    caregiver_email: z.string().trim().max(255).optional(),
    activity_date: dateStringSchema,
    sleep_quality: sleepQualitySchema,
    sleep_duration_hours: z
      .number({ required_error: "Sleep duration is required", invalid_type_error: "Sleep duration must be a number" })
      .min(0, "Sleep duration cannot be negative")
      .max(24, "Sleep duration cannot exceed 24 hours"),
    medication_status: medicationStatusSchema,
    physical_activity_level: physicalActivityLevelSchema,
    routine_completion: routineCompletionSchema,
    mood: z
      .string()
      .trim()
      .min(1, "Mood cannot be empty")
      .max(50, "Mood cannot exceed 50 characters")
      .optional()
      .default("Calm"),
    social_interaction: z
      .string()
      .trim()
      .min(1, "Social interaction cannot be empty")
      .max(50, "Social interaction cannot exceed 50 characters")
      .optional()
      .default("Normal"),
    appetite: z
      .string()
      .trim()
      .min(1, "Appetite cannot be empty")
      .max(50, "Appetite cannot exceed 50 characters")
      .optional()
      .default("Normal"),
    behaviour_notes: z
      .string()
      .trim()
      .max(500, "Behaviour notes cannot exceed 500 characters")
      .optional()
      .default(""),
  })
  .strict({ message: "Unknown fields detected in daily activity payload" });

// ==========================================
// 6. State Route Action Schemas
// ==========================================

export const profileUpdateSchema = z
  .object({
    action: z.literal("profile"),
    role: z.enum(["patient", "caregiver", "doctor"], {
      errorMap: () => ({ message: "Role must be 'patient', 'caregiver', or 'doctor'" }),
    }),
    language: languageSchema.optional().default("en"),
    consent: z.boolean({ invalid_type_error: "Consent must be a boolean" }).optional().default(false),
  })
  .passthrough();

export const linkRequestSchema = z
  .object({
    action: z.literal("link"),
    code: z
      .string({ required_error: "Patient code is required", invalid_type_error: "Code must be a string" })
      .trim()
      .min(4, "Patient code is too short")
      .max(20, "Patient code cannot exceed 20 characters")
      .regex(/^[A-Za-z0-9-]+$/, "Patient code must contain alphanumeric characters or hyphens only"),
  })
  .passthrough();

export const careLinkResponseSchema = z
  .object({
    action: z.literal("care-link:respond"),
    id: z.number({ required_error: "Link ID is required" }).int().positive("Link ID must be a positive integer"),
    approve: z.boolean({ required_error: "Approve flag is required" }),
  })
  .passthrough();

export const doctorProfileUpdateSchema = z
  .object({
    action: z.literal("doctor-profile:update"),
    registrationNumber: z
      .string({ required_error: "Medical registration number is required" })
      .trim()
      .min(2, "Registration number must have at least 2 characters")
      .max(60, "Registration number cannot exceed 60 characters"),
    hprId: z.string().trim().max(80, "HPR ID cannot exceed 80 characters").optional(),
    specialty: z.string().trim().max(100, "Specialty cannot exceed 100 characters").optional(),
    clinicName: z.string().trim().max(160, "Clinic name cannot exceed 160 characters").optional(),
    city: z.string().trim().max(80, "City cannot exceed 80 characters").optional(),
    state: z.string().trim().max(80, "State cannot exceed 80 characters").optional(),
    phone: z.string().trim().max(30, "Phone cannot exceed 30 characters").optional(),
    bio: z.string().trim().max(600, "Bio cannot exceed 600 characters").optional(),
  })
  .passthrough();

export const doctorConnectSchema = z
  .object({
    action: z.literal("doctor:connect"),
    code: z
      .string({ required_error: "Doctor code is required" })
      .trim()
      .min(4, "Doctor code is too short")
      .max(20, "Doctor code cannot exceed 20 characters")
      .regex(/^[A-Za-z0-9-]+$/, "Doctor code must contain alphanumeric characters or hyphens only"),
  })
  .passthrough();

export const appointmentAddSchema = z
  .object({
    action: z.literal("appointment:add"),
    doctorEmail: emailSchema.optional(),
    patientEmail: emailSchema.optional(),
    startsAt: z
      .string({ required_error: "Start time is required" })
      .trim()
      .refine((val) => !isNaN(Date.parse(val)), "startsAt must be a valid ISO date/time string"),
    durationMinutes: z
      .number({ invalid_type_error: "Duration must be a number" })
      .int("Duration must be an integer")
      .min(10, "Minimum appointment duration is 10 minutes")
      .max(180, "Maximum appointment duration is 180 minutes")
      .optional()
      .default(30),
    mode: z.enum(["video", "voice", "in-person"]).optional().default("video"),
    reason: z.string().trim().max(300, "Reason cannot exceed 300 characters").optional(),
  })
  .passthrough();

export const appointmentStatusSchema = z
  .object({
    action: z.literal("appointment:status"),
    id: z.number({ required_error: "Appointment ID is required" }).int().positive("Appointment ID must be a positive integer"),
    status: z.enum(["scheduled", "completed", "cancelled"], {
      errorMap: () => ({ message: "Status must be 'scheduled', 'completed', or 'cancelled'" }),
    }),
  })
  .passthrough();

export const safetyZoneUpdateSchema = z
  .object({
    action: z.literal("safety-zone:update"),
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    radiusMeters: z
      .number({ required_error: "Radius is required", invalid_type_error: "Radius must be a number" })
      .int("Radius must be an integer")
      .min(50, "Radius must be at least 50 meters")
      .max(5000, "Radius cannot exceed 5000 meters"),
    label: z.string().trim().max(100, "Label cannot exceed 100 characters").optional(),
    enabled: z.boolean().optional(),
  })
  .passthrough();

export const locationUpdateSchema = z
  .object({
    action: z.literal("location:update"),
    latitude: latitudeSchema,
    longitude: longitudeSchema,
    accuracy: z.number().min(0, "Accuracy cannot be negative").max(10000).optional(),
    batteryLevel: z.number().min(0).max(1).optional(),
    timestamp: z.union([z.string(), z.number()]).optional(),
  })
  .passthrough();

export const sosTriggerSchema = z
  .object({
    action: z.literal("sos:trigger"),
    latitude: latitudeSchema.optional(),
    longitude: longitudeSchema.optional(),
    accuracy: z.number().min(0).max(10000).optional(),
    note: z.string().trim().max(200, "Note cannot exceed 200 characters").optional(),
  })
  .passthrough();

export const reminderAddSchema = z
  .object({
    action: z.literal("reminder:add"),
    title: z
      .string({ required_error: "Reminder title is required" })
      .trim()
      .min(1, "Reminder title cannot be empty")
      .max(160, "Reminder title cannot exceed 160 characters"),
    time: z
      .string({ required_error: "Reminder time is required" })
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:MM 24-hour format"),
    frequency: z.enum(["daily", "weekly", "weekdays", "once"]).optional().default("daily"),
    category: z.string().trim().max(50).optional(),
  })
  .passthrough();

export const sessionAddSchema = z
  .object({
    action: z.literal("session:add"),
    game: z
      .string({ required_error: "Game name is required" })
      .trim()
      .min(1, "Game name cannot be empty")
      .max(60, "Game name cannot exceed 60 characters"),
    domain: z
      .string({ required_error: "Domain is required" })
      .trim()
      .min(1, "Domain cannot be empty")
      .max(50, "Domain cannot exceed 50 characters"),
    score: z
      .number({ required_error: "Score is required" })
      .min(0, "Score cannot be negative")
      .max(10000, "Score exceeds allowed bound"),
    durationSeconds: z
      .number({ required_error: "Duration is required" })
      .min(0, "Duration cannot be negative")
      .max(86400, "Duration exceeds maximum bound"),
    level: z.number().int().min(1).max(100).optional().default(1),
    rawMetrics: z.record(z.unknown()).optional(),
  })
  .passthrough();

export const familyMemberAddSchema = z
  .object({
    action: z.literal("family:add"),
    name: z
      .string({ required_error: "Name is required" })
      .trim()
      .min(1, "Name cannot be empty")
      .max(100, "Name cannot exceed 100 characters"),
    relationship: z
      .string({ required_error: "Relationship is required" })
      .trim()
      .min(1, "Relationship cannot be empty")
      .max(80, "Relationship cannot exceed 80 characters"),
    notes: z
      .string()
      .trim()
      .max(300, "Notes cannot exceed 300 characters")
      .optional()
      .default(""),
  })
  .strict({ message: "Unknown fields detected in family member payload" });

export const speechAnalysisSchema = z
  .object({
    transcript: z.string().max(5000),
    duration_ms: z.number().int().min(0).max(600000),
    words_per_minute: z.number().min(0).max(500),
    hesitation_count: z.number().int().min(0).max(1000),
    repetition_count: z.number().int().min(0).max(1000),
    filler_word_count: z.number().int().min(0).max(1000),
    unique_word_ratio: z.number().min(0).max(1),
    avg_sentence_length: z.number().min(0).max(200),
    sentiment_score: z.number().min(-1).max(1),
  })
  .strict();

export const caregiverBurnoutAssessmentSchema = z
  .object({
    responses: z
      .array(z.number().int().min(0).max(4))
      .length(12, "Burnout assessment requires exactly 12 scale responses"),
  })
  .strict();

export const notificationPreferencesSchema = z
  .object({
    sms_alerts: z.boolean().default(true),
    whatsapp_alerts: z.boolean().default(true),
    email_digests: z.boolean().default(true),
    daily_reminder_time: z
      .string()
      .regex(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .optional()
      .default("09:00"),
  })
  .strict();

// ==========================================
// 7. Generic Validation Executor
// ==========================================

export interface ValidationErrorDetail {
  field: string;
  message: string;
  code: string;
}

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; errors: ValidationErrorDetail[] };

export function validateStrict<T>(schema: z.ZodType<T>, input: unknown): ValidationResult<T> {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: ValidationErrorDetail[] = result.error.issues.map((issue) => ({
    field: issue.path.join(".") || "root",
    message: issue.message,
    code: issue.code,
  }));

  const errorMessages = errors.map((e) =>
    e.field !== "root" ? `'${e.field}': ${e.message}` : e.message
  );

  return {
    success: false,
    error: `Input validation failed: ${errorMessages.join("; ")}`,
    errors,
  };
}
