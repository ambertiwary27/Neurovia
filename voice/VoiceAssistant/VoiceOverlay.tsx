import { Settings2, Volume2, VolumeX, X } from "lucide-react";
import type { RecognitionMode, VoiceState } from "../types/voice";

export function VoiceOverlay({
  open,
  state,
  transcript,
  response,
  status,
  feedback,
  mode,
  suggestions,
  settingsOpen,
  language = "en",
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
  if (!open) return null;

  const isHindi = language === "hi";
  const defaultChips = isHindi
    ? [
        "न्यूरोविया कौन है?",
        "तुम क्या कर सकते हो?",
        "मेरे रिमाइंडर क्या हैं?",
        "कोई खेल सुझाओ",
        "मेरा परिवार",
      ]
    : [
        "Who is Neurovia?",
        "What can you do?",
        "What are my reminders?",
        "Recommend a game",
        "Who is in my family?",
      ];

  return (
    <aside className="voice-access-panel" aria-label="Voice assistant status">
      <div className="voice-panel-head">
        <div>
          <strong>{isHindi ? "वॉइस सहायक" : "Voice Assistant"}</strong>
          <span className={`voice-state state-${state.toLowerCase()}`}>{state.toLowerCase()}</span>
        </div>
        <div className="voice-panel-actions">
          {onLanguageChange && (
            <div className="voice-quick-lang" role="group" aria-label="Language selector">
              <button
                type="button"
                className={!isHindi ? "active" : ""}
                onClick={() => onLanguageChange("en")}
              >
                EN
              </button>
              <button
                type="button"
                className={isHindi ? "active" : ""}
                onClick={() => onLanguageChange("hi")}
              >
                हिन्दी
              </button>
            </div>
          )}
          <button type="button" onClick={onToggleSettings} aria-label="Voice settings" aria-expanded={settingsOpen}><Settings2 /></button>
          <button type="button" onClick={onClose} aria-label="Close voice assistant panel"><X /></button>
        </div>
      </div>

      <div className="siri-visual-container" aria-hidden="true">
        <div className={`siri-orb state-${state.toLowerCase()}`}>
          <span className="orb-core" />
        </div>
      </div>

      {(state === "LISTENING" || state === "SPEAKING") && (
        <button type="button" className="voice-stop-btn" onClick={onClose}>
          {isHindi ? "बातचीत समाप्त करें (Stop)" : "Stop / Finish Conversation"}
        </button>
      )}

      <p className="voice-status" role="status">{status || (isHindi ? "तैयार। बोलिए या नीचे दिए गए किसी प्रश्न पर टैप करें।" : "Ready. Speak freely or tap a question below.")}</p>

      {onSelectSuggestion && (
        <div className="voice-suggestions" aria-label="Suggested things to say">
          <span>{isHindi ? "यह पूछकर देखें:" : "Try asking:"}</span>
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

      {transcript && <div className="voice-message"><span>You said</span><p>{transcript}</p></div>}
      {response && <div className="voice-message response"><span>Response</span><p>{response}</p></div>}
      {settingsOpen && (
        <div className="voice-settings">
          <label>
            <span>Speech recognition</span>
            <select value={mode} onChange={(event) => onModeChange(event.target.value as RecognitionMode)}>
              <option value="browser">Browser speech (recommended)</option>
              <option value="whisper">Local Whisper (private download)</option>
            </select>
          </label>
          <button type="button" className="voice-feedback-toggle" onClick={onToggleFeedback} aria-pressed={feedback}>
            {feedback ? <Volume2 /> : <VolumeX />}
            Voice feedback: {feedback ? "ON" : "OFF"}
          </button>
          <div className="voice-model-note" role="note">
            <strong>Natural language</strong>
            <span>Fast built-in understanding handles conversation first. A lightweight SmolLM2 model is used only for unusual action requests.</span>
          </div>
          <small>Local Whisper downloads a model on first use and processes speech on this device. Audio and transcripts are not stored.</small>
        </div>
      )}
    </aside>
  );
}
