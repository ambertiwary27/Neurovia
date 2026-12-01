export type VoiceState =
  | "IDLE"
  | "LOADING"
  | "LISTENING"
  | "PROCESSING"
  | "EXECUTING"
  | "SPEAKING"
  | "ERROR";

export type VoiceCommandCategory =
  | "navigation"
  | "analysis"
  | "page"
  | "application"
  | "accessibility";

export type VoiceCommandId =
  | "GO_HOME"
  | "GO_BACK"
  | "OPEN_DASHBOARD"
  | "OPEN_ANALYSIS"
  | "OPEN_RESULTS"
  | "OPEN_PROFILE"
  | "OPEN_REMINDERS"
  | "OPEN_GAMES"
  | "OPEN_MEMORIES"
  | "OPEN_VOICE_MEMORIES"
  | "OPEN_FAMILY"
  | "OPEN_PERSONAL_ASSISTANT"
  | "OPEN_MEMORY_PRIVACY"
  | "OPEN_CARE_TEAM"
  | "OPEN_SAFETY"
  | "START_ANALYSIS"
  | "START_RECOMMENDED_GAME"
  | "SHOW_RESULTS"
  | "SHOW_PREVIOUS_RESULTS"
  | "ADD_REMINDER"
  | "UPLOAD_FILE"
  | "SCROLL_UP"
  | "SCROLL_DOWN"
  | "READ_PAGE"
  | "READ_RESULTS"
  | "HELP"
  | "LOGOUT"
  | "SEND_EMERGENCY"
  | "SETTINGS"
  | "ENABLE_VOICE"
  | "DISABLE_VOICE"
  | "REPEAT_LAST_RESPONSE"
  | "SLOW_DOWN"
  | "SPEED_UP";

export type VoiceRole = "patient" | "caregiver" | "doctor";

export type VoiceView =
  | "overview"
  | "progress"
  | "reminders"
  | "games"
  | "care-team"
  | "safety"
  | "daily-activity"
  | "burnout"
  | "emergency-card";

export type RecognitionMode = "whisper" | "browser";

export type TranscriptResult = {
  text: string;
  confidence?: number;
  final: boolean;
};

export type VoiceErrorCode =
  | "permission-denied"
  | "microphone-unavailable"
  | "unsupported"
  | "no-speech"
  | "model-load-failed"
  | "recognition-failed";

export type VoiceRecognitionError = {
  code: VoiceErrorCode;
  message: string;
  cause?: unknown;
};

export type VoiceCommandDefinition = {
  id: VoiceCommandId;
  category: VoiceCommandCategory;
  patterns: string[];
  description: string;
  views?: VoiceView[];
  roles?: VoiceRole[];
  requiresConfirmation?: boolean;
};

export type ParsedVoiceCommand = {
  command: VoiceCommandDefinition | null;
  confidence: number;
  normalizedText: string;
  suggestion?: VoiceCommandDefinition;
};

export type VoiceActionResult = {
  message: string;
  announcement?: string;
};

export type VoiceAction = () => VoiceActionResult | Promise<VoiceActionResult>;
export type VoiceActionMap = Partial<Record<VoiceCommandId, VoiceAction>>;

export type VoiceAssistantContext = {
  view: VoiceView;
  role: VoiceRole;
  language: string;
  locale: string;
  pageSummary: string;
  resultsSummary: string;
  actions: VoiceActionMap;
  converse?: (transcript: string) => VoiceActionResult | Promise<VoiceActionResult>;
  onLanguageChange?: (language: string) => void | Promise<void>;
};
