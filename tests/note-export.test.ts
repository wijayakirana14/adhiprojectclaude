import assert from "node:assert/strict";
import { test } from "node:test";
import { actionItemsToText, exportFilename, markdownToText, outlineToText, parseOutline } from "../src/lib/note-export";

test("markdown becomes readable plain text", () => {
  const md = "## Poin **utama**\n\n- Pakai `npm` dan [situs](https://x.id)\n  - *miring*, snake_case_name, 2 * 3 * 4\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n1. Satu";
  assert.equal(markdownToText(md), "Poin utama\n\n• Pakai npm dan situs\n  • miring, snake_case_name, 2 * 3 * 4\n\n| A | B |\n| 1 | 2 |\n\n1. Satu");
});

test("the mind map outline keeps its hierarchy", () => {
  const root = parseOutline("# Rapat\n## Beta\n- Satu\n  - Dalam\n- Dua\n## Tagihan\n- Tiga", "x");
  assert.equal(outlineToText(root), "Rapat\n• Beta\n  • Satu\n    • Dalam\n  • Dua\n• Tagihan\n  • Tiga");
  assert.equal(parseOutline("## A\n## B", "Judul").text, "Judul");
});

test("action items keep order, status and details", () => {
  const item = { id: "1", assignee: null, dueText: null, isDone: false };
  const text = actionItemsToText(
    [{ ...item, position: 1, text: "Kedua", isDone: true }, { ...item, position: 0, text: "Pertama", assignee: "Bima", dueText: "Jumat" }],
    { assignee: "PJ", due: "Tenggat" },
  );
  assert.equal(text, "[ ] Pertama (PJ: Bima; Tenggat: Jumat)\n[x] Kedua");
});

test("file names are safe on every system", () => {
  assert.equal(exportFilename('Q3: "roadmap"/sync?', "Ringkasan", "txt"), "Q3 roadmap sync - Ringkasan.txt");
  assert.equal(exportFilename("../..", "Transkrip", "txt"), "RecordCraft - Transkrip.txt");
  assert.ok(exportFilename("😀".repeat(200), "A", "txt").length < 180);
});
