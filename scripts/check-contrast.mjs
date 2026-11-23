#!/usr/bin/env node
/**
 * scripts/check-contrast.mjs
 * Validates WCAG 2.2 contrast compliance for all color token pairs.
 */

function hexToRgb(hex) {
  const cleanHex = hex.replace("#", "");
  const num = parseInt(cleanHex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function getLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrast(hex1, hex2) {
  const rgb1 = hexToRgb(hex1);
  const rgb2 = hexToRgb(hex2);
  const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
  const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (brighter + 0.05) / (darker + 0.05);
}

const TOKENS = {
  sky: "#0099FF",
  skyDeep: "#008CF0",
  sky50: "#F0F9FF",
  sky100: "#DFF2FF",
  sky200: "#BFE6FF",
  bg: "#FAF7F0",
  surface: "#FDFDFE",
  warmBeige: "#F3EBDD",
  softCream: "#FAF7F0",
  cloudyWhite: "#FDFDFE",
  accent: "#E8250E",
  accentHover: "#C81E0A",
  accentPressed: "#B01808",
  onAccent: "#FFFFFF",
  ink: "#172B3A",
  inkSoft: "#4A5E6D",
  link: "#005FA3",
  focus: "#0073BF",
  line: "#E2DACB",
  controlBorder: "#6B7C8A",
  alert: "#B3261E",
  success: "#1E7A4D",
  warning: "#8A5A00",
  navy: "#172B3A",
  deepNavy: "#172B3A",
};

const PAIRS_TO_CHECK = [
  { fg: "ink", bg: "bg", min: 4.5, type: "normal-text" },
  { fg: "deepNavy", bg: "warmBeige", min: 4.5, type: "normal-text" },
  { fg: "deepNavy", bg: "cloudyWhite", min: 4.5, type: "normal-text" },
  { fg: "inkSoft", bg: "bg", min: 4.5, type: "normal-text" },
  { fg: "inkSoft", bg: "sky100", min: 4.5, type: "normal-text" },
  { fg: "link", bg: "bg", min: 4.5, type: "normal-text" },
  { fg: "link", bg: "sky100", min: 4.5, type: "normal-text" },
  { fg: "onAccent", bg: "accent", min: 3.0, type: "large-text-19px-bold" },
  { fg: "onAccent", bg: "accentHover", min: 4.5, type: "normal-text" },
  { fg: "onAccent", bg: "accentPressed", min: 4.5, type: "normal-text" },
  { fg: "focus", bg: "bg", min: 3.0, type: "ui-component" },
  { fg: "controlBorder", bg: "bg", min: 3.0, type: "ui-component" },
  { fg: "alert", bg: "bg", min: 4.5, type: "normal-text" },
  { fg: "onAccent", bg: "alert", min: 4.5, type: "normal-text" },
  { fg: "success", bg: "bg", min: 4.5, type: "normal-text" },
  { fg: "warning", bg: "bg", min: 4.5, type: "normal-text" },
];

console.log("=== NEUROVIA WCAG CONTRAST VERIFICATION ===\n");
let failures = 0;

for (const pair of PAIRS_TO_CHECK) {
  const fgHex = TOKENS[pair.fg];
  const bgHex = TOKENS[pair.bg];
  const ratio = getContrast(fgHex, bgHex);
  const passed = ratio >= pair.min;
  const status = passed ? "PASS" : "FAIL";
  console.log(
    `[${status}] ${pair.fg} (${fgHex}) on ${pair.bg} (${bgHex}) -> ${ratio.toFixed(2)}:1 (required ${pair.min}:1 for ${pair.type})`
  );
  if (!passed) failures++;
}

console.log("\n===========================================");
if (failures === 0) {
  console.log("ALL COLOR CONTRAST CHECKS PASSED (WCAG 2.2 AA compliant)");
  process.exit(0);
} else {
  console.error(`FAILED: ${failures} contrast checks failed.`);
  process.exit(1);
}
