import { Languages } from "lucide-react";
import { voiceLanguages, voiceUiText } from "../i18n";

export function VoiceLanguageSelector({ language, onChange }: { language: string; onChange: (language: string) => void }) {
  return (
    <label className="voice-language-selector">
      <Languages aria-hidden="true" />
      <span className="sr-only">{voiceUiText(language, "language")}</span>
      <select aria-label={voiceUiText(language, "language")} value={voiceLanguages.some((item) => item.id === language) ? language : "en"} onChange={(event) => onChange(event.target.value)}>
        {voiceLanguages.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select>
    </label>
  );
}
