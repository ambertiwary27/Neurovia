import { commandRegistry } from "./commandRegistry";
import type { ParsedVoiceCommand, VoiceCommandDefinition } from "../types/voice";

const politeWords = new Set(["please", "can", "could", "would", "you", "kindly", "the", "a", "an", "me", "to"]);

export function normalizeCommand(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(text: string) {
  return normalizeCommand(text).split(" ").filter((word) => !politeWords.has(word)).join(" ");
}

export function levenshteinDistance(a: string, b: string) {
  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const upper = previous[j];
      previous[j] = Math.min(previous[j] + 1, previous[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = upper;
    }
  }
  return previous[b.length];
}

function tokenScore(input: string, pattern: string) {
  const inputTokens = new Set(input.split(" "));
  const patternTokens = pattern.split(" ");
  const overlap = patternTokens.filter((token) => inputTokens.has(token)).length;
  return patternTokens.length ? overlap / patternTokens.length : 0;
}

function similarity(input: string, pattern: string) {
  if (input === pattern) return 1;
  if (input.includes(pattern) || pattern.includes(input)) return 0.94;
  const editScore = 1 - levenshteinDistance(input, pattern) / Math.max(input.length, pattern.length, 1);
  return Math.max(editScore, tokenScore(input, pattern) * 0.9);
}

export function parseVoiceCommand(text: string, registry: VoiceCommandDefinition[] = commandRegistry): ParsedVoiceCommand {
  const normalizedText = normalizeCommand(text);
  const simplified = compact(text);
  let best: { command: VoiceCommandDefinition; confidence: number } | null = null;
  for (const command of registry) {
    for (const pattern of command.patterns) {
      const confidence = Math.max(similarity(normalizedText, normalizeCommand(pattern)), similarity(simplified, compact(pattern)));
      if (!best || confidence > best.confidence) best = { command, confidence };
    }
  }
  if (!best || best.confidence < 0.58) return { command: null, confidence: best?.confidence || 0, normalizedText };
  if (best.confidence < 0.76) return { command: null, confidence: best.confidence, normalizedText, suggestion: best.command };
  return { command: best.command, confidence: best.confidence, normalizedText };
}

export function isAffirmative(text: string) {
  return /^(yes|yeah|yep|confirm|do it|haan|ha|हाँ|হ্যাঁ|হয়|হয়|হোয়|ঐ)$/i.test(normalizeCommand(text));
}

export function isNegative(text: string) {
  return /^(no|nope|cancel|stop|nah|nahi|नहीं|না|নয়|নয়|নহয়|নহয়|নহিং)$/i.test(normalizeCommand(text));
}
