import type { VoiceCommandId, VoiceRole, VoiceView } from "../types/voice";

export type FrontendIntentKind =
  | "REGISTERED_COMMAND"
  | "ACTIVATE_CONTROL"
  | "SET_FIELD"
  | "SELECT_OPTION"
  | "FOCUS_FIELD"
  | "READ_ELEMENT"
  | "UNKNOWN";

export type FrontendIntent = {
  kind: FrontendIntentKind;
  commandId?: VoiceCommandId;
  target?: string;
  value?: string;
  confidence: number;
  source: "rules" | "slm";
};

export type VisibleControl = {
  key: string;
  role: string;
  name: string;
  context: string;
  options?: string[];
};

export type SlmInterpretationRequest = {
  transcript: string;
  view: VoiceView;
  role: VoiceRole;
  language: string;
  commands: Array<{ id: VoiceCommandId; description: string; examples: string[] }>;
  controls: VisibleControl[];
};

