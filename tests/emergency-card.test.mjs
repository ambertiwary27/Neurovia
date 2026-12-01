import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import {
  formatEmergencyCardPrintLines,
  validateEmergencyCardInput,
} from "../lib/emergency-card.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Feature 3: Emergency Card", () => {
  let viteServer = null;

  afterEach(async () => {
    if (viteServer) {
      await viteServer.close();
      viteServer = null;
    }
  });

  it("validates lengths, strips control chars, and rejects >5 contacts", () => {
    const tooMany = Array.from({ length: 6 }, (_, i) => ({ name: `C${i}`, phone: "99999" }));
    assert.equal(validateEmergencyCardInput({ emergency_contacts: tooMany }).success, false);

    const res = validateEmergencyCardInput({
      full_name: "Asha\u0000 Devi",
      age: "72",
      home_address: "12 Park Street",
      emergency_contacts: [{ name: "Rohan", phone: "+919876543210" }],
      doctor_name: "Dr. Sen",
      doctor_phone: "+919800000000",
      medicines: "Entered list",
      allergies: "Peanuts",
      note: "Hard of hearing",
    });
    assert.equal(res.success, true);
    if (res.success) {
      assert.equal(res.data.full_name, "Asha Devi");
      assert.equal(res.data.emergency_contacts.length, 1);
    }
  });

  it("formats printable lines with entered-by-family attribution", () => {
    const lines = formatEmergencyCardPrintLines({
      full_name: "Asha Devi",
      age: "72",
      home_address: "12 Park Street",
      emergency_contacts: [{ name: "Rohan", phone: "9876543210" }],
      doctor_name: "Dr. Sen",
      doctor_phone: "9800000000",
      medicines: "Morning tablet",
      allergies: "None",
      note: "Speak slowly",
    });
    assert.ok(lines.some((l) => l.includes("entered by family")));
    assert.ok(lines.some((l) => l.includes("Asha Devi")));
  });

  it("RLS restricts patient to read-only and active linked caregivers to edit", () => {
    const sql = fs.readFileSync(
      path.join(root, "supabase/migrations/20261202020000_emergency_cards.sql"),
      "utf8"
    );
    assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
    assert.match(sql, /emergency_cards_patient_select[\s\S]*FOR SELECT/);
    assert.match(sql, /l\.status = 'active'/);
  });

  it("renders EmergencyCardView offline notice and print button", async () => {
    viteServer = await createServer({
      appType: "custom",
      configFile: false,
      root,
      resolve: { alias: { "@": root } },
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, hmr: false },
    });
    const { EmergencyCardView } = await viteServer.ssrLoadModule(
      "/components/dashboard/EmergencyCardView.tsx"
    );
    const html = renderToStaticMarkup(
      React.createElement(EmergencyCardView, {
        card: {
          full_name: "Asha Devi",
          age: "72",
          home_address: "12 Park Street",
          emergency_contacts: [{ name: "Rohan", phone: "9876543210" }],
          doctor_name: "Dr. Sen",
          doctor_phone: "9800000000",
          medicines: "Morning tablet",
          allergies: "Peanuts",
          note: "Speak slowly",
          updated_at: "2026-12-01T10:00:00.000Z",
        },
        canEdit: false,
        isOffline: true,
      })
    );
    assert.match(html, /Emergency card/);
    assert.match(html, /Entered by family/);
    assert.match(html, /Print \/ Save PDF/);
    assert.match(html, /Asha Devi/);
  });
});
