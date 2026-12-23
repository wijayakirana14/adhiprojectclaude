import { test } from "node:test";
import assert from "node:assert/strict";
import { APIConnectionTimeoutError, APIError } from "openai";
import { emailFromIdToken, GoogleError, newAttempt, packAttempt, unpackAttempt } from "../src/app/api/_lib/google";
import { matchesMagicBytes } from "../src/app/api/_lib/upload";
import type { Provider } from "../src/shared/ai/client";
import { classifyProviderError, PipelineError } from "../src/shared/ai/errors";
import { withFallback } from "../src/shared/ai/fallback";
import { redact } from "../src/shared/config/redact";
import { decryptSecret, DecryptError, encryptSecret, maskKey } from "../src/shared/crypto";
import { normalizeMindMap, parseJson, splitSections } from "../src/worker/generate";

process.env.APP_SECRET = "a".repeat(48);

const httpError = (status: number) => APIError.generate(status, {}, "boom", new Headers());
const provider = (role: Provider["role"]): Provider => ({ role, baseUrl: "http://x/v1", apiKey: "k", textModel: "t", transcriptionModel: "w" });
const both = { primary: provider("PRIMARY"), fallback: provider("FALLBACK") };

test("credentials round-trip as versioned ciphertext", () => {
  const stored = encryptSecret("sk-secret-value-4f2a");
  assert.match(stored, /^v1:[^:]+:[^:]+:[^:]+$/);
  assert.ok(!stored.includes("secret"));
  assert.equal(decryptSecret(stored), "sk-secret-value-4f2a");
  assert.notEqual(encryptSecret("sk-secret-value-4f2a"), stored);
});

test("a different APP_SECRET is an explicit error", () => {
  const stored = encryptSecret("value");
  process.env.APP_SECRET = "b".repeat(48);
  assert.throws(() => decryptSecret(stored), DecryptError);
  process.env.APP_SECRET = "a".repeat(48);
});

test("masking and redaction hide keys", () => {
  assert.equal(maskKey("sk-abcdefgh4f2a"), "sk-...4f2a");
  assert.equal(maskKey("short"), "***");
  assert.ok(!redact("Incorrect API key: sk-abc123456789").includes("abc123"));
});

test("provider errors follow the PRD classification table", () => {
  const cases: Array<[unknown, string, boolean]> = [
    [new APIConnectionTimeoutError(), "PROVIDER_TIMEOUT", true],
    [httpError(429), "PROVIDER_RATE_LIMITED", true],
    [httpError(503), "PROVIDER_UNAVAILABLE", true],
    [httpError(400), "PROVIDER_REJECTED", false],
    [httpError(401), "PROVIDER_REJECTED", false],
    [httpError(404), "PROVIDER_REJECTED", false],
  ];
  for (const [error, code, transient] of cases) {
    const result = classifyProviderError(error);
    assert.equal(result.code, code);
    assert.equal(result.transient, transient);
  }
});

test("fallback is used for transient errors only", async () => {
  const ok = await withFallback(both, async (p) => {
    if (p.role === "PRIMARY") throw httpError(500);
    return "done";
  });
  assert.equal(ok.provider.role, "FALLBACK");

  let calls = 0;
  await assert.rejects(
    withFallback(both, async () => {
      calls++;
      throw httpError(400);
    }),
    (e: PipelineError) => e.code === "PROVIDER_REJECTED",
  );
  assert.equal(calls, 1);

  await assert.rejects(
    withFallback({ ...both, fallback: null }, async () => {
      throw httpError(429);
    }),
    (e: PipelineError) => e.code === "PROVIDER_RATE_LIMITED",
  );
});

test("magic bytes must match the extension", () => {
  assert.ok(matchesMagicBytes(Buffer.from("RIFF\0\0\0\0WAVE"), ".wav"));
  assert.ok(matchesMagicBytes(Buffer.from("\0\0\0\x20ftypM4A "), ".m4a"));
  assert.ok(matchesMagicBytes(Buffer.from("ID3\x04\0\0"), ".mp3"));
  assert.ok(matchesMagicBytes(Buffer.from([0xff, 0xfb, 0x90, 0x00]), ".mpeg"));
  assert.ok(!matchesMagicBytes(Buffer.from("<html></html>"), ".mp3"));
  assert.ok(!matchesMagicBytes(Buffer.from([0xff, 0xf1, 0x50, 0x80]), ".mp3")); // AAC
  assert.ok(!matchesMagicBytes(Buffer.from("ID3\x04\0\0"), ".wav"));
});

test("long transcripts are split without losing text", () => {
  const text = Array.from({ length: 400 }, (_, i) => `Sentence number ${i} of the meeting.`).join(" ");
  const sections = splitSections(text, 1000);
  assert.ok(sections.every((s) => s.length <= 1000));
  assert.equal(sections.join(" "), text);
});

test("model JSON is read through code fences", () => {
  assert.deepEqual(parseJson('```json\n[{"text":"a"}]\n```'), [{ text: "a" }]);
  assert.deepEqual(parseJson('Here you go: {"a":1}'), { a: 1 });
});

test("mind maps are limited to 4 levels with one root", () => {
  const map = normalizeMindMap("# Root\n## A\n- b\n  - c\n    - too deep\n## D\n- e", "T")!;
  assert.equal(map, "# Root\n## A\n- b\n  - c\n## D\n- e");
  assert.equal(normalizeMindMap("## A\n- b\n## C", "Title"), "# Title\n## A\n- b\n## C");
  assert.equal(normalizeMindMap("no structure at all", "T"), null);
});

const idToken = (claims: Record<string, unknown>) => `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
const goodClaims = { iss: "https://accounts.google.com", aud: "client", exp: 2_000, nonce: "n", email: "Dana@Gmail.com", email_verified: true };
const readGoogle = (over: Record<string, unknown> = {}) => emailFromIdToken(idToken({ ...goodClaims, ...over }), "client", "n", 1_000_000);
const googleCode = (code: string) => (e: unknown) => e instanceof GoogleError && e.code === code;

test("Google sign-in accepts Gmail and Workspace addresses only", () => {
  assert.equal(readGoogle(), "dana@gmail.com");
  assert.equal(readGoogle({ email: "dana@company.com", hd: "company.com" }), "dana@company.com");
  assert.throws(() => readGoogle({ email: "dana@company.com" }), googleCode("google_unverified"));
  assert.throws(() => readGoogle({ email: "dana@notgmail.com" }), googleCode("google_unverified"));
  assert.throws(() => readGoogle({ email_verified: false }), googleCode("google_unverified"));
});

test("Google id_tokens with the wrong issuer, audience, nonce or expiry are rejected", () => {
  for (const over of [{ iss: "https://evil.example" }, { aud: "other" }, { nonce: "x" }, { exp: 999 }, { email: undefined }]) {
    assert.throws(() => readGoogle(over), googleCode("google_failed"));
  }
  assert.throws(() => emailFromIdToken("garbage", "client", "n"), googleCode("google_failed"));
});

test("Google attempts survive the cookie round-trip and malformed cookies are refused", () => {
  const attempt = newAttempt();
  assert.deepEqual(unpackAttempt(packAttempt(attempt)), attempt);
  for (const bad of [undefined, "", "a.b", "a..c", "a.b.c.d"]) assert.equal(unpackAttempt(bad), null);
});
