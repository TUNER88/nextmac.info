import fs from "node:fs";
import path from "node:path";
import { MacOSArraySchema, MacsArraySchema } from "../src/lib/schemas.js";

const dataDir = path.resolve(process.cwd(), "data");
const macosPath = path.join(dataDir, "macos.json");
const macsPath = path.join(dataDir, "macs.json");

const macs = MacsArraySchema.parse(JSON.parse(fs.readFileSync(macsPath, "utf-8")));

// 1. Sync macOS versions from endoflife.date
async function syncMacOS() {
  const res = await fetch("https://endoflife.date/api/macos.json", {
    headers: { "User-Agent": "nextmac-info-watcher/1.0" },
  });
  if (!res.ok) {
    throw new Error(`endoflife.date returned HTTP ${res.status}`);
  }
  const apiData = (await res.json()) as Array<{
    cycle: string;
    codename?: string;
    releaseDate: string;
    eol: string | false;
    latest?: string;
  }>;

  // Keep top 14 releases plus any version referenced by data/macs.json
  const referenced = new Set(macs.flatMap((m) => [m.minMacOS, m.maxMacOS]));
  const selected = apiData.filter(
    (entry, idx) => idx < 14 || referenced.has(String(entry.cycle))
  );

  const normalized = MacOSArraySchema.parse(
    selected.map((m) => ({
      version: String(m.cycle),
      codename: String(m.codename ?? `macOS ${m.cycle}`),
      releaseDate: String(m.releaseDate),
      eol: m.eol === false ? null : String(m.eol),
      supported: m.eol === false,
      latest: m.latest ? String(m.latest) : undefined,
    }))
  );

  const prev = fs.readFileSync(macosPath, "utf-8");
  const next = JSON.stringify(normalized, null, 2) + "\n";
  if (prev !== next) {
    fs.writeFileSync(macosPath, next, "utf-8");
    console.log(`Synced data/macos.json (${normalized.length} versions).`);
  } else {
    console.log("data/macos.json is already up to date.");
  }
}

// 2. Check Apple Newsroom RSS for new Mac announcements
async function watchNewsroom() {
  const latestMacDate = macs
    .map((m) => m.releaseDate)
    .sort()
    .at(-1)!;

  const res = await fetch("https://www.apple.com/newsroom/rss-feed.rss", {
    headers: { "User-Agent": "nextmac-info-watcher/1.0" },
  });
  if (!res.ok) {
    console.warn(`Apple Newsroom RSS returned HTTP ${res.status}; skipping RSS check.`);
    return;
  }

  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  const macPattern = /\b(MacBook|iMac|Mac mini|Mac Studio|Mac Pro|Apple silicon|M[5-9]\s+(Pro|Max|Ultra|chip))\b/i;

  const matches: Array<{ title: string; link: string; isoDate: string }> = [];
  for (const item of items) {
    const title = (item.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1] ?? "").trim();
    const link = (item.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "").trim();
    const pubDate = (item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "").trim();
    if (!title || !macPattern.test(title)) continue;

    const parsed = new Date(pubDate);
    if (Number.isNaN(parsed.getTime())) continue;
    const isoDate = parsed.toISOString().slice(0, 10);
    if (isoDate > latestMacDate) {
      matches.push({ title, link, isoDate });
    }
  }

  console.log(`Found ${matches.length} Mac-related Newsroom item(s) newer than ${latestMacDate}.`);

  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo || matches.length === 0) return;

  const existingRes = await fetch(
    `https://api.github.com/repos/${repo}/issues?state=all&labels=apple-release&per_page=50`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );
  const existingIssues = existingRes.ok
    ? ((await existingRes.json()) as Array<{ title: string; body?: string }>)
    : [];

  for (const item of matches) {
    const issueTitle = `[Apple Newsroom] ${item.title}`;
    const alreadyExists = existingIssues.some(
      (iss) => iss.title === issueTitle || (item.link && iss.body?.includes(item.link))
    );
    if (alreadyExists) continue;

    const starterSnippet = JSON.stringify(
      {
        slug: "new-mac-slug",
        name: item.title,
        category: "macbook-pro",
        current: true,
        releaseDate: item.isoDate,
        releaseHistory: [item.isoDate],
        chipIds: ["m6"],
        basePriceUSD: 1999,
        batteryHours: 20,
        ports: ["Thunderbolt 5"],
        minMacOS: "27",
        maxMacOS: "27",
        vintageStatus: "active",
      },
      null,
      2
    );

    const body = [
      `Detected a new Mac-related Apple Newsroom announcement on **${item.isoDate}**:`,
      "",
      `- **Title:** ${item.title}`,
      `- **Source:** ${item.link}`,
      "",
      "Starter snippet for `data/macs.json`:",
      "```json",
      starterSnippet,
      "```",
    ].join("\n");

    const createRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: issueTitle,
        body,
        labels: ["apple-release"],
      }),
    });

    if (createRes.ok) {
      console.log(`Opened GitHub Issue: ${issueTitle}`);
    } else {
      console.warn(`Failed to open issue (HTTP ${createRes.status}).`);
    }
  }
}

await syncMacOS();
await watchNewsroom();
