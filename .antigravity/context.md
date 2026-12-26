# Context — NCERT Atlas (`autistickrishna/ncert-study-atlas`)

## Quick Re-Orientation
- **What this is:** The static, hosted website version of your **NCERT-Study-Vault** Obsidian vault (`Class 6 → Class 12` + `Pre-11th Bridge`).
- **Live URL:** https://autistickrishna.github.io/ncert-study-atlas/
- **Local preview:** `python3 -m http.server 4173 --bind 127.0.0.1 --directory /Users/krishna/NCERT-Study-Vault/site`
- **Source of truth for notes:** `/Users/krishna/NCERT-Study-Vault/` (kept separate from `Academia-Atlas`).

## Key Architecture Decisions
- **Zero-backend static bundle (~13 MB):** All 309 markdown notes, backlinks, chapter graph (`247` chapters, `1,159` edges), and per-grade topic graph (`1,237` topics, `3,541` edges) are pre-compiled into `data/*.json`.
- **Two separate graphs:**
  - `#/chapter-graph` — clean 247 chapters only (no `Concepts` or `Topic-Notes` leaks, proper Bio/Chem/Phys/Maths classification for Class 6–10 Science).
  - `#/topic-graph` — per-grade sub-topics across exact Class 6–12 columns with `Topics Only` and `Hybrid (Chapters + Topics)` modes, linked both forward and backward.
- **Zero-Gap Stage 0–4 flow (`pages/`):** Five standalone HTML pages for Class 11 Physics Ch 3 (Blueprint, Vectors 6-sheet guide, Projectiles 5-sheet guide, Loose blank-paper notes, 6-page editorial textbook) patched to use relative links and static JSON backlinks.
- **Diagram viewer:** Mermaid renders in light theme using each SVG's real `viewBox` for crisp auto-fitting, zoom/pan, and fullscreen viewing.
- **Progress tracking:** Stored client-side in `localStorage` (`ncert_atlas_progress_v1`).

## Pick Up Here Next
1. Fix the 3 minor visual glitches (raw `> [!tip]` marker in callout, top-scroll `Maths` lane label position in Topic Graph, LaTeX names like `sqrt2` in extracted topic titles).
2. Add Stage 0–4 lessons for Class 11 Physics Ch 3 Units `3.4–3.5` (River–Boat, Rain–Umbrella, UCM).
3. Wrap the static data compiler into a reusable script inside `~/NCERT-Study-Vault/scripts/` so future vault edits re-publish cleanly.
