import { test } from "node:test";
import assert from "node:assert/strict";
import type { AiProviderConfig } from "@prisma/client";
import { resolveKey, storedTextEndpoint } from "../src/app/api/_lib/ai-config";
import { decryptSecret, encryptSecret } from "../src/shared/crypto";
import { openProviders } from "../src/worker/pipeline";

process.env.APP_SECRET = "a".repeat(48);

const row = (role: AiProviderConfig["role"], extra: Partial<AiProviderConfig> = {}): AiProviderConfig => ({
  id: role,
  role,
  baseUrl: "https://audio.example/v1",
  apiKeyEncrypted: encryptSecret("audio-key"),
  apiKeyMask: "***",
  transcriptionModel: "whisper",
  textModel: "text",
  textBaseUrl: null,
  textApiKeyEncrypted: null,
  textApiKeyMask: null,
  pricePerAudioMinuteUsd: null,
  pricePer1mInputTokensUsd: null,
  pricePer1mOutputTokensUsd: null,
  updatedAt: new Date(0),
  ...extra,
});
const separate = () => ({ textBaseUrl: "https://text.example/v1", textApiKeyEncrypted: encryptSecret("text-key"), textApiKeyMask: "***" });

test("one provider serves both when no text provider is set", () => {
  const p = openProviders({ primary: row("PRIMARY"), fallback: null });
  assert.equal(p.text.primary.baseUrl, "https://audio.example/v1");
  assert.equal(p.text.primary.apiKey, "audio-key");
  assert.equal(p.text.fallback, null);
});

test("audio and text go to their own host with their own key", () => {
  const p = openProviders({ primary: row("PRIMARY", separate()), fallback: row("FALLBACK") });
  assert.deepEqual([p.transcription.primary.baseUrl, p.transcription.primary.apiKey], ["https://audio.example/v1", "audio-key"]);
  assert.deepEqual([p.text.primary.baseUrl, p.text.primary.apiKey], ["https://text.example/v1", "text-key"]);
  assert.equal(p.text.fallback?.baseUrl, "https://audio.example/v1");
});

test("an unreadable text key is a configuration error", () => {
  assert.throws(() => openProviders({ primary: row("PRIMARY", { ...separate(), textApiKeyEncrypted: "v1:x:y:z" }), fallback: null }), { code: "CONFIG_INVALID" });
});

test("a stored key is only reused for the host it was saved for", () => {
  const stored = storedTextEndpoint(row("PRIMARY", separate()));
  assert.equal(decryptSecret(resolveKey("https://text.example/v1", undefined, stored)!.apiKeyEncrypted), "text-key");
  assert.equal(resolveKey("https://other.example/v1", undefined, stored), null);
  assert.equal(decryptSecret(resolveKey("https://other.example/v1", "new-key", stored)!.apiKeyEncrypted), "new-key");
  assert.equal(storedTextEndpoint(row("PRIMARY")), null);
});
