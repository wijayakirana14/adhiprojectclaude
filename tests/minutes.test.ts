import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { followUpHeading, formatTimestamp, minutesText, toMinutes, transcriptParagraphs, transcriptText } from "../src/lib/minutes";
import { actionItemsDocx, minutesDocx, transcriptDocx } from "../src/lib/note-docx";
import { transcribe } from "../src/shared/ai/client";
import type { ChatMessage } from "../src/shared/ai/client";
import { generateActionItems, generateMindMap, generateSummary, spokenAssignee } from "../src/worker/generate";
import { groupParagraphs } from "../src/worker/transcript";

const labels = { number: "No", task: "Tugas", assignee: "PJ", due: "Tenggat", status: "Status", done: "Selesai", open: "Belum", none: "Tidak ada" };
const header = { heading: "Notulen rapat", title: "Peluncuran & uji <coba>", rows: [["Tanggal", "Rabu"]] as Array<[string, string]> };
const items = [
  { id: "2", position: 1, text: "Materi", assignee: null, dueText: null, isDone: true },
  { id: "1", position: 0, text: "Anggaran\u0001", assignee: "Bima", dueText: "Jumat", isDone: false },
];

test("summaries become lettered sections with numbered points", () => {
  const { markdown, sections } = toMinutes("# Judul\n## Gambaran umum:\nTeks.\n\n## **Poin**\n- Satu\n  - Dalam\n- Dua\n\n### Sub\n- Tiga\n## 3. Keputusan\n1. Ya");
  assert.equal(markdown, "## A. Gambaran umum\nTeks.\n\n## B. Poin\n1. Satu\n    - Dalam\n2. Dua\n\n### Sub\n1. Tiga\n## C. Keputusan\n1. Ya");
  assert.equal(followUpHeading(sections, "Tindak lanjut"), "D. Tindak lanjut");
  assert.deepEqual(toMinutes("Tanpa judul"), { markdown: "Tanpa judul", sections: 0 });
});

test("the text version lists the header, sections and tasks", () => {
  const text = minutesText(header, "## A. Umum\nTeks **tebal**.", { heading: "B. Tindak lanjut", items, labels });
  assert.ok(text.startsWith("NOTULEN RAPAT\nPeluncuran & uji <coba>\n\nTanggal: Rabu\n\nA. Umum\nTeks tebal.\n\nB. Tindak lanjut\n1. Anggaran"));
  assert.ok(text.endsWith("2. Materi\n   PJ: - | Tenggat: - | Status: Selesai"));
});

test("times appear only when they match the paragraphs", () => {
  assert.deepEqual(transcriptParagraphs("a\n\nb", [0, 135]).map((p) => p.time), ["00:00", "02:15"]);
  assert.deepEqual(transcriptParagraphs("a\n\nb", []).map((p) => p.time), [null, null]);
  assert.equal(formatTimestamp(3725), "01:02:05");
  assert.ok(transcriptText(header, [{ time: "00:00", text: "Halo" }]).endsWith("\n\n[00:00] Halo"));
});

test("segments are grouped into timed paragraphs", () => {
  const segments = [0, 20, 50, 60].map((start) => ({ start, text: ` Kalimat ${start}. ` }));
  assert.deepEqual(groupParagraphs("", segments, 600), [
    { start: 600, text: "Kalimat 0. Kalimat 20." },
    { start: 650, text: "Kalimat 50. Kalimat 60." },
  ]);
  assert.deepEqual(groupParagraphs(" Teks\n\nsaja ", null, 600), [{ start: 600, text: "Teks saja" }]);
  assert.deepEqual(groupParagraphs("  ", [], 0), []);
});

test("Word files are real zip packages", async () => {
  const paragraphs = [{ time: "00:00", text: "Halo \ud800 dunia" }];
  for (const blob of await Promise.all([minutesDocx(header, "## A. Umum\n1. Satu\n    1. Dalam\n## B. Lain\n1. Dua", { heading: "C", items, labels }), transcriptDocx(header, paragraphs), actionItemsDocx(header, { heading: "", items: [], labels })])) {
    assert.equal(Buffer.from(await blob.arrayBuffer()).subarray(0, 2).toString(), "PK");
  }
});

test("timing is requested from Whisper and dropped when a provider refuses it", async () => {
  let refuse = false;
  const asked: boolean[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.setEncoding("latin1").on("data", (d) => (body += d));
    req.on("end", () => {
      const verbose = body.includes("verbose_json");
      asked.push(verbose);
      res.setHeader("content-type", "application/json");
      if (verbose && refuse) return void res.writeHead(400).end('{"error":{"message":"unsupported"}}');
      res.end(JSON.stringify(verbose ? { text: "Halo", segments: [{ start: 1.5, end: 2, text: " Halo" }] } : { text: "Halo" }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const provider = { role: "PRIMARY" as const, baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, apiKey: "test", transcriptionModel: "whisper-large-v3", textModel: "x" };
  try {
    const audio = Buffer.from("x");
    assert.deepEqual(await transcribe(provider, audio, "a.mp3"), { text: "Halo", segments: [{ start: 1.5, text: " Halo" }] });
    refuse = true;
    assert.deepEqual(await transcribe(provider, audio, "a.mp3"), { text: "Halo", segments: null });
    assert.deepEqual(await transcribe({ ...provider, transcriptionModel: "gpt-4o-transcribe" }, audio, "a.mp3"), { text: "Halo", segments: null });
    assert.deepEqual(asked, [true, true, false, false]);
  } finally {
    server.close();
  }
});

test("participants are cleaned and never block a summary", async () => {
  const reply = (participants: unknown) => async () => JSON.stringify({ title: "T", participants, summaryMarkdown: "S" });
  assert.deepEqual((await generateSummary(reply([" Bima ", "bima", "", "Sekar"]), "x")).participants, ["Bima", "Sekar"]);
  assert.deepEqual((await generateSummary(reply("tidak ada"), "x")).participants, []);
  assert.deepEqual((await generateSummary(reply(undefined), "x")).participants, []);
});

test("an assignee must be a name that was spoken", () => {
  const transcript = "Budi, tolong selesaikan halaman web. Saya sendiri yang akan menghubungi kurir.";
  assert.equal(spokenAssignee("Budi", transcript), "Budi");
  assert.equal(spokenAssignee("Pak Budi", transcript), "Pak Budi");
  for (const wrong of ["saya", "Saya sendiri", "I", "Pembicara", "Rina", "-", null]) assert.equal(spokenAssignee(wrong, transcript), null);
});

test("action items keep spoken names and drop the rest", async () => {
  const reply = async () => JSON.stringify([{ text: "Selesaikan halaman web", assignee: "Budi" }, { text: "Hubungi kurir", assignee: "saya sendiri" }, { text: "Kirim rencana", assignee: "Andi" }]);
  const items = await generateActionItems(reply, "Budi, tolong selesaikan halaman web. Saya sendiri yang hubungi kurir.");
  assert.deepEqual(items.map((i) => i.assignee), ["Budi", null, null]);
});

test("every summary and mind map request leaves task owners to the action items", async () => {
  const asked: string[] = [];
  const ask = async (messages: ChatMessage[]) => {
    asked.push(messages[0]!.content);
    return JSON.stringify({ title: "T", participants: [], summaryMarkdown: "S" });
  };
  const long = "Kalimat rapat. ".repeat(7000); // more than one section
  await generateSummary(ask, long);
  await generateMindMap(async (messages) => (asked.push(messages[0]!.content), "# A\n## B"), long, "T");
  assert.ok(asked.length > 4);
  for (const system of asked) assert.match(system, /leave them out/);
  // Tasks reworded as decisions are ruled out in every mind map request too, including the partial ones.
  const maps = asked.filter((system) => system.includes("Create a mind map"));
  assert.ok(maps.length > 2);
  for (const system of maps) assert.match(system, /is a task, not a decision/);
});
