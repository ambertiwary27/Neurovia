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
      // Graceful text-only fallback: avoid throwing uncaught errors when speech synthesis is unavailable
      return;
    }
    this.stop();
    await new Promise<void>((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = options.locale || "en-IN";
      utterance.rate = options.rate || this.rate;
      const voices = window.speechSynthesis.getVoices();
      const targetLang = (options.locale || "en-IN").toLowerCase();
      const langPrefix = targetLang.slice(0, 2);

      const isNatural = (v: SpeechSynthesisVoice) =>
        /natural|neural|google|siri|samantha|heera|kalpana|veena/i.test(v.name);

      const matchingVoice =
        voices.find((v) => v.lang.toLowerCase() === targetLang && isNatural(v)) ||
        voices.find((v) => v.lang.toLowerCase() === targetLang) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix) && isNatural(v)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en") && isNatural(v)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
        voices[0] ||
        null;

      if (matchingVoice) {
        utterance.voice = matchingVoice;
      }
      utterance.onend = () => resolve();
      utterance.onerror = (event) => event.error === "canceled" ? resolve() : resolve();
      window.speechSynthesis.speak(utterance);
    });
  }
}

let sharedSynthesizer: BrowserSpeechSynthesizer | null = null;
export function getSpeechSynthesizer() {
  if (!sharedSynthesizer) sharedSynthesizer = new BrowserSpeechSynthesizer();
  return sharedSynthesizer;
}
