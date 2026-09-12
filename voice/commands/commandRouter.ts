import type { VoiceActionMap, VoiceActionResult, VoiceCommandDefinition, VoiceRole, VoiceView } from "../types/voice";

export type CommandExecution =
  | { status: "executed"; result: VoiceActionResult }
  | { status: "unavailable"; result: VoiceActionResult };

export async function routeVoiceCommand(
  command: VoiceCommandDefinition,
  context: { view: VoiceView; role: VoiceRole; actions: VoiceActionMap },
): Promise<CommandExecution> {
  if (command.roles && !command.roles.includes(context.role)) {
    return { status: "unavailable", result: { message: "That action is not available for this account." } };
  }
  if (command.views && !command.views.includes(context.view)) {
    return { status: "unavailable", result: { message: "That action is not available on this page." } };
  }
  const action = context.actions[command.id];
  if (!action) {
    return { status: "unavailable", result: { message: "That action is not available on this page." } };
  }
  return { status: "executed", result: await action() };
}
