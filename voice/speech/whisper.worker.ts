type WorkerRequest =
  | { type: "initialize"; model: string }
  | { type: "transcribe"; audio: Float32Array; language: string };

type Transcriber = (audio: Float32Array, options?: Record<string, unknown>) => Promise<{ text?: string } | Array<{ text?: string }>>;
let transcriber: Transcriber | null = null;
let loadedModel = "";

// Use the package's official browser entrypoint. The previous `+esm` transform
// could fail inside module workers before the model download began.
const runtimeUrl = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

async function initialize(model: string) {
  if (transcriber && loadedModel === model) return;
  self.postMessage({ type: "status", message: "Downloading the private speech model. This happens only on first use." });
  const transformers = await import(/* webpackIgnore: true */ /* @vite-ignore */ runtimeUrl) as {
    env: { allowLocalModels: boolean; allowRemoteModels: boolean; useBrowserCache: boolean };
    pipeline: (task: string, model: string, options: Record<string, unknown>) => Promise<Transcriber>;
  };
  transformers.env.allowLocalModels = false;
  transformers.env.allowRemoteModels = true;
  transformers.env.useBrowserCache = true;
  const canUseWebGpu = "gpu" in navigator;
  transcriber = await transformers.pipeline("automatic-speech-recognition", model, {
    device: canUseWebGpu ? "webgpu" : "wasm",
    dtype: canUseWebGpu ? "fp16" : "q8",
    progress_callback: (progress: { status?: string; progress?: number }) => {
      if (progress.status === "progress" && typeof progress.progress === "number") {
        self.postMessage({ type: "status", message: `Loading speech model: ${Math.round(progress.progress)}%.` });
      }
    },
  });
  loadedModel = model;
  self.postMessage({ type: "ready" });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  try {
    if (event.data.type === "initialize") {
      await initialize(event.data.model);
      return;
    }
    if (!transcriber) throw new Error("The speech model is not initialized.");
    self.postMessage({ type: "status", message: "Transcribing on this device." });
    const result = await transcriber(event.data.audio, {
      language: event.data.language.startsWith("en") ? "english" : undefined,
      task: "transcribe",
    });
    const text = Array.isArray(result) ? result.map((item) => item.text || "").join(" ") : result.text || "";
    self.postMessage({ type: "transcript", text: text.trim() });
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : "Local speech recognition failed." });
  }
};

export {};
