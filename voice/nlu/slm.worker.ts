import type { SlmInterpretationRequest } from "./types";

type Generator = (messages: Array<{ role: string; content: string }>, options: Record<string, unknown>) => Promise<unknown>;
type WorkerRequest = { type: "interpret"; requestId: string; model: string; payload: SlmInterpretationRequest };

// Use the official browser entrypoint rather than the CDN's transformed `+esm`
// build, which is unreliable in module workers on some browsers.
const runtimeUrl = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
let generator: Generator | null = null;
let loadedModel = "";

async function initialize(model: string) {
  if (generator && loadedModel === model) return;
  self.postMessage({ type: "status", message: "Loading the natural-language model. The first use may take a few minutes." });
  const transformers = await import(/* webpackIgnore: true */ /* @vite-ignore */ runtimeUrl) as {
    env: { allowLocalModels: boolean; allowRemoteModels: boolean; useBrowserCache: boolean };
    pipeline: (task: string, model: string, options: Record<string, unknown>) => Promise<Generator>;
  };
  transformers.env.allowLocalModels = false;
  transformers.env.allowRemoteModels = true;
  transformers.env.useBrowserCache = true;
  const canUseWebGpu = "gpu" in navigator;
  generator = await transformers.pipeline("text-generation", model, {
    device: canUseWebGpu ? "webgpu" : "wasm",
    dtype: "q4",
    progress_callback: (progress: { status?: string; progress?: number }) => {
      if (progress.status === "progress" && typeof progress.progress === "number") {
        self.postMessage({ type: "status", message: `Loading language model: ${Math.round(progress.progress)}%.` });
      }
    },
  });
  loadedModel = model;
  self.postMessage({ type: "status", message: "Natural-language model ready." });
}

function generatedText(result: unknown): string {
  if (typeof result === "string") return result;
  if (Array.isArray(result)) return generatedText(result[result.length - 1]);
  if (result && typeof result === "object") {
    const record = result as Record<string, unknown>;
    if (record.generated_text !== undefined) return generatedText(record.generated_text);
    if (record.content !== undefined) return generatedText(record.content);
  }
  return "";
}

function promptFor(payload: SlmInterpretationRequest) {
  return JSON.stringify({
    user_request: payload.transcript,
    current_view: payload.view,
    account_role: payload.role,
    interface_language: payload.language,
    registered_commands: payload.commands,
    visible_controls: payload.controls,
  });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { requestId, model, payload } = event.data;
  try {
    await initialize(model);
    const system = `You are Neurovia's private voice intent router. Interpret natural speech, including polite or conversational wording. Never answer medical questions and never invent a UI action. Choose only a registered command or a currently visible control. Return ONLY one compact JSON object using one of these schemas: {"kind":"REGISTERED_COMMAND","commandId":"ID","confidence":0.0}; {"kind":"ACTIVATE_CONTROL","target":"visible accessible name","confidence":0.0}; {"kind":"SET_FIELD","target":"field name","value":"dictated value","confidence":0.0}; {"kind":"SELECT_OPTION","target":"select name","value":"option","confidence":0.0}; {"kind":"FOCUS_FIELD","target":"field name","confidence":0.0}; {"kind":"READ_ELEMENT","target":"visible section or control","confidence":0.0}; {"kind":"UNKNOWN","confidence":0.0}. Never output code.`;
    const result = await generator!([
      { role: "system", content: system },
      { role: "user", content: promptFor(payload) },
    ], { max_new_tokens: 90, do_sample: false, repetition_penalty: 1.05 });
    self.postMessage({ type: "result", requestId, text: generatedText(result) });
  } catch (error) {
    self.postMessage({ type: "error", requestId, message: error instanceof Error ? error.message : "The local language model could not understand the request." });
  }
};

export {};
