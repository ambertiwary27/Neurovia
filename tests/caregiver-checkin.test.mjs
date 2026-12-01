import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import {
  validateCaregiverCheckinInput,
  hasThreeConsecutiveLowDays,
} from "../lib/checkins.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Caregiver Check-In Validation & Render", () => {
  let viteServer = null;

  afterEach(async () => {
    if (viteServer) {
      await viteServer.close();
      viteServer = null;
    }
  });

  it("rejects out-of-range mood, unknown tags, and non-string note", () => {
    assert.equal(validateCaregiverCheckinInput({ mood: 0 }).success, false);
    assert.equal(validateCaregiverCheckinInput({ mood: 6 }).success, false);
    assert.equal(validateCaregiverCheckinInput({ mood: 2.5 }).success, false);
    assert.equal(
      validateCaregiverCheckinInput({ mood: 3, tags: ["unknown_tag"] }).success,
      false
    );
    assert.equal(
      validateCaregiverCheckinInput({ mood: 3, note: 12345 }).success,
      false
    );
  });

  it("sanitizes control characters and truncates notes to 500 characters", () => {
    const longNote = "a".repeat(600);
    const res = validateCaregiverCheckinInput({
      mood: 4,
      tags: ["calm", "grateful"],
      note: `hello\u0000\u0007 ${longNote}`,
    });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.mood, 4);
      assert.deepEqual(res.data.tags, ["calm", "grateful"]);
      assert.equal(res.data.note.length, 500);
      assert.ok(!res.data.note.includes("\u0000"));
    }
  });

  it("detects 3 consecutive low days (mood <= 2)", () => {
    assert.equal(
      hasThreeConsecutiveLowDays([
        { id: 1, mood: 2, tags: [], note: "", created_at: "2026-12-01T10:00:00Z" },
        { id: 2, mood: 1, tags: [], note: "", created_at: "2026-11-30T10:00:00Z" },
        { id: 3, mood: 2, tags: [], note: "", created_at: "2026-11-29T10:00:00Z" },
      ]),
      true
    );
    assert.equal(
      hasThreeConsecutiveLowDays([
        { id: 1, mood: 3, tags: [], note: "", created_at: "2026-12-01T10:00:00Z" },
        { id: 2, mood: 1, tags: [], note: "", created_at: "2026-11-30T10:00:00Z" },
        { id: 3, mood: 2, tags: [], note: "", created_at: "2026-11-29T10:00:00Z" },
      ]),
      false
    );
  });

  it("renders CaregiverCheckIn with 5 labeled mood buttons and 3-low-days notice", async () => {
    viteServer = await createServer({
      appType: "custom",
      configFile: false,
      root,
      resolve: { alias: { "@": root } },
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, hmr: false },
    });
    const { CaregiverCheckIn } = await viteServer.ssrLoadModule(
      "/components/dashboard/CaregiverCheckIn.tsx"
    );
    const html = renderToStaticMarkup(
      React.createElement(CaregiverCheckIn, {
        checkins: [
          { id: 1, mood: 2, tags: ["tired"], note: "Long day", created_at: "2026-12-01T10:00:00Z" },
          { id: 2, mood: 1, tags: ["stressed"], note: "", created_at: "2026-11-30T10:00:00Z" },
          { id: 3, mood: 2, tags: [], note: "", created_at: "2026-11-29T10:00:00Z" },
        ],
        onSave: async () => {},
        onOpenBurnout: () => {},
      })
    );
    assert.match(html, /How are you feeling after today/);
    assert.match(html, /1\. Very low/);
    assert.match(html, /5\. Strong/);
    assert.match(html, /Open burnout check-in/);
    assert.match(html, /Last 7 check-ins/);
  });
});
