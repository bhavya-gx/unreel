import { test } from "node:test";
import assert from "node:assert/strict";
import { freeProviderKey } from "../src/lib/free-tier.server.ts";
import { hasRecentOAuth } from "../src/lib/recent-auth.ts";

test("metered providers stay off when keys exist but free plans are unverified", () => {
  for (const provider of ["gemini", "firecrawl"]) {
    const key = `${provider.toUpperCase()}_API_KEY`,
      gate = `${provider.toUpperCase()}_FREE_TIER_VERIFIED`;
    const oldKey = process.env[key],
      oldGate = process.env[gate];
    try {
      process.env[key] = "test-placeholder";
      delete process.env[gate];
      assert.equal(freeProviderKey(provider), null);
      process.env[gate] = "false";
      assert.equal(freeProviderKey(provider), null);
      process.env[gate] = "true";
      assert.equal(freeProviderKey(provider), "test-placeholder");
      delete process.env[key];
      assert.equal(freeProviderKey(provider), null);
    } finally {
      if (oldKey === undefined) delete process.env[key];
      else process.env[key] = oldKey;
      if (oldGate === undefined) delete process.env[gate];
      else process.env[gate] = oldGate;
    }
  }
});
test("OAuth account deletion freshness uses actual authentication, not token refresh", () => {
  const now = 10000;
  assert.equal(hasRecentOAuth({ amr: [{ method: "oauth", timestamp: now - 10 }] }, now), true);
  for (const amr of [
    undefined,
    {},
    [],
    [{ method: "oauth", timestamp: now - 301 }],
    [
      { method: "oauth", timestamp: now - 301 },
      { method: "token_refresh", timestamp: now },
    ],
    [{ method: "password", timestamp: now }],
    [{ method: "oauth", timestamp: now + 1 }],
    [{ method: "oauth", timestamp: "10000" }],
  ]) {
    assert.equal(hasRecentOAuth({ amr }, now), false);
  }
});
