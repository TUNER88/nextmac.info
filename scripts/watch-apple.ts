import fs from "node:fs";
import path from "node:path";
import {
  IPadsArraySchema,
  IPhonesArraySchema,
  MacOSArraySchema,
  MacsArraySchema,
} from "../src/lib/schemas.js";

const dataDir = path.resolve(process.cwd(), "data");
const macosPath = path.join(dataDir, "macos.json");
const macsPath = path.join(dataDir, "macs.json");
const iosPath = path.join(dataDir, "ios.json");
const ipadosPath = path.join(dataDir, "ipados.json");
const iphonesPath = path.join(dataDir, "iphones.json");
const ipadsPath = path.join(dataDir, "ipads.json");

const macs = MacsArraySchema.parse(JSON.parse(fs.readFileSync(macsPath, "utf-8")));
const iphones = IPhonesArraySchema.parse(JSON.parse(fs.readFileSync(iphonesPath, "utf-8")));
const ipads = IPadsArraySchema.parse(JSON.parse(fs.readFileSync(ipadsPath, "utf-8")));

type EndOfLifeEntry = {
  cycle: string;
  codename?: string;
  releaseDate: string;
  eol: string | false;
  latest?: string;
};

async function fetchEndOfLife(product: string): Promise<EndOfLifeEntry[]> {
  const res = await fetch("https://endoflife.date/api/" + product + ".json", {
    headers: { "User-Agent": "nextmac-info-watcher/1.0" },
  });
  if (!res.ok) {
    throw new Error("endoflife.date " + product + " returned HTTP " + res.status);
  }
  return (await res.json()) as EndOfLifeEntry[];
}

function writeIfChanged(filePath: string, next: string, label: string) {
  const prev = fs.readFileSync(filePath, "utf-8");
  if (prev !== next) {
    fs.writeFileSync(filePath, next, "utf-8");
    console.log("Synced " + label + ".");
  } else {
    console.log(label + " is already up to date.");
  }
}

async function syncMacOS() {
  const apiData = await fetchEndOfLife("macos");
  const referenced = new Set(macs.flatMap((m) => [m.minMacOS, m.maxMacOS]));
  const selected = apiData.filter(
    (entry, idx) => idx < 14 || referenced.has(String(entry.cycle))
  );

  const normalized = MacOSArraySchema.parse(
    selected.map((m) => ({
      version: String(m.cycle),
      codename: String(m.codename ?? "macOS " + m.cycle),
      releaseDate: String(m.releaseDate),
      eol: m.eol === false ? null : String(m.eol),
      supported: m.eol === false,
      latest: m.latest ? String(m.latest) : undefined,
    }))
  );

  writeIfChanged(macosPath, JSON.stringify(normalized, null, 2) + "\n", "data/macos.json (" + normalized.length + " versions)");
}

async function syncMobileOS(
  product: "ios" | "ipados",
  filePath: string,
  label: string,
  referenced: Set<string>
) {
  const apiData = await fetchEndOfLife(product);
  const selected = apiData.filter(
    (entry, idx) => idx < 16 || referenced.has(String(entry.cycle))
  );
  const normalized = MacOSArraySchema.parse(
    selected.map((m) => ({
      version: String(m.cycle),
      codename: String(m.codename ?? label + " " + m.cycle),
      releaseDate: String(m.releaseDate),
      eol: m.eol === false ? null : String(m.eol),
      supported: m.eol === false,
      latest: m.latest ? String(m.latest) : undefined,
    }))
  );
  writeIfChanged(filePath, JSON.stringify(normalized, null, 2) + "\n", path.basename(filePath) + " (" + normalized.length + " versions)");
}

async function watchNewsroom() {
  const latestMacDate = macs.map((m) => m.releaseDate).sort().at(-1)!;
  const latestIPhoneDate = iphones.map((m) => m.releaseDate).sort().at(-1)!;
  const latestIPadDate = ipads.map((m) => m.releaseDate).sort().at(-1)!;

  const res = await fetch("https://www.apple.com/newsroom/rss-feed.rss", {
    headers: { "User-Agent": "nextmac-info-watcher/1.0" },
  });
  if (!res.ok) {
    console.warn("Apple Newsroom RSS returned HTTP " + res.status + "; skipping RSS check.");
    return;
  }

  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  const macPattern = /\b(MacBook|iMac|Mac mini|Mac Studio|Mac Pro|Apple silicon|M[5-9]\s+(Pro|Max|Ultra|chip))\b/i;
  const iphonePattern = /\biPhone\b/i;
  const ipadPattern = /\biPad\b/i;

  const matches: Array<{ title: string; link: string; isoDate: string; kind: "Mac" | "iPhone" | "iPad" }> = [];
  for (const item of items) {
    const title = (item.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/)?.[1] ?? "").trim();
    const link = (item.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? "").trim();
    const pubDate = (item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "").trim();
    if (!title) continue;

    const parsed = new Date(pubDate);
    if (Number.isNaN(parsed.getTime())) continue;
    const isoDate = parsed.toISOString().slice(0, 10);

    const kinds: Array<"Mac" | "iPhone" | "iPad"> = [];
    if (macPattern.test(title) && isoDate > latestMacDate) kinds.push("Mac");
    if (iphonePattern.test(title) && isoDate > latestIPhoneDate) kinds.push("iPhone");
    if (ipadPattern.test(title) && isoDate > latestIPadDate) kinds.push("iPad");
    for (const kind of kinds) matches.push({ title, link, isoDate, kind });
  }

  console.log("Found " + matches.length + " Newsroom item(s) newer than the latest catalog dates.");

  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo || matches.length === 0) return;

  const existingRes = await fetch(
    "https://api.github.com/repos/" + repo + "/issues?state=all&labels=apple-release&per_page=50",
    {
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
      },
    }
  );
  const existingIssues = existingRes.ok
    ? ((await existingRes.json()) as Array<{ title: string; body?: string }>)
    : [];

  for (const item of matches) {
    const issueTitle = "[Apple Newsroom] " + item.title;
    const alreadyExists = existingIssues.some(
      (iss) => iss.title === issueTitle || (item.link && iss.body?.includes(item.link))
    );
    if (alreadyExists) continue;

    const file = item.kind === "Mac" ? "data/macs.json" : item.kind === "iPad" ? "data/ipads.json" : "data/iphones.json";
    const body = [
      "Detected a new " + item.kind + "-related Apple Newsroom announcement on **" + item.isoDate + "**:",
      "",
      "- **Title:** " + item.title,
      "- **Source:** " + item.link,
      "",
      "Review and update " + file + " if this is a new model.",
    ].join("\n");

    const createRes = await fetch("https://api.github.com/repos/" + repo + "/issues", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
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
      console.log("Opened GitHub Issue: " + issueTitle);
    } else {
      console.warn("Failed to open issue (HTTP " + createRes.status + ").");
    }
  }
}

await syncMacOS();
await syncMobileOS("ios", iosPath, "iOS", new Set(iphones.flatMap((d) => [d.minOS, d.maxOS])));
await syncMobileOS("ipados", ipadosPath, "iPadOS", new Set(ipads.flatMap((d) => [d.minOS, d.maxOS])));
await watchNewsroom();
