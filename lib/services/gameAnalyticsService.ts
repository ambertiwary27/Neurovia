/**
 * Neurovia Normalized Game Analytics Service
 * 
 * Maps raw game metrics into standardized cognitive domain scores:
 * - memory
 * - attention
 * - working_memory
 * - visual_memory
 * - visuospatial
 * - language
 * - verbal_fluency
 * - reaction_speed
 * - planning
 * - retention
 */

export type CognitiveDomain =
  | "memory"
  | "attention"
  | "working_memory"
  | "visual_memory"
  | "visuospatial"
  | "language"
  | "verbal_fluency"
  | "reaction_speed"
  | "planning"
  | "retention";

export type DomainScores = Partial<Record<CognitiveDomain, number>>;

export type RawGameMetrics = {
  accuracy?: number; // 0.0 - 1.0
  correctAnswers?: number;
  incorrectAnswers?: number;
  attempts?: number;
  reactionTimeMs?: number;
  averageReactionTimeMs?: number;
  completionTimeMs?: number;
  skippedQuestions?: number;
  errors?: number;
  score?: number; // 0 - 100
  level?: number;
  uniqueWordsCount?: number;
  duplicateWordsCount?: number;
  strokesCount?: number;
  similarityScore?: number;
  moves?: number;
  wrongTurns?: number;
  retries?: number;
  hintsUsed?: number;
  [key: string]: unknown;
};

export type NormalizedGameSession = {
  activity: string;
  score: number;
  level: number;
  durationSeconds: number;
  accuracy: number;
  reactionTimeMs: number;
  completionTimeMs: number;
  errors: number;
  attempts: number;
  cognitiveDomainScores: DomainScores;
  rawMetrics: RawGameMetrics;
  completedAt: string;
};

/**
 * Standard cognitive domain primary mappings per game
 */
export const GAME_DOMAIN_MAP: Record<string, CognitiveDomain[]> = {
  "Reaction Time": ["reaction_speed", "attention"],
  "Green Reaction": ["reaction_speed", "attention"],
  "Colour Garden": ["visual_memory", "attention"],
  "Color Recall": ["visual_memory", "attention", "working_memory"],
  "Copy The Drawing": ["visuospatial", "visual_memory"],
  "Mahjong Memories": ["memory", "attention", "visual_memory"],
  "Memory Match": ["memory", "attention", "visual_memory"],
  "Sequence Steps": ["working_memory", "attention"],
  "Sequence Memory": ["working_memory", "attention"],
  "Pattern Recall": ["working_memory", "retention"],
  "Name The Picture": ["language", "memory"],
  "Category Challenge": ["verbal_fluency", "language"],
  "Story Recall": ["memory", "language", "retention"],
  "Describe The Scene": ["language", "verbal_fluency", "visuospatial"],
  "Find The Way": ["planning", "visuospatial", "attention"],
  "Family Recognition": ["memory", "visual_memory"],
  "Photo Memories": ["memory", "visual_memory"],
  "What Changed?": ["visual_memory", "attention"],
  "Word Trail": ["language", "attention"],
  "Word Scramble": ["language", "working_memory"],
  "Grid Sequence": ["working_memory", "visual_memory"],
  "My Day": ["planning", "memory"],
  "Picture Path": ["memory", "visual_memory"],
  "Music Memory": ["working_memory", "retention"],
  "Face & Name": ["memory", "visual_memory"],
  "Spot The Difference": ["attention", "visuospatial"],
  "Routine Sequencing": ["planning", "working_memory"],
  "Emotion Reading": ["language", "attention"],
};

/**
 * Derives normalized 0-100 domain scores based on game type and raw performance metrics.
 */
export function calculateDomainScores(
  activity: string,
  score: number,
  metrics: RawGameMetrics,
): DomainScores {
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const accuracyPct = metrics.accuracy != null
    ? Math.round(metrics.accuracy * 100)
    : clampedScore;

  const domains = GAME_DOMAIN_MAP[activity] || ["memory", "attention"];
  const domainScores: DomainScores = {};

  for (const domain of domains) {
    switch (domain) {
      case "reaction_speed": {
        // Lower reaction time is better. 250ms = 100, 850ms = 0
        const rt = metrics.averageReactionTimeMs || metrics.reactionTimeMs || 450;
        const speedScore = Math.max(0, Math.min(100, Math.round(((850 - rt) / 600) * 100)));
        domainScores.reaction_speed = Math.round(0.7 * speedScore + 0.3 * accuracyPct);
        break;
      }
      case "visuospatial": {
        if (metrics.similarityScore != null) {
          domainScores.visuospatial = Math.round(metrics.similarityScore * 100);
        } else if (metrics.wrongTurns != null) {
          const penalty = Math.min(50, (metrics.wrongTurns || 0) * 10);
          domainScores.visuospatial = Math.max(0, clampedScore - penalty);
        } else {
          domainScores.visuospatial = clampedScore;
        }
        break;
      }
      case "verbal_fluency": {
        if (metrics.uniqueWordsCount != null) {
          // 8 unique words in 30s is strong for elderly demographic
          const fluencyScore = Math.min(100, Math.round((metrics.uniqueWordsCount / 8) * 100));
          domainScores.verbal_fluency = fluencyScore;
        } else {
          domainScores.verbal_fluency = clampedScore;
        }
        break;
      }
      case "planning": {
        if (metrics.wrongTurns != null || metrics.moves != null) {
          const errorPenalty = (metrics.wrongTurns || 0) * 8;
          domainScores.planning = Math.max(20, Math.min(100, clampedScore - errorPenalty));
        } else {
          domainScores.planning = clampedScore;
        }
        break;
      }
      case "working_memory": {
        domainScores.working_memory = Math.round(0.85 * clampedScore + 0.15 * accuracyPct);
        break;
      }
      case "visual_memory": {
        domainScores.visual_memory = clampedScore;
        break;
      }
      case "language": {
        domainScores.language = clampedScore;
        break;
      }
      case "attention": {
        // High errors or misses penalize attention
        const errPenalty = Math.min(30, (metrics.errors || 0) * 5);
        domainScores.attention = Math.max(10, clampedScore - errPenalty);
        break;
      }
      case "retention":
      case "memory":
      default: {
        domainScores[domain] = clampedScore;
        break;
      }
    }
  }

  return domainScores;
}

/**
 * Normalizes a completed game run into a canonical session payload
 */
export function normalizeGameSession(input: {
  activity: string;
  score: number;
  level?: number;
  durationSeconds?: number;
  rawMetrics?: RawGameMetrics;
  completedAt?: string;
}): NormalizedGameSession {
  const metrics = input.rawMetrics || {};
  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const level = Math.max(1, Math.min(50, Math.round(input.level || 1)));
  const durationSeconds = Math.max(0, Math.round(input.durationSeconds || (metrics.completionTimeMs ? metrics.completionTimeMs / 1000 : 30)));
  const accuracy = metrics.accuracy ?? (score / 100);
  const reactionTimeMs = metrics.averageReactionTimeMs || metrics.reactionTimeMs || 0;
  const completionTimeMs = metrics.completionTimeMs || (durationSeconds * 1000);
  const errors = metrics.errors ?? (metrics.incorrectAnswers || 0);
  const attempts = metrics.attempts ?? 1;

  const cognitiveDomainScores = calculateDomainScores(input.activity, score, metrics);

  return {
    activity: input.activity,
    score,
    level,
    durationSeconds,
    accuracy,
    reactionTimeMs,
    completionTimeMs,
    errors,
    attempts,
    cognitiveDomainScores,
    rawMetrics: metrics,
    completedAt: input.completedAt || new Date().toISOString(),
  };
}
