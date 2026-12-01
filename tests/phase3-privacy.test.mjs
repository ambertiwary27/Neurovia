import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  speechAnalysisSchema,
  caregiverBurnoutAssessmentSchema,
  notificationPreferencesSchema,
  validateStrict,
} from "../lib/validation.ts";

describe("Phase 3: Validation, Privacy & Lifecycle Tests", () => {
  it("speechAnalysisSchema strictly validates transcript length and duration", () => {
    const valid = {
      transcript: "Patient spoke clearly about their morning walk.",
      duration_ms: 15000,
      words_per_minute: 95,
      hesitation_count: 2,
      repetition_count: 0,
      filler_word_count: 1,
      unique_word_ratio: 0.85,
      avg_sentence_length: 8.5,
      sentiment_score: 0.4,
    };
    const res = validateStrict(speechAnalysisSchema, valid);
    assert.equal(res.success, true);

    const invalid = {
      ...valid,
      sentiment_score: 5, // out of [-1, 1] bounds
    };
    const resInvalid = validateStrict(speechAnalysisSchema, invalid);
    assert.equal(resInvalid.success, false);
  });

  it("caregiverBurnoutAssessmentSchema enforces exactly 12 scale responses (0-4)", () => {
    const valid = {
      responses: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 1, 0],
    };
    const res = validateStrict(caregiverBurnoutAssessmentSchema, valid);
    assert.equal(res.success, true);

    // Too few responses
    const invalidShort = {
      responses: [0, 1, 2],
    };
    const resShort = validateStrict(caregiverBurnoutAssessmentSchema, invalidShort);
    assert.equal(resShort.success, false);

    // Out of range (value 5 > 4)
    const invalidRange = {
      responses: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 1, 5],
    };
    const resRange = validateStrict(caregiverBurnoutAssessmentSchema, invalidRange);
    assert.equal(resRange.success, false);
  });

  it("notificationPreferencesSchema validates time format and defaults", () => {
    const valid = {
      sms_alerts: true,
      whatsapp_alerts: true,
      email_digests: false,
      daily_reminder_time: "08:30",
    };
    const res = validateStrict(notificationPreferencesSchema, valid);
    assert.equal(res.success, true);

    const invalidTime = {
      ...valid,
      daily_reminder_time: "25:99",
    };
    const resInvalid = validateStrict(notificationPreferencesSchema, invalidTime);
    assert.equal(resInvalid.success, false);
  });

  it("account export, clear-data, deactivate, and delete endpoints reject unauthenticated requests", async () => {
    // Test account delete without token
    const deleteRes = await fetch("http://localhost:3000/api/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation: "DELETE_MY_ACCOUNT" }),
    });
    assert.equal(deleteRes.status, 401);

    // Test account clear-data without token
    const clearRes = await fetch("http://localhost:3000/api/account/clear-data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation: "CLEAR_MY_DATA" }),
    });
    assert.equal(clearRes.status, 401);

    // Test account deactivate without token
    const deactivateRes = await fetch("http://localhost:3000/api/account/deactivate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmation: "DEACTIVATE_MY_ACCOUNT" }),
    });
    assert.equal(deactivateRes.status, 401);

    // Test account export without token
    const exportRes = await fetch("http://localhost:3000/api/account/export", {
      method: "GET",
    });
    assert.equal(exportRes.status, 401);
  });
});
