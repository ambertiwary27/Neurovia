import { commandRegistry } from "../commands/commandRegistry";
import type { VoiceCommandId } from "../types/voice";
import type { FrontendIntent, FrontendIntentKind, SlmInterpretationRequest } from "./types";

const DEFAULT_MODEL = "onnx-community/SmolLM2-135M-Instruct-ONNX-MHA";
const allowedKinds = new Set<FrontendIntentKind>(["REGISTERED_COMMAND", "ACTIVATE_CONTROL", "SET_FIELD", "SELECT_OPTION", "FOCUS_FIELD", "READ_ELEMENT", "UNKNOWN"]);
const commandIds = new Set(commandRegistry.map((command) => command.id));

export function parseSlmOutput(raw: string): FrontendIntent {
  try {
    const matches = raw.match(/\{[^{}]+\}/g);
    const parsed = JSON.parse(matches?.[matches.length - 1] || "{}") as Record<string, unknown>;
    const kind = String(parsed.kind || "UNKNOWN") as FrontendIntentKind;
    if (!allowedKinds.has(kind)) throw new Error("Unsupported intent");
    const confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));
    if (kind === "REGISTERED_COMMAND") {
      const commandId = String(parsed.commandId || "") as VoiceCommandId;
      if (!commandIds.has(commandId)) throw new Error("Unknown command");
      return { kind, commandId, confidence, source: "slm" };
    }
    const target = typeof parsed.target === "string" ? parsed.target.trim().slice(0, 180) : undefined;
    const value = typeof parsed.value === "string" ? parsed.value.trim().slice(0, 500) : undefined;
    if (kind !== "UNKNOWN" && !target) throw new Error("Missing target");
    return { kind, target, value, confidence, source: "slm" };
  } catch {
    return { kind: "UNKNOWN", confidence: 0, source: "slm" };
  }
}

export class LocalSlmInterpreter {
  private worker: Worker | null = null;
  private statusCallback: (message: string) => void = () => undefined;
  private pending = new Map<string, { resolve: (intent: FrontendIntent) => void; reject: (error: Error) => void; timeout: ReturnType<typeof setTimeout> }>();
  private unavailable = false;
  readonly model = process.env.NEXT_PUBLIC_VOICE_SLM_MODEL || DEFAULT_MODEL;

  onStatus(callback: (message: string) => void) { this.statusCallback = callback; }

  async interpret(payload: SlmInterpretationRequest) {
    if (this.unavailable) return { kind: "UNKNOWN", confidence: 0, source: "slm" } as FrontendIntent;
    if (!this.worker) {
      this.worker = new Worker(new URL("./slm.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (event: MessageEvent<{ type: string; requestId?: string; text?: string; message?: string }>) => {
        if (event.data.type === "status") { this.statusCallback(event.data.message || "Preparing natural-language understanding."); return; }
        const requestId = event.data.requestId;
        if (!requestId) return;
        const pending = this.pending.get(requestId);
        if (!pending) return;
        this.pending.delete(requestId);
        clearTimeout(pending.timeout);
        if (event.data.type === "result") pending.resolve(parseSlmOutput(event.data.text || ""));
        else {
          this.unavailable = true;
          this.statusCallback("Using fast built-in voice understanding on this device.");
          pending.reject(new Error(event.data.message || "Natural-language understanding failed."));
        }
      };
      this.worker.onerror = () => {
        this.unavailable = true;
        this.statusCallback("Using fast built-in voice understanding on this device.");
        for (const [id, pending] of this.pending) {
          clearTimeout(pending.timeout);
          pending.reject(new Error("The optional local language model is unavailable."));
          this.pending.delete(id);
        }
        this.worker?.terminate();
        this.worker = null;
      };
    }
    const requestId = crypto.randomUUID();
    return new Promise<FrontendIntent>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.pending.delete(requestId);
        this.unavailable = true;
        this.worker?.terminate();
        this.worker = null;
        this.statusCallback("Using fast built-in voice understanding on this device.");
        reject(new Error("Natural-language understanding timed out."));
      }, 15000);
      this.pending.set(requestId, { resolve, reject, timeout });
      this.worker!.postMessage({ type: "interpret", requestId, model: this.model, payload });
    });
  }

  destroy() {
    this.worker?.terminate();
    this.worker = null;
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timeout);
      pending.reject(new Error("Natural-language interpreter stopped."));
    }
    this.pending.clear();
  }
}
