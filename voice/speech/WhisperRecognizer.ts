import type {
  RecognitionErrorCallback,
  RecognitionStatusCallback,
  SpeechRecognizer,
  TranscriptCallback,
} from "./SpeechRecognizer";

type WhisperOptions = { locale?: string; model?: string; maxRecordingMs?: number };

export class WhisperRecognizer implements SpeechRecognizer {
  private worker: Worker | null = null;
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private listening = false;
  private ready = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private transcriptCallback: TranscriptCallback = () => undefined;
  private errorCallback: RecognitionErrorCallback = () => undefined;
  private statusCallback: RecognitionStatusCallback = () => undefined;
  private initialization: Promise<void> | null = null;
  private finishRecording: Promise<void> | null = null;
  private resolveFinish: (() => void) | null = null;

  private readonly locale: string;
  private readonly model: string;
  private readonly maxRecordingMs: number;

  constructor(options: WhisperOptions = {}) {
    this.locale = options.locale || "en-IN";
    this.model = options.model
      || process.env.NEXT_PUBLIC_WHISPER_MODEL
      || (this.locale.toLowerCase().startsWith("en") ? "onnx-community/whisper-tiny.en" : "onnx-community/whisper-tiny");
    this.maxRecordingMs = options.maxRecordingMs || 12_000;
  }

  onTranscript(callback: TranscriptCallback) { this.transcriptCallback = callback; }
  onError(callback: RecognitionErrorCallback) { this.errorCallback = callback; }
  onStatus(callback: RecognitionStatusCallback) { this.statusCallback = callback; }
  isListening() { return this.listening; }

  private async initialize() {
    if (this.ready) return;
    if (this.initialization) return this.initialization;
    this.initialization = new Promise<void>((resolve, reject) => {
      this.worker = new Worker(new URL("./whisper.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (event: MessageEvent<{ type: string; message?: string; text?: string }>) => {
        if (event.data.type === "status") this.statusCallback(event.data.message || "Loading speech model.");
        if (event.data.type === "ready") { this.ready = true; resolve(); }
        if (event.data.type === "transcript") {
          const text = event.data.text?.trim() || "";
          if (text) this.transcriptCallback({ text, final: true });
          else this.errorCallback({ code: "no-speech", message: "No speech was detected. Please try again." });
          this.resolveFinish?.();
          this.resolveFinish = null;
        }
        if (event.data.type === "error") {
          const error = { code: "model-load-failed" as const, message: `Local speech recognition failed: ${event.data.message || "unknown error"}` };
          this.errorCallback(error);
          this.resolveFinish?.();
          this.resolveFinish = null;
          reject(new Error(error.message));
        }
      };
      this.worker.onerror = (cause) => {
        const error = { code: "model-load-failed" as const, message: "The local speech model could not be loaded. Check your connection or select Browser speech.", cause };
        this.errorCallback(error);
        reject(new Error(error.message));
      };
      this.worker.postMessage({ type: "initialize", model: this.model });
    }).finally(() => { this.initialization = null; });
    return this.initialization;
  }

  async start() {
    if (this.listening) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      const error = { code: "unsupported" as const, message: "Microphone recording is not supported on this browser." };
      this.errorCallback(error);
      throw new Error(error.message);
    }
    await this.initialize();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (cause) {
      const name = cause instanceof DOMException ? cause.name : "";
      const denied = name === "NotAllowedError" || name === "SecurityError";
      const error = {
        code: denied ? "permission-denied" as const : "microphone-unavailable" as const,
        message: denied
          ? "Microphone permission was denied. Allow microphone access in browser settings and try again."
          : "A microphone is unavailable. Check the device and try again.",
        cause,
      };
      this.errorCallback(error);
      throw cause;
    }
    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream);
    this.recorder.ondataavailable = (event) => { if (event.data.size) this.chunks.push(event.data); };
    this.finishRecording = new Promise<void>((resolve) => { this.resolveFinish = resolve; });
    this.recorder.onstop = () => void this.transcribeRecording();
    this.recorder.onerror = () => {
      this.errorCallback({ code: "recognition-failed", message: "Microphone recording failed. Please try again." });
      this.resolveFinish?.();
    };
    this.recorder.start();
    this.listening = true;
    this.statusCallback("Listening. Tap the microphone again when you finish speaking.");
    this.timer = setTimeout(() => void this.stop(), this.maxRecordingMs);
  }

  private async transcribeRecording() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    try {
      const blob = new Blob(this.chunks, { type: this.recorder?.mimeType || "audio/webm" });
      const audio = await this.decodeTo16Khz(blob);
      this.worker?.postMessage({ type: "transcribe", audio, language: this.locale }, [audio.buffer]);
    } catch (cause) {
      this.errorCallback({ code: "recognition-failed", message: "The recorded speech could not be processed.", cause });
      this.resolveFinish?.();
    }
  }

  private async decodeTo16Khz(blob: Blob) {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) throw new Error("Web Audio is unavailable.");
    const context = new AudioContextClass();
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const frameCount = Math.ceil(decoded.duration * 16_000);
    const offline = new OfflineAudioContext(1, frameCount, 16_000);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    await context.close();
    return new Float32Array(rendered.getChannelData(0));
  }

  async stop() {
    if (!this.listening) return;
    this.listening = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.statusCallback("Processing speech on this device.");
    if (this.recorder?.state !== "inactive") this.recorder?.stop();
    await this.finishRecording;
    this.finishRecording = null;
  }

  async destroy() {
    if (this.timer) clearTimeout(this.timer);
    if (this.recorder?.state === "recording") this.recorder.stop();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.worker?.terminate();
    this.worker = null;
    this.stream = null;
    this.listening = false;
  }
}
