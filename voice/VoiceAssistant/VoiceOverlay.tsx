import { Settings2, Volume2, VolumeX, X } from "lucide-react";
import type { RecognitionMode, VoiceState } from "../types/voice";
import { useTranslation, SUPPORTED_LANGUAGES, LANGUAGES_META } from "@/lib/i18n";

export function VoiceOverlay({
  open,
  state,
  transcript,
  response,
  status,
  feedback,
  mode,
  settingsOpen,
  language,
  onClose,
  onToggleFeedback,
  onModeChange,
  onToggleSettings,
  onSelectSuggestion,
  onLanguageChange,
}: {
  open: boolean;
  state: VoiceState;
  transcript: string;
  response: string;
  status: string;
  feedback: boolean;
  mode: RecognitionMode;
  suggestions?: string[];
  settingsOpen: boolean;
  language?: string;
  onClose: () => void;
  onToggleFeedback: () => void;
  onModeChange: (mode: RecognitionMode) => void;
  onToggleSettings: () => void;
  onSelectSuggestion?: (text: string) => void;
  onLanguageChange?: (lang: string) => void;
}) {
  const { lang: appLang, dict } = useTranslation();
  const effectiveLang = language || appLang;
  const v = dict.voice;

  if (!open) return null;

  const defaultChips = v.suggestionChips;

  return (
    <aside className="voice-access-panel" aria-label={v.statusAria}>
      <div className="voice-panel-head">
        <div>
          <strong>{v.overlayTitle}</strong>
          <span className={`voice-state state-${state.toLowerCase()}`}>{state.toLowerCase()}</span>
        </div>
        <div className="voice-panel-actions">
          {onLanguageChange && (
            <select
              aria-label={dict.nav.switchLanguage}
              value={SUPPORTED_LANGUAGES.includes(effectiveLang as any) ? effectiveLang : "en"}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="voice-lang-select text-xs font-semibold border border-line rounded-lg px-2 py-1 bg-surface text-ink"
            >
              {SUPPORTED_LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {LANGUAGES_META[code].nativeName}
                </option>
              ))}
            </select>
          )}
          <button type="button" onClick={onToggleSettings} aria-label={v.settingsAria} aria-expanded={settingsOpen}><Settings2 /></button>
          <button type="button" onClick={onClose} aria-label={v.closeAria}><X /></button>
        </div>
      </div>

      <div className="siri-visual-container" aria-hidden="true">
        <div className={`siri-orb state-${state.toLowerCase()}`}>
          <span className="orb-core" />
        </div>
      </div>

      {(state === "LISTENING" || state === "SPEAKING") && (
        <button type="button" className="voice-stop-btn" onClick={onClose}>
          {v.stopFinishBtn}
        </button>
      )}

      <p className="voice-status" role="status">{status || v.readyPrompt}</p>

      {onSelectSuggestion && (
        <div className="voice-suggestions" aria-label={v.suggestionsAria}>
          <span>{v.tryAskingLabel}</span>
          <div className="voice-chips">
            {defaultChips.map((chip) => (
              <button
                key={chip}
                type="button"
                className="voice-chip"
                onClick={() => onSelectSuggestion(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      )}

      {transcript && <div className="voice-message"><span>{v.youSaidLabel}</span><p>{transcript}</p></div>}
      {response && <div className="voice-message response"><span>{v.responseLabel}</span><p>{response}</p></div>}
      {settingsOpen && (
        <div className="voice-settings">
          <label>
            <span>{v.speechRecLabel}</span>
            <select value={mode} onChange={(event) => onModeChange(event.target.value as RecognitionMode)}>
              <option value="browser">{v.modeBrowser}</option>
              <option value="whisper">{v.modeWhisper}</option>
            </select>
          </label>
          <button type="button" className="voice-feedback-toggle" onClick={onToggleFeedback} aria-pressed={feedback}>
            {feedback ? <Volume2 /> : <VolumeX />}
            {v.feedbackLabel} {feedback ? v.onLabel : v.offLabel}
          </button>
          <div className="voice-model-note" role="note">
            <strong>{v.naturalLanguageTitle}</strong>
            <span>{v.naturalLanguageNote}</span>
          </div>
          <small>{v.whisperPrivacyNote}</small>
        </div>
      )}
    </aside>
  );
}
