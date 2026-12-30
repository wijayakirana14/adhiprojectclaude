import assert from "node:assert/strict";
import test from "node:test";
import { translatedPath } from "../src/lib/i18n/config";

test("pages with one address per language map to their translation", () => {
  assert.equal(translatedPath("/", "id"), "/id");
  assert.equal(translatedPath("/id", "en"), "/");
  assert.equal(translatedPath("/pricing", "id"), "/id/harga");
  assert.equal(translatedPath("/id/harga", "en"), "/pricing");
  assert.equal(translatedPath("/privacy", "id"), null);
});
