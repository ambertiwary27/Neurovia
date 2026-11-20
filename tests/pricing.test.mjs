import test from "node:test";
import assert from "node:assert/strict";
import { PRICING_PLANS, getPrice, formatINR } from "../lib/pricing.ts";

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
});

test("PRICING_PLANS defines Pro tier at 599/mo and 5999/yr", () => {
  const pro = PRICING_PLANS.pro;
  assert.equal(pro.id, "pro");
  assert.equal(pro.monthlyPrice, 599);
  assert.equal(pro.yearlyPrice, 5999);
  assert.equal(getPrice("pro", "monthly"), 599);
  assert.equal(getPrice("pro", "yearly"), 5999);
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
  assert.equal(PRICING_PLANS.pro.limits.clinicalPdfReports, true);
  assert.equal(PRICING_PLANS.pro.limits.treeShapExplainability, true);
});
