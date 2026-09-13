import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizePhone,
  buildMapsUrl,
  composeSosMessage,
  buildCallmebotUrl,
  buildWhatsAppDirectUrl,
  sendFast2Sms,
  dispatchSosAlert,
} from "../lib/safety/sos.ts";

test("normalizePhone handles diverse phone formats correctly", () => {
  // Standard Indian 10-digit mobile number
  assert.equal(normalizePhone("9876543210"), "919876543210");
  assert.equal(normalizePhone(" 98765 43210 "), "919876543210");

  // Number with leading 0 (trunk prefix)
  assert.equal(normalizePhone("09876543210"), "919876543210");

  // Number with +91 or other international prefixes
  assert.equal(normalizePhone("+919876543210"), "919876543210");
  assert.equal(normalizePhone("+91-98765-43210"), "919876543210");
  assert.equal(normalizePhone("+1 (555) 234-5678"), "15552345678");
  assert.equal(normalizePhone("+44 7911 123456"), "447911123456");

  // Empty or invalid inputs
  assert.equal(normalizePhone(""), "");
  assert.equal(normalizePhone(null), "");
  assert.equal(normalizePhone(undefined), "");
});

test("buildMapsUrl generates accurate Google Maps coordinates links", () => {
  const url = buildMapsUrl(26.1445, 91.7362);
  assert.match(url, /https:\/\/maps\.google\.com\/\?q=26\.144500,91\.736200/);

  assert.equal(buildMapsUrl(null, null), "Location unavailable");
  assert.equal(buildMapsUrl(undefined, undefined), "Location unavailable");
});

test("composeSosMessage formats readable emergency alert with location", () => {
  const { message, mapsUrl } = composeSosMessage({
    patientName: "Arun Sharma",
    patientCode: "NV-882310",
    latitude: 26.1445,
    longitude: 91.7362,
    emergencyInstructions: "Allergic to penicillin. Key with neighbor.",
  });

  assert.match(message, /NEUROVIA SOS:/);
  assert.match(message, /Arun Sharma/);
  assert.match(message, /maps\.google\.com/);
  assert.match(mapsUrl, /maps\.google\.com/);
  // Ensure strictly under 160 characters (1 standard GSM SMS segment)
  assert.ok(message.length <= 140, `Message length ${message.length} exceeds 140 characters`);

  const withoutCoords = composeSosMessage({
    patientName: "Maya Devi",
    patientCode: "NV-123456",
  });
  assert.match(withoutCoords.message, /Location unavailable/);
  assert.ok(withoutCoords.message.length <= 140);
});

test("buildCallmebotUrl creates valid WhatsApp HTTP endpoint", () => {
  const url = buildCallmebotUrl("919876543210", "SOS Alert Test", "789123");

  assert.match(url, /^https:\/\/api\.callmebot\.com\/whatsapp\.php\?/);
  assert.match(url, /phone=919876543210/);
  assert.match(url, /apikey=789123/);
  assert.match(url, /text=SOS%20Alert%20Test/);
});

test("buildWhatsAppDirectUrl produces instant 1-tap wa.me link", () => {
  const waUrl = buildWhatsAppDirectUrl("919876543210", "EMERGENCY: Need help!");

  assert.match(waUrl, /^https:\/\/wa\.me\/919876543210\?text=/);
  assert.match(waUrl, /EMERGENCY%3A%20Need%20help!/);
});

test("dispatchSosAlert gracefully provides fallback when API key is missing", async () => {
  const result = await dispatchSosAlert({
    patientName: "Arun Sharma",
    patientCode: "NV-882310",
    caregiverName: "Pooja Sharma",
    caregiverPhone: "9876543210",
    callmebotApiKey: "",
    latitude: 26.1445,
    longitude: 91.7362,
  });

  assert.equal(result.ok, true);
  assert.equal(result.sentSilently, false);
  assert.equal(result.targetPhone, "919876543210");
  assert.match(result.whatsappDirectUrl, /wa\.me\/919876543210/);
  assert.match(result.phoneDialerUrl, /tel:\+919876543210/);
  assert.match(result.mapsUrl, /maps\.google\.com/);
});

test("dispatchSosAlert returns error when no caretaker phone is provided", async () => {
  const result = await dispatchSosAlert({
    patientName: "Arun Sharma",
    patientCode: "NV-882310",
    caregiverPhone: "",
    emergencyPhone: "",
  });

  assert.equal(result.ok, false);
  assert.equal(result.sentSilently, false);
  assert.match(result.error || "", /No caretaker phone number configured/);
});

test("sendFast2Sms handles API responses and reports status clearly", async () => {
  const result = await sendFast2Sms({
    phone: "9142165709",
    message: "Test SOS alert",
    apiKey: "dummy_fast2sms_api_key_for_testing",
  });

  // Since it's a dummy key, Fast2SMS returns failure but does NOT crash
  assert.equal(result.ok, false);
  assert.ok(typeof result.message === "string");
});
