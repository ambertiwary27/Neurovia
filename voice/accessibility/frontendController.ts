import { conciseText } from "./accessibilityReader";
import { accessibleControlName, findVisibleControl, visibleOptionByNumber } from "../nlu/controlCatalog";
import type { FrontendIntent } from "../nlu/types";
import type { VoiceActionResult } from "../types/voice";

const riskyWords = /\b(delete|remove|logout|log out|sign out|emergency|withdraw|cancel appointment|stop tracking)\b/i;

export function requiresFrontendConfirmation(intent: FrontendIntent) {
  return intent.kind === "ACTIVATE_CONTROL" && riskyWords.test(`${intent.target || ""} ${intent.value || ""}`);
}

function updateField(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const prototype = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  setter?.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function activate(element: HTMLElement) {
  element.focus({ preventScroll: false });
  element.scrollIntoView({ behavior: "smooth", block: "center" });
  element.click();
}

export async function executeFrontendIntent(intent: FrontendIntent): Promise<VoiceActionResult> {
  if (intent.kind === "UNKNOWN") return { message: "I couldn't find a safe action for that request. Say help to hear what is available here." };

  if (intent.kind === "ACTIVATE_CONTROL" && /^option\s+\d+$/i.test(intent.target || "")) {
    const number = Number((intent.target || "").match(/\d+/)?.[0]);
    const option = visibleOptionByNumber(number);
    if (!option) return { message: `Option ${number} is not available on this screen.` };
    const name = accessibleControlName(option) || `option ${number}`;
    activate(option);
    return { message: `Selected ${name}.` };
  }

  const preferred = intent.kind === "SET_FIELD" || intent.kind === "SELECT_OPTION" || intent.kind === "FOCUS_FIELD" ? "field" : "control";
  const match = findVisibleControl(intent.target || "", preferred);
  if (!match) return { message: `I couldn't find ${intent.target || "that control"} on this screen.` };
  const { element } = match;
  const name = accessibleControlName(element) || intent.target || "control";

  if (intent.kind === "ACTIVATE_CONTROL") {
    activate(element);
    return { message: `Activated ${name}.` };
  }
  if (intent.kind === "FOCUS_FIELD") {
    element.focus();
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    if (element instanceof HTMLInputElement && element.type === "file") element.click();
    return { message: `${name} is ready.` };
  }
  if (intent.kind === "SET_FIELD") {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) return { message: `${name} cannot accept dictated text.` };
    if (["password", "file"].includes(element.type)) return { message: `For privacy and browser security, please enter ${name} manually.` };
    updateField(element, intent.value || "");
    element.focus();
    return { message: `Set ${name}.` };
  }
  if (intent.kind === "SELECT_OPTION") {
    if (element instanceof HTMLSelectElement) {
      const wanted = (intent.value || "").toLowerCase();
      const option = Array.from(element.options).find((item) => item.text.toLowerCase().includes(wanted) || item.value.toLowerCase() === wanted);
      if (!option) return { message: `${intent.value} is not an available choice for ${name}.` };
      element.value = option.value;
      element.dispatchEvent(new Event("change", { bubbles: true }));
      return { message: `Selected ${option.text}.` };
    }
    return { message: `${name} is not a selectable list.` };
  }
  if (intent.kind === "READ_ELEMENT") {
    const owner = element.closest("section, article, [role='dialog'], form") || element;
    return { message: conciseText(owner.textContent || name, 700) };
  }
  return { message: "That action is not available on this screen." };
}

