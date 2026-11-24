import test from "node:test";
import assert from "node:assert/strict";
import {
  validateStrict,
  loginInputSchema,
  signupInputSchema,
  resetPasswordInputSchema,
  createOrderInputSchema,
  verifyPaymentInputSchema,
  assistantInputSchema,
  dailyActivitySchema,
  safetyZoneUpdateSchema,
  appointmentAddSchema,
  doctorConnectSchema,
  familyMemberAddSchema,
  sessionAddSchema,
} from "../lib/validation.ts";
import { validateDailyActivityInput } from "../lib/services/activityService.ts";

test("loginInputSchema strictly validates email and password and rejects invalid types, lengths, and extra fields", () => {
  // Valid login
  const valid = validateStrict(loginInputSchema, {
    email: "caregiver@example.com",
    password: "SecurePassword123!",
  });
  assert.equal(valid.success, true);

  // Reject malformed email
  const badEmail = validateStrict(loginInputSchema, {
    email: "not-an-email",
    password: "Password123!",
  });
  assert.equal(badEmail.success, false);
  assert.match(badEmail.error, /Invalid email address/i);

  // Reject empty password
  const emptyPass = validateStrict(loginInputSchema, {
    email: "test@example.com",
    password: "",
  });
  assert.equal(emptyPass.success, false);
  assert.match(emptyPass.error, /Password is required/i);

  // Reject password exceeding 128 characters
  const longPass = validateStrict(loginInputSchema, {
    email: "test@example.com",
    password: "a".repeat(129),
  });
  assert.equal(longPass.success, false);
  assert.match(longPass.error, /cannot exceed 128 characters/i);

  // Reject non-string types
  const numberPass = validateStrict(loginInputSchema, {
    email: "test@example.com",
    password: 12345678,
  });
  assert.equal(numberPass.success, false);

  // Reject unexpected extra fields (strict schema defense)
  const extraFields = validateStrict(loginInputSchema, {
    email: "test@example.com",
    password: "ValidPassword123!",
    isAdmin: true,
  });
  assert.equal(extraFields.success, false);
  assert.match(extraFields.error, /Unknown fields detected/i);
});

test("signupInputSchema enforces minimum password strength length and role boundaries", () => {
  // Valid signup
  const valid = validateStrict(signupInputSchema, {
    email: "newuser@example.com",
    password: "StrongPassword890!",
    name: "Aarav Sharma",
    portal: "care",
  });
  assert.equal(valid.success, true);

  // Reject short password (<8 characters)
  const shortPass = validateStrict(signupInputSchema, {
    email: "test@example.com",
    password: "short",
  });
  assert.equal(shortPass.success, false);
  assert.match(shortPass.error, /at least 8 characters long/i);

  // Reject invalid portal
  const badPortal = validateStrict(signupInputSchema, {
    email: "test@example.com",
    password: "ValidPassword123!",
    portal: "admin",
  });
  assert.equal(badPortal.success, false);

  // Reject name exceeding 100 characters
  const longName = validateStrict(signupInputSchema, {
    email: "test@example.com",
    password: "ValidPassword123!",
    name: "A".repeat(101),
  });
  assert.equal(longName.success, false);
  assert.match(longName.error, /cannot exceed 100 characters/i);
});

test("subscription schemas reject invalid plan tiers and intervals rather than coercing", () => {
  // Valid create order
  const validOrder = validateStrict(createOrderInputSchema, {
    planId: "lite",
    interval: "monthly",
  });
  assert.equal(validOrder.success, true);

  // Reject non-existent plan tier
  const badPlan = validateStrict(createOrderInputSchema, {
    planId: "unlimited_vip",
    interval: "monthly",
  });
  assert.equal(badPlan.success, false);
  assert.match(badPlan.error, /Plan tier must be one of: normal, lite, pro/i);

  // Reject non-existent billing interval
  const badInterval = validateStrict(createOrderInputSchema, {
    planId: "pro",
    interval: "quarterly",
  });
  assert.equal(badInterval.success, false);
  assert.match(badInterval.error, /Billing interval must be 'monthly' or 'yearly'/i);

  // Reject invalid razorpay signature or order id format
  const badPaymentId = validateStrict(verifyPaymentInputSchema, {
    razorpay_order_id: "invalid_order_format",
    razorpay_payment_id: "pay_12345",
    planId: "pro",
  });
  assert.equal(badPaymentId.success, false);
  assert.match(badPaymentId.error, /Invalid Razorpay order ID format/i);
});

test("assistantInputSchema strictly validates question length and rejects unsupported languages without silent truncation", () => {
  // Valid assistant question
  const valid = validateStrict(assistantInputSchema, {
    question: "What medicine do I need to take this morning?",
    language: "en",
  });
  assert.equal(valid.success, true);

  // Reject empty question
  const emptyQuestion = validateStrict(assistantInputSchema, {
    question: "   ",
    language: "en",
  });
  assert.equal(emptyQuestion.success, false);
  assert.match(emptyQuestion.error, /Question cannot be empty/i);

  // Reject question exceeding 800 characters (not just silently sliced)
  const tooLongQuestion = validateStrict(assistantInputSchema, {
    question: "X".repeat(801),
    language: "en",
  });
  assert.equal(tooLongQuestion.success, false);
  assert.match(tooLongQuestion.error, /Question cannot exceed 800 characters/i);

  // Reject unsupported languages (e.g. 'french', 'german', 'spanish')
  const badLang = validateStrict(assistantInputSchema, {
    question: "Bonjour",
    language: "fr",
  });
  assert.equal(badLang.success, false);
  assert.match(badLang.error, /Language must be one of/i);
});

test("dailyActivitySchema strictly rejects invalid dates, out-of-bounds sleep hours, and invalid status enums", () => {
  // Valid daily activity
  const valid = validateStrict(dailyActivitySchema, {
    activity_date: "2026-11-22",
    sleep_quality: "Good",
    sleep_duration_hours: 7.5,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
    mood: "Calm",
    social_interaction: "Normal",
    appetite: "Normal",
    behaviour_notes: "Enjoyed morning tea in the garden",
  });
  assert.equal(valid.success, true);

  // Reject invalid date format
  const badDate = validateStrict(dailyActivitySchema, {
    activity_date: "22-11-2026",
    sleep_quality: "Good",
    sleep_duration_hours: 8,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
  });
  assert.equal(badDate.success, false);
  assert.match(badDate.error, /YYYY-MM-DD/i);

  // Reject non-existent calendar date (e.g. Feb 31)
  const impossibleDate = validateStrict(dailyActivitySchema, {
    activity_date: "2026-02-31",
    sleep_quality: "Good",
    sleep_duration_hours: 8,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
  });
  assert.equal(impossibleDate.success, false);
  assert.match(impossibleDate.error, /Invalid calendar date/i);

  // Reject invalid sleep quality enum
  const badSleep = validateStrict(dailyActivitySchema, {
    activity_date: "2026-11-22",
    sleep_quality: "Phenomenal",
    sleep_duration_hours: 8,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
  });
  assert.equal(badSleep.success, false);
  assert.match(badSleep.error, /Sleep quality must be/i);

  // Reject negative sleep duration
  const negSleep = validateStrict(dailyActivitySchema, {
    activity_date: "2026-11-22",
    sleep_quality: "Good",
    sleep_duration_hours: -4,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
  });
  assert.equal(negSleep.success, false);
  assert.match(negSleep.error, /Sleep duration cannot be negative/i);

  // Reject sleep duration > 24 hours
  const overSleep = validateStrict(dailyActivitySchema, {
    activity_date: "2026-11-22",
    sleep_quality: "Good",
    sleep_duration_hours: 26,
    medication_status: "Taken",
    physical_activity_level: "Moderate",
    routine_completion: "Completed",
  });
  assert.equal(overSleep.success, false);
  assert.match(overSleep.error, /cannot exceed 24 hours/i);
});

test("validateDailyActivityInput service method rejects invalid inputs with descriptive error list", () => {
  // Service-level validator rejects invalid date
  const invalidDate = validateDailyActivityInput({
    activity_date: "2026/11/22",
  });
  assert.equal(invalidDate.isValid, false);
  assert.ok(invalidDate.errors.length > 0);

  // Service-level validator rejects invalid sleep quality
  const invalidQuality = validateDailyActivityInput({
    activity_date: "2026-11-22",
    sleep_quality: "Superb",
  });
  assert.equal(invalidQuality.isValid, false);
  assert.match(invalidQuality.errors.join("; "), /Invalid sleep quality/i);

  // Service-level validator rejects negative sleep hours
  const invalidHours = validateDailyActivityInput({
    activity_date: "2026-11-22",
    sleep_duration_hours: -1,
  });
  assert.equal(invalidHours.isValid, false);
  assert.match(invalidHours.errors.join("; "), /between 0 and 24 hours/i);
});

test("safetyZoneUpdateSchema strictly validates geographic coordinates and radius ranges", () => {
  // Valid safety zone
  const validZone = validateStrict(safetyZoneUpdateSchema, {
    action: "safety-zone:update",
    latitude: 28.6139,
    longitude: 77.209,
    radiusMeters: 500,
    label: "Home safe zone",
  });
  assert.equal(validZone.success, true);

  // Reject out-of-bounds latitude (>90)
  const badLat = validateStrict(safetyZoneUpdateSchema, {
    action: "safety-zone:update",
    latitude: 95.5,
    longitude: 77.209,
    radiusMeters: 500,
  });
  assert.equal(badLat.success, false);
  assert.match(badLat.error, /Latitude must be between -90 and 90/i);

  // Reject out-of-bounds longitude (>180)
  const badLng = validateStrict(safetyZoneUpdateSchema, {
    action: "safety-zone:update",
    latitude: 28.6139,
    longitude: 195.0,
    radiusMeters: 500,
  });
  assert.equal(badLng.success, false);
  assert.match(badLng.error, /Longitude must be between -180 and 180/i);

  // Reject radius < 50 meters
  const smallRadius = validateStrict(safetyZoneUpdateSchema, {
    action: "safety-zone:update",
    latitude: 28.6139,
    longitude: 77.209,
    radiusMeters: 20,
  });
  assert.equal(smallRadius.success, false);
  assert.match(smallRadius.error, /Radius must be at least 50 meters/i);

  // Reject radius > 5000 meters
  const largeRadius = validateStrict(safetyZoneUpdateSchema, {
    action: "safety-zone:update",
    latitude: 28.6139,
    longitude: 77.209,
    radiusMeters: 10000,
  });
  assert.equal(largeRadius.success, false);
  assert.match(largeRadius.error, /Radius cannot exceed 5000 meters/i);
});

test("appointmentAddSchema validates datetime format and duration bounds", () => {
  // Valid appointment
  const valid = validateStrict(appointmentAddSchema, {
    action: "appointment:add",
    startsAt: "2026-11-25T10:00:00Z",
    durationMinutes: 45,
    mode: "video",
  });
  assert.equal(valid.success, true);

  // Reject unparseable date
  const badDate = validateStrict(appointmentAddSchema, {
    action: "appointment:add",
    startsAt: "next tuesday around noon",
  });
  assert.equal(badDate.success, false);
  assert.match(badDate.error, /valid ISO date\/time string/i);

  // Reject duration < 10 minutes
  const shortDuration = validateStrict(appointmentAddSchema, {
    action: "appointment:add",
    startsAt: "2026-11-25T10:00:00Z",
    durationMinutes: 5,
  });
  assert.equal(shortDuration.success, false);
  assert.match(shortDuration.error, /Minimum appointment duration is 10 minutes/i);

  // Reject duration > 180 minutes
  const longDuration = validateStrict(appointmentAddSchema, {
    action: "appointment:add",
    startsAt: "2026-11-25T10:00:00Z",
    durationMinutes: 240,
  });
  assert.equal(longDuration.success, false);
  assert.match(longDuration.error, /Maximum appointment duration is 180 minutes/i);
});

test("familyMemberAddSchema strictly validates required relations and text limits", () => {
  // Valid family member
  const valid = validateStrict(familyMemberAddSchema, {
    action: "family:add",
    name: "Sunita Devi",
    relationship: "Daughter",
    notes: "Lives nearby and visits every Sunday evening",
  });
  assert.equal(valid.success, true);

  // Reject empty name
  const emptyName = validateStrict(familyMemberAddSchema, {
    action: "family:add",
    name: "   ",
    relationship: "Daughter",
  });
  assert.equal(emptyName.success, false);
  assert.match(emptyName.error, /Name cannot be empty/i);

  // Reject empty relationship
  const emptyRel = validateStrict(familyMemberAddSchema, {
    action: "family:add",
    name: "Sunita Devi",
    relationship: "",
  });
  assert.equal(emptyRel.success, false);
  assert.match(emptyRel.error, /Relationship cannot be empty/i);

  // Reject notes exceeding 300 characters
  const longNotes = validateStrict(familyMemberAddSchema, {
    action: "family:add",
    name: "Sunita Devi",
    relationship: "Daughter",
    notes: "N".repeat(301),
  });
  assert.equal(longNotes.success, false);
  assert.match(longNotes.error, /Notes cannot exceed 300 characters/i);
});

test("signupInputSchema enforces age verification and verifiable consent under DPDP Act & COPPA", () => {
  // Adult 18+ registration
  const adult = validateStrict(signupInputSchema, {
    email: "adult@example.com",
    password: "StrongPassword890!",
    name: "Aarav Sharma",
    portal: "care",
    ageCategory: "adult_18_plus",
    consentConfirmed: true,
  });
  assert.equal(adult.success, true);

  // Guardian-assisted minor registration with valid guardian details
  const guardianAssisted = validateStrict(signupInputSchema, {
    email: "child_care@example.com",
    password: "StrongPassword890!",
    name: "Child User",
    portal: "care",
    ageCategory: "guardian_assisted",
    guardianName: "Sunita Sharma",
    guardianRelationship: "parent",
    consentConfirmed: true,
  });
  assert.equal(guardianAssisted.success, true);

  // Reject guardian-assisted if guardian name is missing
  const missingGuardian = validateStrict(signupInputSchema, {
    email: "child_care@example.com",
    password: "StrongPassword890!",
    name: "Child User",
    portal: "care",
    ageCategory: "guardian_assisted",
    guardianRelationship: "parent",
    consentConfirmed: true,
  });
  assert.equal(missingGuardian.success, false);
  assert.match(missingGuardian.error, /Guardian-assisted registration requires/i);

  // Strictly block unassisted minors
  const unassistedMinor = validateStrict(signupInputSchema, {
    email: "minor@example.com",
    password: "StrongPassword890!",
    name: "Minor User",
    portal: "care",
    ageCategory: "minor_unassisted",
    consentConfirmed: true,
  });
  assert.equal(unassistedMinor.success, false);
  assert.match(unassistedMinor.error, /DPDP Act \(India\) and COPPA/i);

  // Reject when consent is explicitly false
  const unconfirmedConsent = validateStrict(signupInputSchema, {
    email: "adult2@example.com",
    password: "StrongPassword890!",
    portal: "care",
    ageCategory: "adult_18_plus",
    consentConfirmed: false,
  });
  assert.equal(unconfirmedConsent.success, false);
});
