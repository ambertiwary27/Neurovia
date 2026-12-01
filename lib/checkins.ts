export const CHECKIN_ALLOWED_TAGS = [
  "tired",
  "stressed",
  "calm",
  "hopeful",
  "lonely",
  "proud",
  "overwhelmed",
  "grateful",
] as const;

export type CheckinTag = (typeof CHECKIN_ALLOWED_TAGS)[number];

export interface CaregiverCheckinRecord {
  id: number;
  mood: number;
  tags: string[];
  note: string;
  created_at: string;
}

export function sanitizeCheckinNote(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, 500);
}

export function validateCaregiverCheckinInput(
  input: unknown
):
  | { success: true; data: { mood: number; tags: CheckinTag[]; note: string } }
  | { success: false; error: string } {
  if (!input || typeof input !== "object") {
    return { success: false, error: "Invalid check-in payload." };
  }
  const obj = input as Record<string, unknown>;
  const mood = Number(obj.mood);
  if (!Number.isInteger(mood) || mood < 1 || mood > 5) {
    return { success: false, error: "Mood must be a whole number from 1 to 5." };
  }

  const rawTags = obj.tags === undefined ? [] : obj.tags;
  if (!Array.isArray(rawTags) || rawTags.length > 8) {
    return { success: false, error: "Choose up to 8 tags." };
  }

  const allowedSet = new Set<string>(CHECKIN_ALLOWED_TAGS);
  const cleanTags: CheckinTag[] = [];
  for (const tag of rawTags) {
    if (typeof tag !== "string" || !allowedSet.has(tag)) {
      return { success: false, error: "Unknown check-in tag." };
    }
    if (!cleanTags.includes(tag as CheckinTag)) {
      cleanTags.push(tag as CheckinTag);
    }
  }

  if (obj.note !== undefined && typeof obj.note !== "string") {
    return { success: false, error: "Note must be text." };
  }
  const note = sanitizeCheckinNote(obj.note);

  return { success: true, data: { mood, tags: cleanTags, note } };
}

export function hasThreeConsecutiveLowDays(checkins: CaregiverCheckinRecord[]): boolean {
  if (checkins.length < 3) return false;
  const byDay = new Map<string, number>();
  for (const c of checkins) {
    const day = String(c.created_at || "").slice(0, 10);
    if (day && !byDay.has(day)) {
      byDay.set(day, Number(c.mood));
    }
  }
  const recentDays = Array.from(byDay.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 3);
  return recentDays.length === 3 && recentDays.every(([, m]) => m <= 2);
}
