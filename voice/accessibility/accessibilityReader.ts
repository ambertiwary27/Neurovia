const visible = (element: Element) => {
  const html = element as HTMLElement;
  const style = window.getComputedStyle(html);
  return style.display !== "none" && style.visibility !== "hidden" && !html.hidden && html.getAttribute("aria-hidden") !== "true";
};

export function readMeaningfulPage(root: ParentNode = document) {
  const main = root.querySelector("main") || root;
  const selectors = "h1, h2, h3, [role='status'], [aria-live], main p, main button";
  const seen = new Set<string>();
  const parts: string[] = [];
  main.querySelectorAll(selectors).forEach((element) => {
    if (!visible(element)) return;
    const text = (element.getAttribute("aria-label") || element.textContent || "").replace(/\s+/g, " ").trim();
    if (!text || text.length > 260 || seen.has(text)) return;
    seen.add(text);
    parts.push(text);
  });
  const content = parts.slice(0, 14).join(". ");
  return content || "No readable main content is currently visible.";
}

export function conciseText(text: string, maxCharacters = 900) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxCharacters) return clean;
  const clipped = clean.slice(0, maxCharacters);
  const lastSentence = Math.max(clipped.lastIndexOf("."), clipped.lastIndexOf("!"), clipped.lastIndexOf("?"));
  return `${clipped.slice(0, lastSentence > maxCharacters * 0.6 ? lastSentence + 1 : maxCharacters)} Open the relevant section for more detail.`;
}
