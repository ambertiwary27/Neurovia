export interface SpeechSynthesizer {
  speak(text: string, options?: { locale?: string; rate?: number }): Promise<void>;
  stop(): void;
  pause(): void;
  resume(): void;
  setEnabled(enabled: boolean): void;
  isEnabled(): boolean;
  setRate(rate: number): void;
  getRate(): number;
}

export class BrowserSpeechSynthesizer implements SpeechSynthesizer {
  private enabled = true;
  private rate = 0.92;

  setEnabled(enabled: boolean) { this.enabled = enabled; if (!enabled) this.stop(); }
  isEnabled() { return this.enabled; }
  setRate(rate: number) { this.rate = Math.min(1.5, Math.max(0.6, rate)); }
  getRate() { return this.rate; }
  stop() { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }
  pause() { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.pause(); }
  resume() { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.resume(); }

  async speak(text: string, options: { locale?: string; rate?: number } = {}) {
    if (!this.enabled || !text.trim()) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      throw new Error("Spoken feedback is not supported by this browser.");
    }
    this.stop();
    await new Promise<void>((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = options.locale || "en-IN";
      utterance.rate = options.rate || this.rate;
      const voices = window.speechSynthesis.getVoices();
      const matchingVoice = voices.find((voice) => voice.lang.toLowerCase() === utterance.lang.toLowerCase())
        || voices.find((voice) => voice.lang.toLowerCase().startsWith(utterance.lang.slice(0, 2).toLowerCase()))
        || null;
      // Some devices expose voices asynchronously. Let the browser choose in
      // that case; when a voice list is available, report an honest fallback
      // instead of speaking a different language unexpectedly.
      if (voices.length > 0 && !matchingVoice) {
        reject(new Error(`No installed speech voice supports ${utterance.lang}.`));
        return;
      }
      utterance.voice = matchingVoice;
      utterance.onend = () => resolve();
      utterance.onerror = (event) => event.error === "canceled" ? resolve() : reject(new Error("Spoken feedback failed."));
      window.speechSynthesis.speak(utterance);
    });
  }
}

let sharedSynthesizer: BrowserSpeechSynthesizer | null = null;
export function getSpeechSynthesizer() {
  if (!sharedSynthesizer) sharedSynthesizer = new BrowserSpeechSynthesizer();
  return sharedSynthesizer;
}
