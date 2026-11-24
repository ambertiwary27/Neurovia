import test from "node:test";
import assert from "node:assert/strict";
import { compareSemver } from "../lib/mobile/version.ts";

test("compareSemver correctly compares major, minor, and patch numbers", () => {
  // Equal versions
  assert.equal(compareSemver("1.0.0", "1.0.0"), 0);
  assert.equal(compareSemver("v1.2.3", "1.2.3"), 0);

  // Older client version
  assert.equal(compareSemver("0.9.9", "1.0.0"), -1);
  assert.equal(compareSemver("1.0.1", "1.1.0"), -1);
  assert.equal(compareSemver("1.0.0", "1.0.1"), -1);

  // Newer client version
  assert.equal(compareSemver("2.0.0", "1.9.9"), 1);
  assert.equal(compareSemver("1.2.0", "1.1.9"), 1);
  assert.equal(compareSemver("1.0.2", "1.0.1"), 1);
});

test("compareSemver handles missing patch numbers or malformed strings gracefully", () => {
  assert.equal(compareSemver("1.0", "1.0.0"), 0);
  assert.equal(compareSemver("1", "1.0.0"), 0);
  assert.equal(compareSemver("invalid", "0.0.0"), 0);
});

test("/api/version route returns correct update flags for older and current clients", async () => {
  const { GET } = await import("../app/api/version/route.ts");

  // Client on older version below min supported
  const olderReq = new Request("https://neurovia-care.vercel.app/api/version?clientVersion=0.8.0&platform=android");
  const olderRes = await GET(olderReq);
  assert.equal(olderRes.status, 200);
  const olderData = await olderRes.json();
  assert.equal(olderData.forceUpdate, true);
  assert.equal(olderData.updateRequired, true);
  assert.match(olderData.storeUrls.android, /play\.google\.com/);

  // Client on current version
  const currentReq = new Request("https://neurovia-care.vercel.app/api/version?clientVersion=1.0.0&platform=android");
  const currentRes = await GET(currentReq);
  assert.equal(currentRes.status, 200);
  const currentData = await currentRes.json();
  assert.equal(currentData.forceUpdate, false);
  assert.equal(currentData.updateRequired, false);
});
