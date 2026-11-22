/**
 * Neurovia Daily Activity Monitoring Service
 * 
 * Handles caregiver daily logs for:
 * - sleep quality & duration
 * - medication adherence
 * - physical activity
 * - routine completion
 * - mood, social interaction, appetite
 */

export type SleepQuality = "Very Poor" | "Poor" | "Average" | "Good" | "Very Good";
export type MedicationStatus = "Taken" | "Partially Taken" | "Missed" | "Not Applicable";
export type PhysicalActivityLevel = "None" | "Low" | "Moderate" | "High";
export type RoutineCompletion = "Not Completed" | "Partially Completed" | "Mostly Completed" | "Completed";

export type DailyActivityLog = {
  id?: number;
  patient_email: string;
  caregiver_email: string;
  activity_date: string; // YYYY-MM-DD
  sleep_quality: SleepQuality;
  sleep_duration_hours: number;
  medication_status: MedicationStatus;
  physical_activity_level: PhysicalActivityLevel;
  routine_completion: RoutineCompletion;
  mood: string;
  social_interaction: string;
  appetite: string;
  behaviour_notes: string;
  created_at: string;
  updated_at: string;
};

export const SLEEP_SCORE_MAP: Record<SleepQuality, number> = {
  "Very Poor": 20,
  "Poor": 40,
  "Average": 60,
  "Good": 80,
  "Very Good": 100,
};

export const PHYSICAL_ACTIVITY_SCORE_MAP: Record<PhysicalActivityLevel, number> = {
  "None": 0,
  "Low": 33,
  "Moderate": 66,
  "High": 100,
};

export const ROUTINE_SCORE_MAP: Record<RoutineCompletion, number> = {
  "Not Completed": 0,
  "Partially Completed": 33,
  "Mostly Completed": 66,
  "Completed": 100,
};

export const MEDICATION_SCORE_MAP: Record<MedicationStatus, number> = {
  "Missed": 0,
  "Partially Taken": 50,
  "Taken": 100,
  "Not Applicable": 100,
};

/**
 * Validates input for a daily activity log record.
 */
export function validateDailyActivityInput(input: Partial<DailyActivityLog>): {
  isValid: boolean;
  errors: string[];
  sanitized?: Omit<DailyActivityLog, "id" | "created_at" | "updated_at">;
} {
  const errors: string[] = [];

  const activity_date = String(input.activity_date || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(activity_date)) {
    errors.push("Invalid activity date. Format must be YYYY-MM-DD.");
  } else {
    const [y, m, d] = activity_date.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (dateObj.getFullYear() !== y || dateObj.getMonth() !== m - 1 || dateObj.getDate() !== d) {
      errors.push("Invalid calendar date.");
    }
  }

  const validSleep: SleepQuality[] = ["Very Poor", "Poor", "Average", "Good", "Very Good"];
  if (input.sleep_quality !== undefined && !validSleep.includes(input.sleep_quality as SleepQuality)) {
    errors.push(`Invalid sleep quality '${input.sleep_quality}'. Must be one of: ${validSleep.join(", ")}`);
  }
  const sleep_quality = (input.sleep_quality as SleepQuality) || "Average";

  const sleepHours = Number(input.sleep_duration_hours);
  if (input.sleep_duration_hours !== undefined) {
    if (!Number.isFinite(sleepHours) || sleepHours < 0 || sleepHours > 24) {
      errors.push("Sleep duration must be a finite number between 0 and 24 hours.");
    }
  }
  const sleep_duration_hours = Number.isFinite(sleepHours)
    ? Math.max(0, Math.min(24, Math.round(sleepHours * 10) / 10))
    : 7.0;

  const validMed: MedicationStatus[] = ["Taken", "Partially Taken", "Missed", "Not Applicable"];
  if (input.medication_status !== undefined && !validMed.includes(input.medication_status as MedicationStatus)) {
    errors.push(`Invalid medication status '${input.medication_status}'. Must be one of: ${validMed.join(", ")}`);
  }
  const medication_status = (input.medication_status as MedicationStatus) || "Taken";

  const validActivity: PhysicalActivityLevel[] = ["None", "Low", "Moderate", "High"];
  if (input.physical_activity_level !== undefined && !validActivity.includes(input.physical_activity_level as PhysicalActivityLevel)) {
    errors.push(`Invalid physical activity level '${input.physical_activity_level}'. Must be one of: ${validActivity.join(", ")}`);
  }
  const physical_activity_level = (input.physical_activity_level as PhysicalActivityLevel) || "Moderate";

  const validRoutine: RoutineCompletion[] = ["Not Completed", "Partially Completed", "Mostly Completed", "Completed"];
  if (input.routine_completion !== undefined && !validRoutine.includes(input.routine_completion as RoutineCompletion)) {
    errors.push(`Invalid routine completion '${input.routine_completion}'. Must be one of: ${validRoutine.join(", ")}`);
  }
  const routine_completion = (input.routine_completion as RoutineCompletion) || "Mostly Completed";

  if (input.mood !== undefined && String(input.mood).length > 50) {
    errors.push("Mood cannot exceed 50 characters.");
  }
  const mood = String(input.mood || "Calm").trim();

  if (input.social_interaction !== undefined && String(input.social_interaction).length > 50) {
    errors.push("Social interaction cannot exceed 50 characters.");
  }
  const social_interaction = String(input.social_interaction || "Normal").trim();

  if (input.appetite !== undefined && String(input.appetite).length > 50) {
    errors.push("Appetite cannot exceed 50 characters.");
  }
  const appetite = String(input.appetite || "Normal").trim();

  if (input.behaviour_notes !== undefined && String(input.behaviour_notes).length > 500) {
    errors.push("Behaviour notes cannot exceed 500 characters.");
  }
  const behaviour_notes = String(input.behaviour_notes || "").trim();

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors: [],
    sanitized: {
      patient_email: String(input.patient_email || ""),
      caregiver_email: String(input.caregiver_email || ""),
      activity_date,
      sleep_quality,
      sleep_duration_hours,
      medication_status,
      physical_activity_level,
      routine_completion,
      mood,
      social_interaction,
      appetite,
      behaviour_notes,
    },
  };
}

/**
 * Calculates longitudinal adherence and trends for caregiver dashboard charts.
 */
export function calculateActivityTrends(logs: DailyActivityLog[]) {
  if (!logs || logs.length === 0) {
    return {
      averageSleepScore: 0,
      averageSleepHours: 0,
      medicationAdherenceRate: 100,
      physicalActivityScore: 0,
      routineCompletionScore: 0,
      sleepTrend: [],
      activityTrend: [],
      routineTrend: [],
      medicationTrend: [],
    };
  }

  // Sort chronological ascending
  const sorted = [...logs].sort((a, b) => a.activity_date.localeCompare(b.activity_date));

  const sleepScores = sorted.map((l) => SLEEP_SCORE_MAP[l.sleep_quality] ?? 60);
  const sleepHours = sorted.map((l) => Number(l.sleep_duration_hours) || 7);
  const medScores = sorted.map((l) => MEDICATION_SCORE_MAP[l.medication_status] ?? 100);
  const physScores = sorted.map((l) => PHYSICAL_ACTIVITY_SCORE_MAP[l.physical_activity_level] ?? 50);
  const routScores = sorted.map((l) => ROUTINE_SCORE_MAP[l.routine_completion] ?? 50);

  const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);

  return {
    averageSleepScore: avg(sleepScores),
    averageSleepHours: Math.round((sleepHours.reduce((a, b) => a + b, 0) / sleepHours.length) * 10) / 10,
    medicationAdherenceRate: avg(medScores),
    physicalActivityScore: avg(physScores),
    routineCompletionScore: avg(routScores),
    sleepTrend: sorted.map((l) => ({
      date: l.activity_date,
      qualityScore: SLEEP_SCORE_MAP[l.sleep_quality] ?? 60,
      durationHours: Number(l.sleep_duration_hours) || 7,
      label: l.sleep_quality,
    })),
    activityTrend: sorted.map((l) => ({
      date: l.activity_date,
      score: PHYSICAL_ACTIVITY_SCORE_MAP[l.physical_activity_level] ?? 50,
      label: l.physical_activity_level,
    })),
    routineTrend: sorted.map((l) => ({
      date: l.activity_date,
      score: ROUTINE_SCORE_MAP[l.routine_completion] ?? 50,
      label: l.routine_completion,
    })),
    medicationTrend: sorted.map((l) => ({
      date: l.activity_date,
      score: MEDICATION_SCORE_MAP[l.medication_status] ?? 100,
      status: l.medication_status,
    })),
  };
}

export type ActivityTrends = ReturnType<typeof calculateActivityTrends>;
