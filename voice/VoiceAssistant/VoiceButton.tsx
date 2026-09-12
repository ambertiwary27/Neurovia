import { Mic, Square } from "lucide-react";
import type { VoiceState } from "../types/voice";
import { voiceUiText } from "../i18n";

export function VoiceButton({ state, language = "en", onActivate }: { state: VoiceState; language?: string; onActivate: () => void }) {
  const active = state === "LISTENING";
  const busy = ["LOADING", "PROCESSING", "EXECUTING"].includes(state);
  const label = active ? (language === "en" ? "Stop listening" : voiceUiText(language, "listening")) : busy ? voiceUiText(language, "processing") : "Activate voice assistant";
  return (
    <button
      type="button"
      className={`voice-access-button${active ? " is-listening" : ""}${state === "ERROR" ? " has-error" : ""}`}
      onClick={onActivate}
      aria-label={label}
      aria-pressed={active}
      disabled={busy}
    >
      {active ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
      <span>{active ? "Stop" : state === "LOADING" ? voiceUiText(language, "processing") : "Voice"}</span>
    </button>
  );
}
