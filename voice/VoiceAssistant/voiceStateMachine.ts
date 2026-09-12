import type { VoiceState } from "../types/voice";

export const voiceTransitions: Record<VoiceState, VoiceState[]> = {
  IDLE: ["LOADING", "LISTENING", "SPEAKING", "ERROR"],
  LOADING: ["LISTENING", "ERROR", "IDLE"],
  LISTENING: ["PROCESSING", "ERROR", "IDLE"],
  PROCESSING: ["EXECUTING", "SPEAKING", "ERROR", "IDLE"],
  EXECUTING: ["SPEAKING", "ERROR", "IDLE"],
  SPEAKING: ["IDLE", "LOADING", "ERROR"],
  ERROR: ["IDLE", "LOADING", "SPEAKING"],
};

export function canTransitionVoiceState(from: VoiceState, to: VoiceState) {
  return from === to || voiceTransitions[from].includes(to);
}
