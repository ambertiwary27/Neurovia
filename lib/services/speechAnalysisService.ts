/**
 * Neurovia Acoustic & Linguistic Speech Biomarker Analysis
 * 
 * Extracts non-invasive cognitive decline biomarkers from voice interaction transcripts:
 * - Speech tempo / Words Per Minute (WPM)
 * - Hesitation frequency ("um", "uh", "hmm", "er")
 * - Word repetitions (perseveration markers)
 * - Filler word density
 * - Vocabulary richness / Type-Token Ratio (TTR)
 * - Sentence length distribution
 * - Sentiment valence
 */

export type SpeechAnalysisResult = {
  transcript: string;
  durationMs: number;
  wordCount: number;
  wordsPerMinute: number;
  hesitationCount: number;
  hesitationRatePerMin: number;
  repetitionCount: number;
  fillerWordCount: number;
  uniqueWordRatio: number; // 0.0 - 1.0 (TTR)
  avgSentenceLength: number;
  sentimentScore: number; // -1.0 to 1.0
  isFluencyFlagged: boolean;
  observations: string[];
};

const HESITATION_TOKENS = new Set([
  "um", "umm", "uh", "uhh", "er", "err", "hmm", "hm", "ah", "ahh", "...", "…",
  "उम", "अह", "हम्म" // Hindi hesitation tokens
]);

const FILLER_WORDS = new Set([
  "like", "basically", "actually", "you know", "sort of", "kind of", "i mean", "right",
  "मतलब", "जैसे", "तो" // Hindi filler markers
]);

const POSITIVE_WORDS = new Set([
  "good", "great", "happy", "love", "fine", "peaceful", "wonderful", "calm", "well", "pleased",
  "अच्छा", "खुश", "शान्त", "बढ़िया"
]);

const NEGATIVE_WORDS = new Set([
  "sad", "confused", "pain", "worried", "lost", "tired", "afraid", "angry", "bad", "lonely",
  "दुखी", "थका", "परेशान", "डर"
]);

export function analyzeSpeech(transcript: string, durationMs: number): SpeechAnalysisResult {
  const cleanTranscript = (transcript || "").trim();
  const safeDurationMs = Math.max(1000, durationMs);
  const minutes = safeDurationMs / 60000;

  if (!cleanTranscript) {
    return {
      transcript: "",
      durationMs: safeDurationMs,
      wordCount: 0,
      wordsPerMinute: 0,
      hesitationCount: 0,
      hesitationRatePerMin: 0,
      repetitionCount: 0,
      fillerWordCount: 0,
      uniqueWordRatio: 1.0,
      avgSentenceLength: 0,
      sentimentScore: 0,
      isFluencyFlagged: false,
      observations: ["No speech audio recorded."],
    };
  }

  // Tokenize words
  const rawWords = cleanTranscript.toLowerCase().split(/\s+/).filter(Boolean);
  const wordCount = rawWords.length;

  // Words per minute
  const wordsPerMinute = Math.round((wordCount / minutes) * 10) / 10;

  // Hesitations and Fillers
  let hesitationCount = 0;
  let fillerWordCount = 0;
  let repetitionCount = 0;
  let positiveCount = 0;
  let negativeCount = 0;

  for (let i = 0; i < rawWords.length; i++) {
    const word = rawWords[i].replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
    if (!word) continue;

    if (HESITATION_TOKENS.has(word)) {
      hesitationCount++;
    }
    if (FILLER_WORDS.has(word)) {
      fillerWordCount++;
    }
    if (POSITIVE_WORDS.has(word)) {
      positiveCount++;
    }
    if (NEGATIVE_WORDS.has(word)) {
      negativeCount++;
    }

    // Repetition check (consecutive identical words)
    if (i > 0 && word === rawWords[i - 1].replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "") && word.length > 2) {
      repetitionCount++;
    }
  }

  // Type-Token Ratio (Vocabulary richness)
  const uniqueWords = new Set(rawWords.map((w) => w.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "")));
  const uniqueWordRatio = wordCount > 0 ? Math.round((uniqueWords.size / wordCount) * 1000) / 1000 : 1.0;

  // Sentence splitting
  const sentences = cleanTranscript.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avgSentenceLength =
    sentences.length > 0 ? Math.round((wordCount / sentences.length) * 10) / 10 : wordCount;

  // Sentiment
  const sentimentDelta = positiveCount - negativeCount;
  const sentimentScore = wordCount > 0 ? Math.max(-1, Math.min(1, sentimentDelta / Math.max(1, positiveCount + negativeCount))) : 0;

  const hesitationRatePerMin = Math.round((hesitationCount / minutes) * 10) / 10;

  // Clinical observations
  const observations: string[] = [];
  let isFluencyFlagged = false;

  if (wordsPerMinute > 0 && wordsPerMinute < 85 && wordCount >= 6) {
    observations.push("Speech rate is slower than age-expected baseline (<85 WPM), indicating potential verbal processing delay.");
    isFluencyFlagged = true;
  } else if (wordsPerMinute >= 110) {
    observations.push("Speech tempo and articulation rate are brisk and fluent.");
  }

  if (hesitationCount >= 3 || hesitationRatePerMin > 6) {
    observations.push(`Elevated hesitation markers detected (${hesitationCount} pauses/stutters observed), suggesting word-retrieval searching.`);
    isFluencyFlagged = true;
  }

  if (repetitionCount >= 2) {
    observations.push("Noticeable immediate word repetitions detected (perseveration cue).");
    isFluencyFlagged = true;
  }

  if (uniqueWordRatio < 0.55 && wordCount >= 12) {
    observations.push("Constrained lexical diversity (low Type-Token ratio).");
  } else if (uniqueWordRatio >= 0.75) {
    observations.push("Rich vocabulary and varied lexical selection.");
  }

  if (observations.length === 0) {
    observations.push("Verbal fluency, cadence, and expressive clarity are within expected normative ranges.");
  }

  return {
    transcript: cleanTranscript,
    durationMs: safeDurationMs,
    wordCount,
    wordsPerMinute,
    hesitationCount,
    hesitationRatePerMin,
    repetitionCount,
    fillerWordCount,
    uniqueWordRatio,
    avgSentenceLength,
    sentimentScore: Math.round(sentimentScore * 100) / 100,
    isFluencyFlagged,
    observations,
  };
}
