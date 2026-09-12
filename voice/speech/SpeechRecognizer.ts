import type { RecognitionMode, TranscriptResult, VoiceRecognitionError } from "../types/voice";

export type TranscriptCallback = (result: TranscriptResult) => void;
export type RecognitionErrorCallback = (error: VoiceRecognitionError) => void;
export type RecognitionStatusCallback = (message: string) => void;

export interface SpeechRecognizer {
  start(): Promise<void>;
  stop(): Promise<void>;
  destroy(): Promise<void>;
  isListening(): boolean;
  onTranscript(callback: TranscriptCallback): void;
  onError(callback: RecognitionErrorCallback): void;
  onStatus(callback: RecognitionStatusCallback): void;
}

export async function createSpeechRecognizer(
  mode: RecognitionMode,
  locale: string,
): Promise<SpeechRecognizer> {
  if (mode === "browser") {
    const { BrowserSpeechRecognizer } = await import("./WebSpeechRecognizer");
    return new BrowserSpeechRecognizer(locale);
  }
  const { WhisperRecognizer } = await import("./WhisperRecognizer");
  return new WhisperRecognizer({ locale });
}
