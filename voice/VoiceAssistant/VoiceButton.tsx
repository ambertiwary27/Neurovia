import { Mic, Square } from "lucide-react";
import type { VoiceState } from "../types/voice";
import { voiceUiText } from "../i18n";
import { useTranslation } from "@/lib/i18n";

export function VoiceButton({ state, language, onActivate }: { state: VoiceState; language?: string; onActivate: () => void }) {
  const { lang: appLang, dict } = useTranslation();
  const effectiveLang = language || appLang;
  const v = dict.voice;
  const active = state === "LISTENING";
  const busy = ["LOADING", "PROCESSING", "EXECUTING"].includes(state);
  const label = active ? v.stopListeningAria : busy ? voiceUiText(effectiveLang, "processing") : v.buttonActivateAria;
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
      <span>{active ? v.buttonStop : state === "LOADING" ? voiceUiText(effectiveLang, "processing") : v.buttonVoice}</span>
    </button>
  );
}
