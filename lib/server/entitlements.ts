import { getPlanFeatures, PRICING_PLANS } from "../pricing.ts";
import type { PlanTier } from "../pricing.ts";

export type EffectivePlan = PlanTier | "none";

const TIER_WEIGHT: Record<EffectivePlan, number> = {
  none: 0,
  normal: 1,
  lite: 2,
  pro: 3,
};

/**
 * Resolves the effective plan for a patient.
 * Rule: Effective patient plan = highest active plan among the patient
 * and all active linked caregivers.
 */
export async function getEffectivePatientPlan(patientId: string): Promise<EffectivePlan> {
  try {
    const { systemTransaction } = await import("./runtime.ts");
    return await systemTransaction(async (sql) => {
      // 1. Get active subscription of the patient
      const patientSubs = await sql`
        SELECT plan_id FROM subscriptions
        WHERE user_id = ${patientId}::uuid AND status = 'active' AND current_period_end > now()
        ORDER BY current_period_end DESC LIMIT 1
      `;

      let highestTier: EffectivePlan = (patientSubs[0]?.plan_id as PlanTier) || "none";

      // 2. Query linked caregivers
      const linkedCaregivers = await sql`
        SELECT caregiver_email FROM caregiver_links
        WHERE patient_email = ${patientId}::uuid AND status = 'active'
      `;

      if (linkedCaregivers.length > 0) {
        const caregiverIds = linkedCaregivers.map((r) => r.caregiver_email);
        const caregiverSubs = await sql`
          SELECT plan_id FROM subscriptions
          WHERE user_id = ANY(${caregiverIds}) AND status = 'active' AND current_period_end > now()
        `;

        for (const sub of caregiverSubs) {
          const tier = sub.plan_id as PlanTier;
          if (TIER_WEIGHT[tier] > TIER_WEIGHT[highestTier]) {
            highestTier = tier;
          }
        }
      }

      return highestTier;
    });
  } catch (err) {
    console.warn("Could not query effective patient plan from database (falling back to normal):", err);
    return "normal";
  }
}

/**
 * Evaluates plan restrictions based on ENFORCE_PLANS env variable.
 * Mode:
 *   - 'on': enforces restriction and denies unauthorized access
 *   - 'log': logs would-be denials without blocking (default)
 */
export function checkPlanEntitlement(
  effectiveTier: EffectivePlan,
  requiredTier: PlanTier,
  featureName: string
): { allowed: boolean; shouldBlock: boolean; reason?: string } {
  const enforceMode = process.env.ENFORCE_PLANS || "log";
  const userWeight = TIER_WEIGHT[effectiveTier];
  const requiredWeight = TIER_WEIGHT[requiredTier];

  if (userWeight >= requiredWeight) {
    return { allowed: true, shouldBlock: false };
  }

  const reason = `Feature '${featureName}' requires '${requiredTier}' plan. Current active plan: '${effectiveTier}'.`;

  if (enforceMode === "on") {
    console.warn(`[Plan Enforcement: BLOCKED] ${reason}`);
    return { allowed: false, shouldBlock: true, reason };
  }

  // 'log' mode: log would-be denial without blocking
  console.info(`[Plan Enforcement: WOULD-BE DENIAL (Logged)] ${reason}`);
  return { allowed: false, shouldBlock: false, reason };
}

/**
 * Checks limits for memory creation based on plan tier.
 * Normal allows 5 memories; Lite/Pro allow unlimited.
 */
export async function checkMemoryItemLimit(patientId: string): Promise<{ allowed: boolean; maxAllowed: number; currentCount: number }> {
  const plan = await getEffectivePatientPlan(patientId);
  const features = getPlanFeatures(plan);
  const maxAllowed = features.maxMemories;

  if (maxAllowed === Infinity) {
    return { allowed: true, maxAllowed: Infinity, currentCount: 0 };
  }

  try {
    const { systemTransaction } = await import("./runtime.ts");
    const currentCount = await systemTransaction(async (sql) => {
      const rows = await sql`SELECT count(*)::int as count FROM memory_items WHERE patient_email = ${patientId}::uuid`;
      return rows[0]?.count || 0;
    });

    const isAllowed = currentCount < maxAllowed;
    if (!isAllowed) {
      const mode = process.env.ENFORCE_PLANS || "log";
      if (mode === "on") {
        return { allowed: false, maxAllowed, currentCount };
      }
      console.info(`[Plan Enforcement: Memory limit reached (${currentCount}/${maxAllowed}) but allowed under log mode]`);
    }

    return { allowed: true, maxAllowed, currentCount };
  } catch {
    return { allowed: true, maxAllowed, currentCount: 0 };
  }
}

/**
 * Checks limits for caregiver links.
 * Normal allows 1 caregiver link; Lite allows 3; Pro allows unlimited.
 */
export async function checkCaregiverLinkLimit(patientId: string): Promise<{ allowed: boolean; maxAllowed: number; currentCount: number }> {
  const plan = await getEffectivePatientPlan(patientId);
  const features = getPlanFeatures(plan);
  const maxAllowed = features.maxCaregiverAccounts;

  if (maxAllowed === Infinity) {
    return { allowed: true, maxAllowed: Infinity, currentCount: 0 };
  }

  try {
    const { systemTransaction } = await import("./runtime.ts");
    const currentCount = await systemTransaction(async (sql) => {
      const rows = await sql`
        SELECT count(*)::int as count FROM caregiver_links
        WHERE patient_email = ${patientId}::uuid AND status = 'active'
      `;
      return rows[0]?.count || 0;
    });

    const isAllowed = currentCount < maxAllowed;
    if (!isAllowed) {
      const mode = process.env.ENFORCE_PLANS || "log";
      if (mode === "on") {
        return { allowed: false, maxAllowed, currentCount };
      }
      console.info(`[Plan Enforcement: Caregiver link limit reached (${currentCount}/${maxAllowed}) but allowed under log mode]`);
    }

    return { allowed: true, maxAllowed, currentCount };
  } catch {
    return { allowed: true, maxAllowed, currentCount: 0 };
  }
}

/**
 * Sanitizes clinical risk analysis output when the effective plan does not have Pro entitlements.
 * In Normal/Lite plans, omits TreeSHAP attribution maps and longitudinal CDR regression slopes.
 */
export function sanitizeClinicalAnalysisForPlan(analysis: any, effectiveTier: EffectivePlan): any {
  if (effectiveTier === "pro") {
    return analysis;
  }

  // Clone to avoid mutating original
  const sanitized = { ...analysis };

  // Omit proprietary Clinical Pro fields
  delete sanitized.clinicalRiskTimeline;
  delete sanitized.treeShapAttributions;
  delete sanitized.cdrAnalogScore;
  delete sanitized.longitudinalSlope;
  delete sanitized.cdrRiskTier;

  sanitized.isGatedProFeature = true;
  sanitized.proFeatureNotice = "Detailed TreeSHAP feature attributions and CDR risk trajectory slopes are exclusive to the Pro plan.";

  return sanitized;
}
