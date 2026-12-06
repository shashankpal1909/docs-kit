# CLAUDE.md: ~/docs

Local, offline visual docs for all projects. Opened via `file://`; no server, no CDN, no deps.

## Layout
- `<project>/<group>/<doc>.html`: docs (project = repo folder name, kebab-case; reuse groups).
- `index.html`: home (site-plan drawing, recent, all projects).
- `_kit/`: shared kit. `fonts.css` → `kit.css` → `diagrams.css` → `manifest.js` → `kit.js` (load order matters).
- `_kit/template.html`: start every doc from it. `_kit/README.md`: component + diagram catalog.
- `_kit/showcase/kit-tour.html`: reference doc demoing every component.

## Commands
- Rebuild nav + search after adding/moving docs: `uv run ~/docs/_kit/build_index.py`
- Re-download bundled fonts: `uv run ~/docs/_kit/fonts/fetch_fonts.py`

## Decisions
- Nav/search data is a generated `manifest.js` (window.DOCS) because fetch is blocked on file://.
- Design: "architect's drawing set": white/ink, concrete planes, one accent (default safety yellow #ffe600; 8 inks via `html[data-accent]`) only as fill/marker for the one thing that matters; use `--mark*` tokens, never hard-code a colour. Night #1a1a19. No indigo, no eyebrows, no emoji.
- Fonts: 9 bundled OFL pairings, chosen per browser via the top-bar Font menu (`docs-font`); default `m` = Hanken Grotesk + JetBrains Mono. Theme menu: Light/Dark/System (`docs-theme`). Accent menu (`docs-accent`): reader > `doc:accent` meta > `<project>/project.json` (`_kit/showcase/project.json` for docs-kit) > yellow. Sidebar collapses via top-bar button or `[` (`docs-sidebar`).
- Kit gaps get fixed in the kit, never per page.
- Verification: headless Chrome via `uv run --with playwright` (channel="chrome") at 375/768/1440, both themes.
