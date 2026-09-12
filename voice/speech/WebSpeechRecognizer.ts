import type {
  RecognitionErrorCallback,
  RecognitionStatusCallback,
  SpeechRecognizer,
  TranscriptCallback,
} from "./SpeechRecognizer";

type BrowserRecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }> & { isFinal?: boolean }>;
};

type BrowserRecognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: BrowserRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string; message?: string }) => void) | null;
  onnomatch: (() => void) | null;
};

type RecognitionWindow = Window & {
  SpeechRecognition?: new () => BrowserRecognition;
  webkitSpeechRecognition?: new () => BrowserRecognition;
};

export class BrowserSpeechRecognizer implements SpeechRecognizer {
  private recognition: BrowserRecognition | null = null;
  private listening = false;
  private transcriptCallback: TranscriptCallback = () => undefined;
  private errorCallback: RecognitionErrorCallback = () => undefined;
  private statusCallback: RecognitionStatusCallback = () => undefined;

  constructor(private readonly locale = "en-IN") {}

  onTranscript(callback: TranscriptCallback) { this.transcriptCallback = callback; }
  onError(callback: RecognitionErrorCallback) { this.errorCallback = callback; }
  onStatus(callback: RecognitionStatusCallback) { this.statusCallback = callback; }
  isListening() { return this.listening; }

  async start() {
    if (typeof window === "undefined") throw new Error("Speech recognition requires a browser.");
    const speechWindow = window as RecognitionWindow;
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      const error = { code: "unsupported" as const, message: "Browser speech recognition is not supported on this device. Select Local Whisper instead." };
      this.errorCallback(error);
      throw new Error(error.message);
    }
    if (this.listening) return;
    const recognition = new Recognition();
    this.recognition = recognition;
    recognition.lang = this.locale;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const candidate = last?.[0];
      if (!candidate?.transcript) return;
      this.transcriptCallback({
        text: candidate.transcript.trim(),
        confidence: candidate.confidence,
        final: last.isFinal !== false,
      });
    };
    recognition.onnomatch = () => this.errorCallback({ code: "no-speech", message: "I could not understand the speech. Please try again." });
    recognition.onerror = (event) => {
      const denied = event.error === "not-allowed" || event.error === "service-not-allowed";
      this.errorCallback({
        code: denied ? "permission-denied" : event.error === "no-speech" ? "no-speech" : "recognition-failed",
        message: denied
          ? "Microphone permission was denied. Allow microphone access in browser settings and try again."
          : event.error === "no-speech"
            ? "No speech was detected. Please try again."
            : "Speech recognition failed. Please try again or select Local Whisper.",
      });
    };
    recognition.onend = () => { this.listening = false; this.statusCallback("Stopped listening."); };
    this.listening = true;
    this.statusCallback("Listening.");
    try {
      recognition.start();
    } catch (cause) {
      this.listening = false;
      const error = { code: "recognition-failed" as const, message: "Speech recognition could not start.", cause };
      this.errorCallback(error);
      throw cause;
    }
  }

  async stop() {
    if (!this.listening) return;
    this.recognition?.stop();
    this.listening = false;
  }

  async destroy() {
    this.recognition?.abort();
    this.recognition = null;
    this.listening = false;
  }
}
