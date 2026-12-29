// Runs the app's own summary, action item and mind map prompts on one transcript with several models.
// Usage: TEXT_BASE_URL=… TEXT_API_KEY=… npx tsx scripts/compare-text-models.ts transcript.txt out-dir model [model…]
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chatCompletion, type Provider } from "../src/shared/ai/client";
import { redact } from "../src/shared/config/redact";
import { generateActionItems, generateMindMap, generateSummary, type Ask } from "../src/worker/generate";

const [file, outDir, ...models] = process.argv.slice(2);
const baseUrl = process.env.TEXT_BASE_URL;
const apiKey = process.env.TEXT_API_KEY;
if (!file || !outDir || !models.length) throw new Error("Usage: compare-text-models.ts transcript.txt out-dir model [model…]");
if (!baseUrl || !apiKey) throw new Error("Set TEXT_BASE_URL and TEXT_API_KEY first.");

const transcript = await readFile(file, "utf8");
await mkdir(outDir, { recursive: true });

for (const model of models) {
  const provider: Provider = { role: "PRIMARY", baseUrl, apiKey, textModel: model, transcriptionModel: "" };
  const used = { calls: 0, input: 0, output: 0 };
  const ask: Ask = async (messages) => {
    const r = await chatCompletion(provider, messages);
    used.calls++;
    used.input += r.inputTokens;
    used.output += r.outputTokens;
    return r.text;
  };
  const started = Date.now();
  try {
    const summary = await generateSummary(ask, transcript);
    const items = await generateActionItems(ask, transcript);
    const mindMap = await generateMindMap(ask, transcript, summary.title);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    // More than 3 calls on a short transcript means the model needed a repair request.
    const stats = `${seconds} s, ${used.calls} calls, ${used.input} input tokens, ${used.output} output tokens`;
    const tasks = items.map((i) => `- ${i.text} | ${i.assignee ?? "(no assignee)"} | ${i.dueText ?? "(no date)"}`).join("\n");
    await writeFile(
      path.join(outDir, `${model.replace(/[^\w.-]+/g, "_")}.md`),
      `# ${summary.title}\n\n${model}: ${stats}\n\nParticipants: ${summary.participants.join(", ")}\n\n${summary.summaryMarkdown}\n\n## Action items\n\n${tasks}\n\n## Mind map\n\n${mindMap}\n`,
    );
    console.log(`${model}: ${stats}`);
  } catch (e) {
    console.log(`${model}: FAILED: ${redact(e instanceof Error ? e.message : String(e), [apiKey])}`);
  }
}
