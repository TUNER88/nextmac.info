# nextmac.info

Autonomous, static Mac buying, upgrade, and local AI guide hosted on GitHub Pages.

## Features
- **Buyer's Guide (`/`)**: Live refresh-cycle tracking (`Buy Now`, `Neutral`, `Caution`, `Don't Buy`) across Apple's current Mac lineup.
- **Mac Picker (`/picker`)**: 6-step interactive recommender with RAM/SSD sizing and "don't overpay" advice.
- **Local AI Calculator (`/ai`)**: Bidirectional Apple Silicon Unified Memory + bandwidth `tok/s` estimator for popular dense and MoE LLMs.
- **Upgrade Comparison (`/compare`)**: Side-by-side Geekbench 6 CPU/GPU, bandwidth, battery, ports, and macOS longevity comparison from Intel or older M-series Macs.
- **macOS & Vintage Tracker (`/macos`)**: Searchable macOS support & Apple Vintage/Obsolete table synced with `endoflife.date`.
- **Per-Mac SEO Pages (`/mac/[slug]`)**: Static detail pages with chip tables and release timelines.

## Tech Stack
Astro 5 · React 19 Islands · Tailwind CSS v4 · TypeScript · Zod · Vitest · GitHub Pages

## Commands
```bash
npm install
npm run validate   # Zod + referential integrity check on data/*.json
npm test           # Vitest unit tests
npm run build      # Validate + static Astro build to ./dist
```

## Autonomous Workflows (`.github/workflows/`)
- `deploy.yml`: Validates, tests, builds, and deploys to GitHub Pages on push to `main` and daily at 04:00 UTC.
- `sync-llms.yml`: Weekly Hugging Face metadata refresh for `data/llms.json`.
- `watch-apple.yml`: Daily `endoflife.date` macOS sync + Apple Newsroom RSS watcher that opens a GitHub Issue when a new Mac announcement is detected.
