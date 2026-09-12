import { normalizeCommand } from "../commands/commandParser";
import type { FrontendIntent } from "./types";

const trimTarget = (value: string) => value.replace(/^(the|my|this)\s+/i, "").replace(/\s+(button|tab|field|box)$/i, "").trim();

export function parseFrontendInstruction(rawText: string): FrontendIntent | null {
  const text = normalizeCommand(rawText);
  let match = text.match(/^(?:choose|select|pick|answer)\s+(?:the\s+)?(?:option\s+)?(\d+)$/i);
  if (match) return { kind: "ACTIVATE_CONTROL", target: `option ${match[1]}`, confidence: 0.98, source: "rules" };

  match = text.match(/^(?:type|enter|write|fill)\s+(.+?)\s+(?:in|into|inside)\s+(.+)$/i);
  if (match) return { kind: "SET_FIELD", target: trimTarget(match[2]), value: match[1].trim(), confidence: 0.94, source: "rules" };

  match = text.match(/^(?:set|change)\s+(.+?)\s+(?:to|as)\s+(.+)$/i);
  if (match) return { kind: "SET_FIELD", target: trimTarget(match[1]), value: match[2].trim(), confidence: 0.92, source: "rules" };

  match = text.match(/^(?:select|choose)\s+(.+?)\s+(?:for|in|from)\s+(.+)$/i);
  if (match) return { kind: "SELECT_OPTION", target: trimTarget(match[2]), value: match[1].trim(), confidence: 0.9, source: "rules" };

  match = text.match(/^(?:focus|go to|move to)\s+(?:the\s+)?(.+?)\s+(?:field|input|box)$/i);
  if (match) return { kind: "FOCUS_FIELD", target: trimTarget(match[1]), confidence: 0.9, source: "rules" };

  match = text.match(/^(?:read|describe|tell me about)\s+(?:the\s+)?(.+)$/i);
  if (match) return { kind: "READ_ELEMENT", target: trimTarget(match[1]), confidence: 0.86, source: "rules" };

  match = text.match(/^(?:click|tap|press|activate|choose|select|open|show|start|play|mark|check|join|save|submit|continue|next|close|delete|remove|record|connect)\s+(?:the\s+)?(.+)$/i);
  if (match) return { kind: "ACTIVATE_CONTROL", target: trimTarget(match[1]), confidence: 0.88, source: "rules" };

  if (/^(?:close|dismiss|cancel|continue|next|save|submit|confirm)$/i.test(text)) {
    return { kind: "ACTIVATE_CONTROL", target: text, confidence: 0.9, source: "rules" };
  }
  return null;
}

