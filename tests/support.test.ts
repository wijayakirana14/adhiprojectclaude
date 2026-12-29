import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { env } from "../src/shared/config/env";
import { askSupport, isHuman, secretMatches, SUPPORT_SECRET_HEADER, type SupportRequest } from "../src/shared/support";

const secret = "s".repeat(32);
const request: SupportRequest = { threadId: "t1", message: "Halo", email: "a@example.com", plan: "FREE", human: false, history: [] };

/** Runs `fn` against a stand-in for n8n that always gives the same answer. */
async function withServer(status: number, body: string, fn: (url: string, seen: () => string | undefined) => Promise<void>) {
  let header: string | undefined;
  const server = createServer((req, res) => {
    header = req.headers[SUPPORT_SECRET_HEADER] as string | undefined;
    res.writeHead(status, { "Content-Type": "application/json" }).end(body);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  try {
    await fn(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, () => header);
  } finally {
    server.close();
  }
}

test("the help chat needs a valid address and a long secret", () => {
  const read = (url: string, key: string) => {
    process.env.SUPPORT_WEBHOOK_URL = url;
    process.env.SUPPORT_SECRET = key;
    return env.support();
  };
  assert.deepEqual(read("https://n8n.example/webhook/x", secret), { url: "https://n8n.example/webhook/x", secret });
  assert.equal(read("", secret), null);
  assert.equal(read("n8n.example", secret), null);
  assert.equal(read("https://n8n.example/webhook/x", "short"), null);
});

test("only the exact secret is accepted", () => {
  assert.equal(secretMatches(secret, secret), true);
  assert.equal(secretMatches(secret + "x", secret), false);
  assert.equal(secretMatches("", secret), false);
  assert.equal(secretMatches(null, secret), false);
});

test("the AI is quiet only until the deadline", () => {
  const now = new Date();
  assert.equal(isHuman(null, now), false);
  assert.equal(isHuman(new Date(now.getTime() + 1), now), true);
  assert.equal(isHuman(now, now), false);
});

test("a valid answer is returned and the secret is sent", async () => {
  await withServer(200, JSON.stringify({ reply: " Halo juga ", handoff: false }), async (url, seen) => {
    assert.deepEqual(await askSupport({ url, secret }, request), { reply: "Halo juga", handoff: false });
    assert.equal(seen(), secret);
  });
});

test("errors and unusable answers are rejected", async () => {
  for (const [status, body] of [
    [502, "{}"],
    [200, "not json"],
    [200, "{}"],
    [200, JSON.stringify({ reply: null, handoff: false })],
    [200, JSON.stringify({ reply: "", handoff: false })],
  ] as const) {
    await withServer(status, body, async (url) => {
      await assert.rejects(askSupport({ url, secret }, request));
    });
  }
});
