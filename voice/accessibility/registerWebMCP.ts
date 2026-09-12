import type { VoiceActionMap, VoiceView } from "../types/voice";

type ModelContextTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (input: Record<string, unknown>) => Promise<{ content: Array<{ type: "text"; text: string }> }>;
};

type ModelContext = {
  registerTool(tool: ModelContextTool): { unregister?: () => void } | void;
};

const actionForDestination: Record<string, keyof VoiceActionMap> = {
  home: "GO_HOME",
  progress: "OPEN_ANALYSIS",
  reminders: "OPEN_REMINDERS",
  games: "OPEN_GAMES",
  care_team: "OPEN_CARE_TEAM",
  safety: "OPEN_SAFETY",
};

export function registerVoiceWebMCP(actions: VoiceActionMap, getView: () => VoiceView, getSummary: () => string) {
  if (typeof document === "undefined") return () => undefined;
  const modelContext = (document as Document & { modelContext?: ModelContext }).modelContext;
  if (!modelContext?.registerTool) return () => undefined;
  const registrations: Array<{ unregister?: () => void } | void> = [];
  registrations.push(modelContext.registerTool({
    name: "navigate_neurovia",
    description: "Navigate to an existing Neurovia frontend view using the same application actions as the visible UI.",
    inputSchema: {
      type: "object",
      properties: { destination: { type: "string", enum: Object.keys(actionForDestination) } },
      required: ["destination"],
      additionalProperties: false,
    },
    execute: async ({ destination }) => {
      const action = actions[actionForDestination[String(destination)]];
      const result = action ? await action() : { message: "That Neurovia view is unavailable for this account." };
      return { content: [{ type: "text", text: result.message }] };
    },
  }));
  registrations.push(modelContext.registerTool({
    name: "read_neurovia_view",
    description: "Return a concise accessible summary of the signed-in user's current Neurovia view.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => ({ content: [{ type: "text", text: `${getView()}: ${getSummary()}` }] }),
  }));
  return () => registrations.forEach((registration) => registration?.unregister?.());
}
