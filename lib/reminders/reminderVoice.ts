/**
 * Neurovia Reminder Spoken Announcement Service
 *
 * Provides voice announcement phrasing and scheduling detection
 * when a patient's reminder time arrives.
 */

export type ReminderItem = {
  id: number;
  title: string;
  note?: string;
  due_at: string;
  type?: string;
  completed?: number | boolean;
};

/**
 * Formats the exact spoken announcement sentence for a reminder.
 * Matches requested semantic patterns:
 * • Medicine reminder → "It's time to take your medicine."
 * • Dinner reminder → "It's time for dinner."
 * • Breakfast reminder → "It's time for breakfast."
 * • Doctor appointment → "It's time for your doctor appointment."
 * • Exercise/walk reminder → "It's time for your exercise."
 * • Any custom task → "It's time to [task]."
 */
export function formatReminderAnnouncement(
  reminder: { title: string; type?: string; note?: string },
  language = "en"
): string {
  const rawTitle = (reminder.title || "").trim();
  const rawType = (reminder.type || "").trim().toLowerCase();

  // Strip trailing "reminder" / "reminders" if present (e.g. "Medicine reminder", "Water plants reminder")
  const strippedTitle = rawTitle.replace(/\s+reminders?$/i, "").trim();
  const lower = strippedTitle.toLowerCase();

  // If language is Hindi
  if (language === "hi") {
    if (
      lower.includes("medicine") ||
      lower.includes("medication") ||
      lower.includes("दवा") ||
      lower.includes("pill") ||
      lower.includes("tablet") ||
      rawType === "medicine" ||
      rawType === "medication"
    ) {
      return "दवा लेने का समय हो गया है।";
    }
    if (lower.includes("dinner") || lower.includes("रात का खाना") || rawType === "dinner") {
      return "रात के खाने का समय हो गया है।";
    }
    if (lower.includes("breakfast") || lower.includes("नाश्ता") || rawType === "breakfast") {
      return "नाश्ते का समय हो गया है।";
    }
    if (
      lower.includes("doctor") ||
      lower.includes("appointment") ||
      lower.includes("डॉक्टर") ||
      rawType === "doctor" ||
      rawType === "appointment"
    ) {
      return "डॉक्टर से मिलने का समय हो गया है।";
    }
    if (
      lower.includes("exercise") ||
      lower.includes("walk") ||
      lower.includes("व्यायाम") ||
      lower.includes("टहल") ||
      rawType === "exercise" ||
      rawType === "walk"
    ) {
      return "व्यायाम करने का समय हो गया है।";
    }
  }

  // 1. Medicine / Medication / Pills / Tablets
  if (
    lower.includes("medicine") ||
    lower.includes("medication") ||
    lower.includes("pill") ||
    lower.includes("tablet") ||
    rawType === "medicine" ||
    rawType === "medication"
  ) {
    return "It's time to take your medicine.";
  }

  // 2. Dinner / Supper
  if (lower === "dinner" || lower === "have dinner" || lower.includes("dinner") || rawType === "dinner") {
    return "It's time for dinner.";
  }

  // 3. Breakfast
  if (lower === "breakfast" || lower === "have breakfast" || lower.includes("breakfast") || rawType === "breakfast") {
    return "It's time for breakfast.";
  }

  // 4. Lunch
  if (lower === "lunch" || lower === "have lunch" || lower.includes("lunch") || rawType === "lunch") {
    return "It's time for lunch.";
  }

  // 5. Doctor appointment / Clinic visit / Hospital
  if (
    lower.includes("doctor") ||
    lower.includes("appointment") ||
    lower.includes("clinic") ||
    lower.includes("hospital") ||
    rawType === "doctor" ||
    rawType === "appointment"
  ) {
    return "It's time for your doctor appointment.";
  }

  // 6. Exercise / Walk / Workout / Yoga / Stretch
  if (
    lower.includes("exercise") ||
    lower.includes("walk") ||
    lower.includes("workout") ||
    lower.includes("yoga") ||
    lower.includes("stretch") ||
    rawType === "exercise" ||
    rawType === "walk"
  ) {
    return "It's time for your exercise.";
  }

  // 7. Custom task: "It's time to [task]."
  // If title already starts with "it's time to " or "it is time to " or "it's time for "
  if (/^it'?s\s+time\s+(?:to|for)\s+/i.test(strippedTitle)) {
    return strippedTitle.endsWith(".") ? strippedTitle : `${strippedTitle}.`;
  }
  if (/^time\s+(?:to|for)\s+/i.test(strippedTitle)) {
    const rest = strippedTitle.replace(/^time\s+(?:to|for)\s+/i, "");
    return `It's time to ${rest.endsWith(".") ? rest.slice(0, -1) : rest}.`;
  }

  const clean = strippedTitle.replace(/[.!?]+$/, "").trim();
  let task = clean;

  // If first word starts with uppercase, lowercase it unless it's a known proper noun/honorific
  if (/^[A-Z][a-z]/.test(task) && !/^(?:Dr|Doctor|Mr|Mrs|Ms|Maya|Arun|Nikhil|Simran)\b/i.test(task)) {
    task = task.charAt(0).toLowerCase() + task.slice(1);
  }

  return `It's time to ${task}.`;
}

/**
 * Checks if a reminder is currently due and eligible for announcement.
 *
 * @param reminder The reminder item to inspect
 * @param now Current timestamp in ms (defaults to Date.now())
 * @param announcedIds Set of reminder IDs that have already been announced
 * @param graceWindowMs Maximum age in ms for a reminder to be announced (default: 2 minutes)
 */
export function isReminderDue(
  reminder: ReminderItem,
  now: number = Date.now(),
  announcedIds: Set<number> = new Set(),
  graceWindowMs: number = 2 * 60 * 1000
): boolean {
  if (reminder.completed) return false;
  if (announcedIds.has(reminder.id)) return false;

  const dueTime = new Date(reminder.due_at).getTime();
  if (isNaN(dueTime)) return false;

  // Reminder time has arrived if now >= dueTime and within the grace window
  return now >= dueTime && now - dueTime <= graceWindowMs;
}

/**
 * Filters a list of reminders and returns only those currently due for voice announcement.
 */
export function getDueReminders(
  reminders: ReminderItem[],
  now: number = Date.now(),
  announcedIds: Set<number> = new Set(),
  graceWindowMs: number = 2 * 60 * 1000
): ReminderItem[] {
  return (reminders || []).filter((r) => isReminderDue(r, now, announcedIds, graceWindowMs));
}
