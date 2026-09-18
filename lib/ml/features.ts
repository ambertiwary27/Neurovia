/**
 * Neurovia Longitudinal Feature Engineering Service
 * 
 * Aggregates multi-source patient data into standardized feature vectors:
 * 1. Cognitive Game sessions (7d, 30d rolling windows, slopes, variances)
 * 2. Daily Activity logs (sleep, medication, routine, activity adherence)
 * 3. Individual baseline adjustments
 */

import { DailyActivityLog, SLEEP_SCORE_MAP, PHYSICAL_ACTIVITY_SCORE_MAP, ROUTINE_SCORE_MAP, MEDICATION_SCORE_MAP } from "../services/activityService";

export type GameSessionRecord = {
  id?: number;
  activity: string;
  score: number;
  level?: number;
  duration_seconds?: number;
  accuracy?: number;
  reaction_time_ms?: number;
  completion_time_ms?: number;
  errors?: number;
  attempts?: number;
  cognitive_domain_scores?: Record<string, number> | string | null;
  raw_metrics?: Record<string, unknown> | string | null;
  completed_at: string;
};

export type PatientBaseline = {
  patient_email: string;
  memory_baseline: number;
  attention_baseline: number;
  reaction_baseline: number;
  accuracy_baseline: number;
  language_baseline: number;
  visuospatial_baseline: number;
  executive_baseline: number;
  established_sessions: number;
  is_established: number;
};

export type PatientFeatureVector = {
  // Game memory features
  memory_7d_avg: number;
  memory_30d_avg: number;
  memory_30d_slope: number; // linear trend per week (-: decline, +: improve)

  // Game attention features
  attention_7d_avg: number;
  attention_30d_avg: number;
  attention_volatility: number;

  // Reaction speed features (in ms)
  reaction_time_7d_avg: number;
  reaction_time_30d_avg: number;
  reaction_time_trend: number; // positive = slowing down (higher risk)

  // Game accuracy features
  accuracy_7d_avg: number;
  accuracy_30d_avg: number;
  accuracy_trend: number;

  // Visuospatial & Language features
  visuospatial_30d_avg: number;
  language_30d_avg: number;

  // Caregiver daily activity features (0 - 100)
  sleep_7d_avg: number;
  sleep_30d_avg: number;
  sleep_duration_30d_avg: number; // in hours
  physical_activity_7d_avg: number;
  physical_activity_30d_avg: number;
  routine_completion_7d_avg: number;
  routine_completion_30d_avg: number;
  medication_adherence_30d: number;

  // Engagement frequency
  game_participation_frequency: number; // sessions per week
  daily_logging_consistency: number; // percentage of days logged in 30d

  // Baseline comparison (-100 to +100 delta from personal baseline)
  memory_vs_baseline: number;
  reaction_vs_baseline: number;
  accuracy_vs_baseline: number;

  // Metadata
  total_game_sessions: number;
  total_activity_logs: number;
  data_window_days: number;
  has_sufficient_data: boolean;
};

const MS_IN_DAY = 86400000;

function parseJsonField<T>(field: unknown): T | null {
  if (!field) return null;
  if (typeof field === "object") return field as T;
  if (typeof field === "string") {
    try {
      return JSON.parse(field) as T;
    } catch {
      return null;
    }
  }
  return null;
}

function mean(nums: number[]): number {
  if (!nums.length) return 0;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

function slope(points: { x: number; y: number }[]): number {
  if (points.length < 2) return 0;
  const n = points.length;
  const meanX = mean(points.map((p) => p.x));
  const meanY = mean(points.map((p) => p.y));

  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - meanX) * (p.y - meanY);
    den += Math.pow(p.x - meanX, 2);
  }
  if (den === 0) return 0;
  return num / den;
}

function stdDev(nums: number[]): number {
  if (nums.length < 2) return 0;
  const avg = mean(nums);
  const variance = nums.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / nums.length;
  return Math.sqrt(variance);
}

/**
 * Extracts and engineers longitudinal feature vectors from game sessions & caregiver activity logs.
 */
export function buildPatientFeatures(
  gameSessions: GameSessionRecord[],
  activityLogs: DailyActivityLog[],
  baseline?: PatientBaseline | null,
  referenceDate: Date = new Date(),
): PatientFeatureVector {
  const refTime = referenceDate.getTime();

  // Filter 30-day and 7-day game sessions
  const sessionsWithTime = gameSessions.map((s) => {
    const time = new Date(s.completed_at).getTime();
    const ageDays = Math.max(0, (refTime - time) / MS_IN_DAY);
    const domainScores = parseJsonField<Record<string, number>>(s.cognitive_domain_scores) || {};
    const raw = parseJsonField<Record<string, unknown>>(s.raw_metrics) || {};

    const memoryScore = domainScores.memory ?? domainScores.visual_memory ?? Number(s.score);
    const attentionScore = domainScores.attention ?? Number(s.score);
    const visuospatialScore = domainScores.visuospatial ?? Number(s.score);
    const languageScore = domainScores.language ?? domainScores.verbal_fluency ?? Number(s.score);

    const reactionTime = s.reaction_time_ms || (typeof raw.averageReactionTimeMs === "number" ? raw.averageReactionTimeMs : null);
    const accuracy = s.accuracy != null ? s.accuracy * 100 : Number(s.score);

    return {
      ...s,
      time,
      ageDays,
      score: Number(s.score),
      memoryScore,
      attentionScore,
      visuospatialScore,
      languageScore,
      reactionTime,
      accuracy,
    };
  });

  const sessions30d = sessionsWithTime.filter((s) => s.ageDays <= 30);
  const sessions7d = sessionsWithTime.filter((s) => s.ageDays <= 7);

  // Memory metrics
  const mem30 = sessions30d.map((s) => s.memoryScore);
  const mem7 = sessions7d.map((s) => s.memoryScore);
  const memory_30d_avg = mem30.length ? Math.round(mean(mem30)) : 70;
  const memory_7d_avg = mem7.length ? Math.round(mean(mem7)) : memory_30d_avg;

  // Memory slope (points: x in weeks [0 to 4], y = score)
  const memPoints = sessions30d.map((s) => ({ x: (30 - s.ageDays) / 7, y: s.memoryScore }));
  const memory_30d_slope = Math.round(slope(memPoints) * 100) / 100;

  // Attention metrics
  const att30 = sessions30d.map((s) => s.attentionScore);
  const att7 = sessions7d.map((s) => s.attentionScore);
  const attention_30d_avg = att30.length ? Math.round(mean(att30)) : 70;
  const attention_7d_avg = att7.length ? Math.round(mean(att7)) : attention_30d_avg;
  const attention_volatility = Math.round(stdDev(att30) * 10) / 10;

  // Reaction time metrics
  const rt30 = sessions30d.map((s) => s.reactionTime).filter((r): r is number => r != null && r > 100 && r < 2500);
  const rt7 = sessions7d.map((s) => s.reactionTime).filter((r): r is number => r != null && r > 100 && r < 2500);
  const reaction_time_30d_avg = rt30.length ? Math.round(mean(rt30)) : 450;
  const reaction_time_7d_avg = rt7.length ? Math.round(mean(rt7)) : reaction_time_30d_avg;
  // Trend: positive means reaction time increasing (slower)
  const reaction_time_trend = Math.round(reaction_time_7d_avg - reaction_time_30d_avg);

  // Accuracy metrics
  const acc30 = sessions30d.map((s) => s.accuracy);
  const acc7 = sessions7d.map((s) => s.accuracy);
  const accuracy_30d_avg = acc30.length ? Math.round(mean(acc30)) : 75;
  const accuracy_7d_avg = acc7.length ? Math.round(mean(acc7)) : accuracy_30d_avg;
  const accuracy_trend = Math.round(accuracy_7d_avg - accuracy_30d_avg);

  // Domain averages
  const visuo30 = sessions30d.map((s) => s.visuospatialScore);
  const lang30 = sessions30d.map((s) => s.languageScore);
  const visuospatial_30d_avg = visuo30.length ? Math.round(mean(visuo30)) : 70;
  const language_30d_avg = lang30.length ? Math.round(mean(lang30)) : 70;

  // Daily activity metrics
  const logsWithAge = activityLogs.map((l) => {
    const time = new Date(l.activity_date).getTime();
    const ageDays = Math.max(0, (refTime - time) / MS_IN_DAY);
    return {
      ...l,
      ageDays,
      sleepScore: SLEEP_SCORE_MAP[l.sleep_quality] ?? 60,
      sleepHours: Number(l.sleep_duration_hours) || 7,
      medScore: MEDICATION_SCORE_MAP[l.medication_status] ?? 100,
      physScore: PHYSICAL_ACTIVITY_SCORE_MAP[l.physical_activity_level] ?? 50,
      routScore: ROUTINE_SCORE_MAP[l.routine_completion] ?? 50,
    };
  });

  const logs30d = logsWithAge.filter((l) => l.ageDays <= 30);
  const logs7d = logsWithAge.filter((l) => l.ageDays <= 7);

  const sleep_30d_avg = logs30d.length ? Math.round(mean(logs30d.map((l) => l.sleepScore))) : 70;
  const sleep_7d_avg = logs7d.length ? Math.round(mean(logs7d.map((l) => l.sleepScore))) : sleep_30d_avg;
  const sleep_duration_30d_avg = logs30d.length ? Math.round(mean(logs30d.map((l) => l.sleepHours)) * 10) / 10 : 7.0;

  const physical_activity_30d_avg = logs30d.length ? Math.round(mean(logs30d.map((l) => l.physScore))) : 60;
  const physical_activity_7d_avg = logs7d.length ? Math.round(mean(logs7d.map((l) => l.physScore))) : physical_activity_30d_avg;

  const routine_completion_30d_avg = logs30d.length ? Math.round(mean(logs30d.map((l) => l.routScore))) : 75;
  const routine_completion_7d_avg = logs7d.length ? Math.round(mean(logs7d.map((l) => l.routScore))) : routine_completion_30d_avg;

  const medication_adherence_30d = logs30d.length ? Math.round(mean(logs30d.map((l) => l.medScore))) : 100;

  // Engagement
  const game_participation_frequency = Math.round((sessions30d.length / 4.28) * 10) / 10;
  const daily_logging_consistency = Math.round((logs30d.length / 30) * 100);

  // Baseline comparison
  const baseMem = baseline?.is_established ? baseline.memory_baseline : 75;
  const baseRt = baseline?.is_established ? baseline.reaction_baseline : 450;
  const baseAcc = baseline?.is_established ? baseline.accuracy_baseline : 80;

  const memory_vs_baseline = Math.round(memory_30d_avg - baseMem);
  const reaction_vs_baseline = Math.round(reaction_time_30d_avg - baseRt); // positive is slower
  const accuracy_vs_baseline = Math.round(accuracy_30d_avg - baseAcc);

  // Data sufficiency: at least 3 game sessions or at least 3 daily activity logs
  const has_sufficient_data = gameSessions.length >= 3 || activityLogs.length >= 3;

  return {
    memory_7d_avg,
    memory_30d_avg,
    memory_30d_slope,
    attention_7d_avg,
    attention_30d_avg,
    attention_volatility,
    reaction_time_7d_avg,
    reaction_time_30d_avg,
    reaction_time_trend,
    accuracy_7d_avg,
    accuracy_30d_avg,
    accuracy_trend,
    visuospatial_30d_avg,
    language_30d_avg,
    sleep_7d_avg,
    sleep_30d_avg,
    sleep_duration_30d_avg,
    physical_activity_7d_avg,
    physical_activity_30d_avg,
    routine_completion_7d_avg,
    routine_completion_30d_avg,
    medication_adherence_30d,
    game_participation_frequency,
    daily_logging_consistency,
    memory_vs_baseline,
    reaction_vs_baseline,
    accuracy_vs_baseline,
    total_game_sessions: gameSessions.length,
    total_activity_logs: activityLogs.length,
    data_window_days: 30,
    has_sufficient_data,
  };
}
