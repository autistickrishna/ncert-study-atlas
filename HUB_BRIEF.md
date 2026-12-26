# HUB_BRIEF — NCERT Atlas (Class 6 → 12 Connected Study System)

## What This Project Really Is
**NCERT Atlas** is a unified, static, zero-backend study website compiled from the local **NCERT-Study-Vault** Obsidian vault (`/Users/krishna/NCERT-Study-Vault/`). It turns the entire Class 6 → Class 12 NCERT curriculum (plus the Pre-11th Bridge) into one connected, searchable web app where you can browse **all 247 chapters**, trace **1,237 extracted sub-topics** forward and backward across grades, inspect zoomable diagrams, track mastery locally in `localStorage`, and work through deep first-principles Stage 0–4 lessons.

**Who it's for:** Krishna's personal self-study roadmap from Class 6 foundations through Class 12 PCMB mastery.  
**Why it matters:** Keeps every chapter, concept, topic dependency, and guided lesson fast, visually clean, and accessible both offline/locally and from any device over HTTPS.

## How Antigravity Hub Should Present It
- **Recommended group/category:** `website` (paired with the underlying `vault` at `~/NCERT-Study-Vault`)
- **Visual vibe & accent color:** Bright white editorial A4 reading sheets on soft slate canvas (`#f1f5f9`), dark/light toggle, crisp academic indigo accent **`#1d4ed8`** (secondary violet `#7c3aed` for Physics/graphs, emerald `#059669` for mastery).
- **What matters most on its Hub card/page:**
  - Direct links to **Live Hosted Site**, **Library**, **Chapter Graph (247)**, **Topic & Hybrid Graph (1,237)**, and **Ch 3 Zero-Gap Guided Lab**.
  - Key real metrics: `247` chapters, `309` indexed notes, `36` shared atomic concepts, `1,237` sub-topics, `3,541` cross-grade topic links, `1,159` chapter edges.
  - Status & next improvements list.

## Websites, Apps & Entry Points
- **Live Hosted Website (GitHub Pages, HTTPS):** `https://autistickrishna.github.io/ncert-study-atlas/`
- **GitHub Repository:** `https://github.com/autistickrishna/ncert-study-atlas`
- **Local Static Entry:** `index.html` (inside `/Users/krishna/NCERT-Study-Vault/site/`)
- **Local Static Preview Command:**
  ```bash
  python3 -m http.server 4173 --bind 127.0.0.1 --directory /Users/krishna/NCERT-Study-Vault/site
  ```
- **Legacy Node Markdown Viewer (source vault):** `node /Users/krishna/NCERT-Study-Vault/.web-viewer/server.mjs` (`http://127.0.0.1:5174/`)
- **Embedded Interactive Study Pages (`pages/`):**
  - `pages/blueprint-phys11-ch3.html` — Stage 0 Zero-Gap Systems Blueprint (Class 11 Physics Ch 3)
  - `pages/learn-phys11-ch3-1.html` — Stage 1–3 Lesson 3.1: Vectors Deep Guide (6 A4 sheets)
  - `pages/learn-phys11-ch3-2.html` — Stage 1–3 Lesson 3.2–3.3: 2D Kinematics & Projectiles (5 A4 sheets)
  - `pages/notes-phys11-ch3.html` — Stage 4 Loose Blank-Paper Notes (2 dotted sheets)
  - `pages/textbook-phys11-ch3.html` — Stage 4 Editorial Textbook (6 print-ready pages)

## Structure & Key Files
- `index.html` — Unified SPA shell (Inter + Source Serif 4, KaTeX, Marked, Mermaid, `⌘K` search modal, fullscreen diagram lightbox).
- `styles.css` — Light/dark editorial design system (dashboard hero, reader A4 sheets, graph swimlanes, responsive layout).
- `app.js` — Client-side hash router (`#/`, `#/library`, `#/note/:id`, `#/chapter-graph`, `#/topic-graph`), `localStorage` mastery progress, global `⌘K` search, and auto-fitted zoomable/pannable Mermaid viewer.
- `data/manifest.json` — Index of all 309 notes (247 chapters + 36 atomic concepts + 4 vertical threads + hubs).
- `data/notes/*.json` — Pre-compiled note payloads with expanded concept transclusions and backlinks.
- `data/chapter-graph.json` — Clean 247-chapter progression graph (`1,159` edges + `11` cross-subject synergy bridges).
- `data/topics-graph.json` — Per-grade `1,237`-topic dependency graph with `3,541` forward, backward, and cross-subject edges (`Topics Only` and `Hybrid` modes).
- `pages/` — 5 static-patched Stage 0–4 study pages for Class 11 Physics Ch 3.
- `.nojekyll` — Ensures GitHub Pages serves static assets directly.

## Connections
- **Source Obsidian Vault:** `/Users/krishna/NCERT-Study-Vault/` (kept separate from `/Users/krishna/Academia-Atlas/`).
- **GitHub Repository & Pages:** `autistickrishna/ncert-study-atlas` → GitHub Pages (`main`, root `/`).
- **Parent Repo Local Scripts:** `~/NCERT-Study-Vault/scripts/` (vault graph/Excalidraw/Notion sync tooling).
- **Optional Notion Sync:** Parent vault contains a local-only Notion sync script (`.env` holds credentials; never committed here).

## Current Status & Real Next Steps
- **Status:** `active` — Static website built (`~13 MB`), verified locally (`HTTP 200`, `0` console errors) and live on GitHub Pages (`HTTP 200`).
- **Real next steps:**
  1. Polish minor display artifacts spotted in verification (raw `> [!tip]` marker inside one Vertical Thread callout, vertically centered `Maths` lane label in Topic Graph, and LaTeX command names like `sqrt2` in extracted topic labels).
  2. Expand the Zero-Gap Stage 0–4 guided lesson flow to Class 11 Physics Ch 3 Units `3.4–3.5` (River–Boat, Rain–Umbrella & Uniform Circular Motion) and additional high-priority PCM chapters.
  3. Add a repeatable build script in the parent vault to regenerate `site/data/` whenever Obsidian notes change, plus optional export/import backup for `localStorage` mastery progress.

## Local-Only / Sensitive Files (Names Only)
- Parent vault: `/Users/krishna/NCERT-Study-Vault/.env` (Notion API credentials — NEVER commit or copy into `site/`).
- Parent vault: `/Users/krishna/NCERT-Study-Vault/.obsidian/` (local Obsidian workspace state & plugins).
- Browser state: `localStorage` keys `ncert_atlas_progress_v1` and `ncert_atlas_theme`.
