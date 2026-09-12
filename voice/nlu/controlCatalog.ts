import { normalizeCommand } from "../commands/commandParser";
import type { VisibleControl } from "./types";

const selector = [
  "button",
  "a[href]",
  "input:not([type='hidden'])",
  "textarea",
  "select",
  "[role='button']",
  "[role='tab']",
  "[role='checkbox']",
  "[contenteditable='true']",
].join(",");

function isVisible(element: HTMLElement) {
  const style = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  return style.display !== "none" && style.visibility !== "hidden" && !element.hidden && !element.closest("[inert], [aria-hidden='true']") && rect.width > 0 && rect.height > 0;
}

function interactionRoot() {
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>("[role='dialog']")).filter(isVisible);
  return dialogs[dialogs.length - 1] || document;
}

function textById(ids: string | null) {
  if (!ids) return "";
  return ids.split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ");
}

function associatedLabel(element: HTMLElement) {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
    const direct = element.labels ? Array.from(element.labels).map((label) => label.textContent || "").join(" ") : "";
    if (direct) return direct;
  }
  return element.closest("label")?.textContent || "";
}

export function accessibleControlName(element: HTMLElement) {
  const name =
    element.getAttribute("aria-label") ||
    textById(element.getAttribute("aria-labelledby")) ||
    associatedLabel(element) ||
    element.getAttribute("placeholder") ||
    element.getAttribute("title") ||
    element.textContent ||
    element.getAttribute("name") ||
    "";
  return name.replace(/\s+/g, " ").trim().slice(0, 180);
}

function nearbyContext(element: HTMLElement) {
  const owner = element.closest("[role='dialog'], article, section, form, .reminder, .care-card, .activity-card");
  if (!owner) return "";
  const heading = owner.querySelector("h1,h2,h3,h4,legend,time,b")?.textContent || "";
  return heading.replace(/\s+/g, " ").trim().slice(0, 100);
}

export function collectVisibleControls(limit = 70): VisibleControl[] {
  if (typeof document === "undefined") return [];
  return Array.from(interactionRoot().querySelectorAll<HTMLElement>(selector))
    .filter(isVisible)
    .map((element, index) => {
      const name = accessibleControlName(element);
      const role = element.getAttribute("role") || element.tagName.toLowerCase();
      const options = element instanceof HTMLSelectElement
        ? Array.from(element.options).map((option) => option.text.trim()).filter(Boolean).slice(0, 20)
        : undefined;
      return { key: `control-${index + 1}`, role, name, context: nearbyContext(element), options };
    })
    .filter((control) => Boolean(control.name))
    .slice(0, limit);
}

function tokens(value: string) {
  return new Set(normalizeCommand(value).split(" ").filter((token) => token.length > 1));
}

function scoreName(target: string, candidate: string) {
  const wanted = normalizeCommand(target);
  const available = normalizeCommand(candidate);
  if (!wanted || !available) return 0;
  if (wanted === available) return 1;
  if (available.includes(wanted)) return 0.96;
  if (wanted.includes(available)) return 0.9;
  const wantedTokens = tokens(wanted);
  const candidateTokens = tokens(available);
  const overlap = [...wantedTokens].filter((token) => candidateTokens.has(token)).length;
  return overlap / Math.max(wantedTokens.size, 1);
}

export function findVisibleControl(target: string, preferred?: "field" | "control") {
  if (typeof document === "undefined") return null;
  const elements = Array.from(interactionRoot().querySelectorAll<HTMLElement>(selector)).filter(isVisible);
  let best: { element: HTMLElement; score: number } | null = null;
  for (const element of elements) {
    const isField = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement;
    if (preferred === "field" && !isField) continue;
    if (preferred === "control" && isField && !(element instanceof HTMLInputElement && ["button", "submit", "checkbox", "radio", "file"].includes(element.type))) continue;
    const name = accessibleControlName(element);
    const context = nearbyContext(element);
    const score = Math.max(scoreName(target, name), context ? scoreName(target, `${context} ${name}`) * 0.95 : 0);
    if (!best || score > best.score) best = { element, score };
  }
  return best && best.score >= 0.42 ? best : null;
}

export function visibleOptionByNumber(number: number) {
  if (typeof document === "undefined" || number < 1) return null;
  const scope = document.querySelector<HTMLElement>("[role='dialog']") || document.querySelector<HTMLElement>("main") || document.body;
  const elements = Array.from(scope.querySelectorAll<HTMLElement>("button:not([disabled]), [role='option'], [role='radio']"))
    .filter(isVisible)
    .filter((element) => !/close|voice|settings/i.test(accessibleControlName(element)));
  return elements[number - 1] || null;
}
