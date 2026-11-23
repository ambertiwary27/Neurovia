import test from "node:test";
import assert from "node:assert/strict";
import {
  PRICING_PLANS,
  getPrice,
  formatINR,
  canAccessFeature,
  isGameAllowed,
  CORE_GAMES,
} from "../lib/pricing.ts";

test("PRICING_PLANS defines Normal tier at 1 rupee for monthly and yearly", () => {
  const normal = PRICING_PLANS.normal;
  assert.equal(normal.id, "normal");
  assert.equal(normal.monthlyPrice, 1);
  assert.equal(normal.yearlyPrice, 1);
  assert.equal(getPrice("normal", "monthly"), 1);
  assert.equal(getPrice("normal", "yearly"), 1);
});

test("PRICING_PLANS defines Lite tier at 199/mo and 1999/yr", () => {
  const lite = PRICING_PLANS.lite;
  assert.equal(lite.id, "lite");
  assert.equal(lite.monthlyPrice, 199);
  assert.equal(lite.yearlyPrice, 1999);
  assert.equal(getPrice("lite", "monthly"), 199);
  assert.equal(getPrice("lite", "yearly"), 1999);
  assert.ok(lite.monthlyPrice >= 50, "Monthly price must be >= 50");
});

test("PRICING_PLANS defines Pro tier at 599/mo and 5999/yr", () => {
  const pro = PRICING_PLANS.pro;
  assert.equal(pro.id, "pro");
  assert.equal(pro.monthlyPrice, 599);
  assert.equal(pro.yearlyPrice, 5999);
  assert.equal(getPrice("pro", "monthly"), 599);
  assert.equal(getPrice("pro", "yearly"), 5999);
  assert.ok(pro.monthlyPrice >= 50, "Monthly price must be >= 50");
});

test("formatINR formats prices in Indian Rupees currency format", () => {
  const formatted1 = formatINR(1);
  const formatted599 = formatINR(599);
  assert.match(formatted1, /₹/);
  assert.match(formatted1, /1/);
  assert.match(formatted599, /599/);
});

test("feature limits correctly separate basic from clinical and automated safety", () => {
  assert.equal(PRICING_PLANS.normal.limits.gamesAllowed, "core");
  assert.equal(PRICING_PLANS.normal.limits.geofenceAlerts, false);
  assert.equal(PRICING_PLANS.normal.limits.doctorPortal, false);

  assert.equal(PRICING_PLANS.lite.limits.gamesAllowed, "all");
  assert.equal(PRICING_PLANS.lite.limits.geofenceAlerts, true);
  assert.equal(PRICING_PLANS.lite.limits.doctorPortal, false);

  assert.equal(PRICING_PLANS.pro.limits.gamesAllowed, "all");
  assert.equal(PRICING_PLANS.pro.limits.geofenceAlerts, true);
  assert.equal(PRICING_PLANS.pro.limits.doctorPortal, true);
});

test("unsubscribed users (tier=none) cannot use any features", () => {
  assert.equal(canAccessFeature("game_core", "none").allowed, false);
  assert.equal(canAccessFeature("game_advanced", "none").allowed, false);
  assert.equal(canAccessFeature("memories_basic", "none").allowed, false);
  assert.equal(canAccessFeature("sos_manual", "none").allowed, false);
  assert.equal(canAccessFeature("geofence_sms", "none").allowed, false);
  assert.equal(canAccessFeature("clinical_cdr", "none").allowed, false);
  assert.equal(canAccessFeature("doctor_portal", "none").allowed, false);
});

test("Normal tier users (₹1) can only use core games and basic features", () => {
  assert.equal(canAccessFeature("game_core", "normal").allowed, true);
  assert.equal(canAccessFeature("memories_basic", "normal").allowed, true);
  assert.equal(canAccessFeature("sos_manual", "normal").allowed, true);

  // Advanced features are locked
  assert.equal(canAccessFeature("game_advanced", "normal").allowed, false);
  assert.equal(canAccessFeature("geofence_sms", "normal").allowed, false);
  assert.equal(canAccessFeature("clinical_cdr", "normal").allowed, false);
  assert.equal(canAccessFeature("doctor_portal", "normal").allowed, false);
});

test("Lite tier users can use all games and safety features, but not clinical Pro tools", () => {
  assert.equal(canAccessFeature("game_core", "lite").allowed, true);
  assert.equal(canAccessFeature("game_advanced", "lite").allowed, true);
  assert.equal(canAccessFeature("memories_unlimited", "lite").allowed, true);
  assert.equal(canAccessFeature("geofence_sms", "lite").allowed, true);
  assert.equal(canAccessFeature("ai_voice_assistant", "lite").allowed, true);

  // Clinical Pro tools are locked
  assert.equal(canAccessFeature("clinical_cdr", "lite").allowed, false);
  assert.equal(canAccessFeature("treeshap", "lite").allowed, false);
  assert.equal(canAccessFeature("clinical_pdf", "lite").allowed, false);
  assert.equal(canAccessFeature("doctor_portal", "lite").allowed, false);
});

test("Pro tier users can use all features without restriction", () => {
  assert.equal(canAccessFeature("game_core", "pro").allowed, true);
  assert.equal(canAccessFeature("game_advanced", "pro").allowed, true);
  assert.equal(canAccessFeature("geofence_sms", "pro").allowed, true);
  assert.equal(canAccessFeature("clinical_cdr", "pro").allowed, true);
  assert.equal(canAccessFeature("treeshap", "pro").allowed, true);
  assert.equal(canAccessFeature("clinical_pdf", "pro").allowed, true);
  assert.equal(canAccessFeature("doctor_portal", "pro").allowed, true);
  assert.equal(canAccessFeature("burnout_checkin", "pro").allowed, true);
});

test("isGameAllowed correctly separates core games from advanced games by tier", () => {
  // Unsubscribed
  assert.equal(isGameAllowed("Color Recall", "none").allowed, false);
  assert.equal(isGameAllowed("Reaction Time", "none").allowed, false);

  // Normal tier
  assert.equal(isGameAllowed("Color Recall", "normal").allowed, true);
  assert.equal(isGameAllowed("Word Scramble", "normal").allowed, true);
  assert.equal(isGameAllowed("Pattern Recall", "normal").allowed, true);
  assert.equal(isGameAllowed("Reaction Time", "normal").allowed, false);
  assert.equal(isGameAllowed("Mahjong Memories", "normal").allowed, false);

  // Lite tier
  assert.equal(isGameAllowed("Color Recall", "lite").allowed, true);
  assert.equal(isGameAllowed("Reaction Time", "lite").allowed, true);
  assert.equal(isGameAllowed("Mahjong Memories", "lite").allowed, true);

  // Pro tier
  assert.equal(isGameAllowed("Mahjong Memories", "pro").allowed, true);
});
