import fs from "node:fs";
import path from "node:path";
import { LlmsArraySchema } from "../src/lib/schemas.js";

const filePath = path.resolve(process.cwd(), "data/llms.json");
const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
const llms = LlmsArraySchema.parse(raw);

let updatedCount = 0;

for (const llm of llms) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://huggingface.co/api/models/${llm.hfRepo}`, {
      signal: controller.signal,
      headers: { "User-Agent": "nextmac-info-sync/1.0" },
    });
    clearTimeout(timer);

    if (!res.ok) continue;
    const meta = (await res.json()) as { lastModified?: string };
    if (meta.lastModified) {
      const isoDay = meta.lastModified.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(isoDay) && isoDay > llm.updatedAt) {
        llm.updatedAt = isoDay;
        updatedCount++;
      }
    }
  } catch {
    // Ignore transient network or timeout errors for individual repos
  }
}

const validated = LlmsArraySchema.parse(llms);
const nextContent = JSON.stringify(validated, null, 2) + "\n";
const prevContent = fs.readFileSync(filePath, "utf-8");

if (nextContent !== prevContent) {
  fs.writeFileSync(filePath, nextContent, "utf-8");
  console.log(`Updated ${updatedCount} LLM metadata timestamps in data/llms.json.`);
} else {
  console.log("No LLM metadata changes detected.");
}
