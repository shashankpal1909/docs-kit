# Docs kit

Shared chrome for every HTML doc in `~/docs`: sidebar, global search, theme, font and accent menus, a collapsible sidebar, on-page TOC, components, SVG diagram primitives and a stepper. Style: an architect's drawing set (see the plan at the top of `kit.css`). Opens from `file://`, offline, no build step except the index script. Live reference: `_kit/showcase/kit-tour.html`.

## Add a doc

1. Copy `_kit/template.html` to `~/docs/<project>/<group>/<doc>.html` (`<project>` = kebab-case project folder; reuse existing `<group>`s: `architecture`, `concepts`, `decisions`, `guides`).
2. Edit the `<meta name="doc:*">` tags. Keep the `../../_kit/` prefix if the doc sits two folders deep; add or remove `../` for other depths.
3. Write inside `<article class="doc">`. Open with a `.tldr`, include at least one diagram.
4. Rebuild the index: `uv run ~/docs/_kit/build_index.py` (needed after adding, moving, renaming or retitling docs).

| Meta | Required | Meaning |
|---|---|---|
| `doc:project` | yes | Top-level sidebar entry |
| `doc:group` | yes | Cluster inside the project |
| `doc:title` | yes | Sidebar and search title (falls back to `<title>`) |
| `doc:summary` | yes | One sentence, shown in search and on the home page |
| `doc:tags` | no | Comma separated, boosts search |
| `doc:order` | no | Number; lower first inside a group (default 999) |
| `doc:accent` | no | `yellow\|orange\|red\|blue\|green\|teal\|violet\|graphite`; put it ABOVE the inline head snippet (see Accent) |

Load order in `<head>`: `fonts.css`, `kit.css`, `diagrams.css`, `manifest.js`, then `kit.js` (defer). The inline snippet from the template (theme, font, accent, sidebar; see below) goes before the stylesheets. Fonts live ONLY in `fonts.css` (CSS vars `--font-display/body/mono`, `--display-weight`, `--display-tracking`).

The doc header is `<header class="doc-header"><h1>Title</h1><dl class="doc-meta"></dl></header>`: `kit.js` fills the title block (project / group / updated) from the manifest. No eyebrow, no lede required; the `.tldr` follows. Write each `h2` as the section's point, in sentence case.

## Components (copy-paste)

```html
<div class="tldr"><p>Answer first.</p></div>

<div class="callout note|tip|warn|danger"><span class="callout-title">Note</span><p>Text.</p></div>

<div class="cards">
  <a class="card" href="..."><span class="card-eyebrow">Label</span><div class="card-title">Title</div>
    <p class="card-body">Body.</p><span class="card-meta"><span class="badge accent">tag</span></span></a>
</div>

<div class="table-wrap"><table class="compare"><thead><tr><th>A</th><th>B</th></tr></thead>
  <tbody><tr><th scope="row">Row</th><td>Cell</td></tr></tbody></table></div>
<!-- bare <table> inside .doc is auto-wrapped to scroll in its own box -->

<dl class="spec"><dt>Key</dt><dd>Value</dd></dl>

<div class="tabs">
  <div class="tab-panel" data-tab="One">...</div>
  <div class="tab-panel" data-tab="Two" data-active>...</div>
</div>

<pre data-lang="python"><code>print("copy button added automatically")</code></pre>   <!-- class="no-copy" on pre to opt out -->

<kbd>⌘</kbd> <kbd>K</kbd>   <span class="badge [accent|success|warn|danger|mono]">label</span>

<figure><div class="figure-body"><svg viewBox="0 0 640 140">...</svg></div>
  <figcaption><b>Figure 1.</b> Caption.</figcaption></figure>
```

`h2`/`h3` get ids automatically (or set your own) and feed the TOC and search. Use `<div class="card-title">`, not a heading, inside cards.

## Diagram recipe

- Hand-written inline SVG. Set `viewBox` (e.g. `0 0 960 240`), never fixed width/height; the kit scales it and, on phones, keeps a 640px minimum width and scrolls inside `.figure-body` (override with `style="--d-min:520px"`).
- Lay out on a grid: 8px multiples, nodes 128 to 160 wide, 56 to 72 tall, 48 to 64 px gaps. Centre text: label at `y = top + 26`, sublabel at `y = top + 46`.
- Never hard-code colours (the palette figure in the tour is the one exception). Put a node's `<text>` labels immediately after its `<rect>`: that adjacency is how yellow (`accent` / current step) nodes get dark text in both themes. Wrap unrelated text in a `<g>`.
- Strokes are 1.25px ink, nodes have a crisp 1px border and 4px radius (set by CSS; `rx` attributes are optional), labels 14px, sublabels 12px mono. `svg text` gets a 4px halo in the paper colour so labels stay legible over lines (node and group labels opt out).
- Classes: `.d-node` (+ `accent|muted|success|warn|danger`), `.d-label`, `.d-sublabel` (mono), `.d-edge-label`, `.d-edge` (+ `accent|success|warn|dashed|flow`), `.d-group` + `.d-group-label`, `.d-highlight`. Annotation utilities: `.d-rule`, `.d-rule-fine`, `.d-plane`, `.d-ink`, `.d-marker`, `.d-icon`, `.d-note`, `.d-title`, `.d-knock` (paper patch behind a label on a line). Text defaults to `text-anchor: middle`; add `.start` / `.end` to change.
- Arrows: `marker-end="url(#d-arrow)"` (or `#d-arrow-accent`, `#d-dot`); `kit.js` injects these small fixed-size markers, no `<defs>` needed. Use `marker-start` too for dimension lines. Draw edges as paths: `M x1 y H x2`, curves with `C`.
- Always add `role="img"` and an `aria-label`; put a `<figcaption>` under it.

## Animation

- Use motion only where order or movement matters. Prefer, in order: static diagram, `.d-edge.flow` (direction of data), stepper (sequences).
- Stepper: `<figure class="stepper">`; tag SVG elements `data-step="1..n"`; put `data-caption="..."` on one element per step. Controls (prev, play/pause, next, scrubber, caption) are added by `kit.js`; arrow keys work when the figure is focused. Optional: `data-interval="3000"` (ms), `data-autoplay`. Not-yet-reached elements are dimmed, the current one is emphasised (`.is-current`). Add `class="static"` on a `.d-edge` inside a step to keep it from marching.
- `prefers-reduced-motion`: all CSS animation and transitions are off; Play is hidden; steps are manual.
- Keep loops calm (1 to 2 s per dash cycle) and never animate more than one thing at a time per step.

## Style rules (drawing-set direction)

- Palette: light = paper `#fff`, ink `#111`, secondary `#555550` (never lighter than `#6b6b66` for readable text), fine rules `#e2e2de`, ink rules `#111`, concrete planes `#efefec` / `#d8d8d4` (code, panels, active sidebar row). Night = `#1a1a19`, surface `#222220`, ink `#ededea`, secondary `#a8a8a2`, rules `#33332f`, planes `#2a2a27` / `#34342f`. Tokens live in `kit.css`; keep the old names (`--accent` is now yellow).
- **The accent (yellow `#ffe600` by default; see Accent) sparingly, only as fill or marker, never as text colour**: active sidebar row (3px inset marker), current stepper step, `.d-node.accent`, the flow edge, `::selection`, focus ring (ink outline plus yellow band in light, yellow outline in dark), link underline (2px, thickens on hover). No indigo or blue anywhere.
- Callouts: note = concrete plane, tip = green tint, warn = accent-tinted plane (`--mark-soft`) with dark text, danger = red rule. No thick left bars, no soft shadows; only menus and the search modal have one crisp offset shadow.
- Type: body 17px / 1.6, measure 68ch; four text sizes (13, 14, 17, 24) plus the fluid h1. No tracked uppercase, no mono eyebrows, no numbering, no dot-separated meta lines, no coloured or italic words in headings, no emoji.

## Theme, font and accent menus

Three icon buttons at the right of the top bar share one accessible menu component (`createMenu` in `kit.js`: `aria-haspopup`/`aria-expanded` button, `role="menu"` with `menuitemradio` + `aria-checked`, arrow keys, `Home`/`End`, `Enter`, `Esc`, click outside, focus returns to the button, one open at a time). On narrow screens they stay icon buttons and the menu is clamped inside the viewport.

- **Theme**: Light, Dark or System. System removes `data-theme` and the stored `docs-theme`.
- **Font**: nine pairings set by `html[data-font="<id>"]` in `fonts.css` (no attribute = `m`). Stored as `docs-font`. Each option previews itself (the same CSS rules also match `.kit-menu [data-font]`).

| id | Label | Display / Body / Mono | Weight, tracking |
|---|---|---|---|
| m | Monograph (default) | Hanken Grotesk / Hanken Grotesk / JetBrains Mono | 500, -0.02em |
| a | Editorial | Fraunces / Inter / JetBrains Mono | 600, -0.01em |
| b | Modern product | Instrument Serif / Geist / Geist Mono | 400, 0 |
| c | Engineering | IBM Plex Serif / IBM Plex Sans / IBM Plex Mono | 600, -0.01em |
| d | Calm reading | Newsreader / Manrope / Fira Code | 600, -0.01em |
| e | All-sans | Geist / Geist / Geist Mono | 700, -0.03em |
| f | Geometric | Space Grotesk / DM Sans / DM Mono | 700, -0.02em |
| g | Classic contrast | DM Serif Display / DM Sans / JetBrains Mono | 400, 0 |
| h | Newsroom | Schibsted Grotesk / Inter / IBM Plex Mono | 700, -0.02em |

Theme, font, accent and sidebar state are applied before first paint by the inline snippet each page keeps in `<head>` (copy it from `template.html`, do not edit):

```html
<script>try{var d=document.documentElement,s=localStorage,t=s.getItem('docs-theme'),f=s.getItem('docs-font'),a=s.getItem('docs-accent'),m=document.querySelector('meta[name="doc:accent"]'),r=/^(yellow|orange|red|blue|green|teal|violet|graphite)$/;if(t==='light'||t==='dark')d.setAttribute('data-theme',t);if(/^[a-hm]$/.test(f))d.setAttribute('data-font',f);if(!r.test(a))a=m&&m.getAttribute('content');if(r.test(a))d.setAttribute('data-accent',a);if(s.getItem('docs-sidebar')==='collapsed')d.setAttribute('data-sidebar','collapsed')}catch(e){}</script>
```

### Accent

Eight "drawing-set inks" replace the single safety yellow. `html[data-accent="<id>"]` (block "1b" in `kit.css`, generated; `[data-accent]` also matches any swatch element) sets six tokens per theme; all other CSS uses only these:

`--mark` fill (marker bars, current stepper step, `.d-node.accent`, flow dashes, selection, focus band), `--on-mark` text on it, `--on-mark-2` secondary text on it, `--mark-line` line/underline/stroke on the page ground, `--mark-soft` faint plane (callouts, `.badge.warn`, `.d-node.warn`), `--mark-soft-line` its border. Default (no attribute) = yellow, identical to the old look.

| id | Light mark / on / line | Night mark / on / line |
|---|---|---|
| yellow | #ffe600 / #111 / #ffe600 | #ffe600 / #111 / #ffe600 |
| orange | #ff6a13 / #111 / #d9560a | #ff7a2b / #111 / #ff8a4a |
| red | #e0322b / #fff / #d02820 | #ff6b62 / #111 / #ff7a72 |
| blue | #1f5fff / #fff / #1f5fff | #5b8cff / #111 / #7da2ff |
| green | #0d8040 / #fff / #0d8040 | #2dc872 / #111 / #3fd980 |
| teal | #08807f / #fff / #08807f | #2bbfc2 / #111 / #3ccfd2 |
| violet | #7a4dff / #fff / #7a4dff | #a084ff / #111 / #b39cff |
| graphite | #3d3d3a / #fff / #3d3d3a | #d8d8d4 / #111 / #c4c4be |

Yellow's line is the marker itself, always paired with an ink outline/underlay (flow dashes) as before. Green and teal were darkened from the brief for white-text contrast.

Resolution order (first hit wins):

1. Reader override: `localStorage` `docs-accent` (an id; absent or `auto` = follow the doc). Set by the Accent menu ("Doc default" clears it).
2. Doc: `<meta name="doc:accent" content="blue">`. Put it above the inline head snippet so the snippet can read it before paint.
3. Project default: `project.json` (`{"accent":"blue","title":"Optional display name"}`) in the project folder. Rule: the folder is the doc path's first segment (`~/docs/<project>/project.json`), except the kit's own tour, whose folder is `_kit/showcase/` (project `docs-kit`). `build_index.py` emits `window.DOCS_PROJECTS` in `manifest.js` (keyed by `doc:project`) and puts each doc's own `accent` in its `DOCS` entry; `kit.js` applies the project default if the snippet set nothing. `title`, if present, is shown instead of the folder name in the sidebar, crumbs, title block and site plan.
4. Fallback: `yellow`.

Per-project swatches (sidebar, site plan plot heads and latest square, search results, title block Project value) always use that project's accent, independent of the current override. The Accent menu is the third top-bar menu (swatch button, "Doc default . Name" plus the eight inks, same keyboard behaviour). Use `.swatch[data-accent="blue"]` for a swatch anywhere.

### Sidebar toggle

The far-left top-bar button (`.side-btn`) collapses the sidebar on screens wider than 768px (also `[`, ignored while typing) and opens the drawer at 768px and below. Stored as `docs-sidebar` = `collapsed`|`open`; the head snippet sets `data-sidebar="collapsed"` on `<html>` before paint. The grid column animates to 0 over 200ms (none under reduced motion), the sheet re-centres, the hidden sidebar is `inert` and `visibility: hidden`, and the right Contents list is unaffected. Button: `aria-label` "Hide sidebar"/"Show sidebar", `aria-expanded`, `aria-controls="kit-sidebar"`.

### Bundled fonts

Latin-subset woff2 files live in `_kit/fonts/` (about 740 KB, variable where Google offers it), licences in `_kit/fonts/LICENSES.md` (all SIL OFL 1.1). `uv run ~/docs/_kit/fonts/fetch_fonts.py` re-downloads them (network needed once) and regenerates the `@font-face` block between the markers in `fonts.css`. To add a family: add it to `FAMILIES` in the script, re-run, add a pairing rule. Never load fonts from a CDN.

## Behaviour notes

- Docs root is derived from the `src` of the `kit.js` script tag (`<root>/_kit/kit.js`), so docs at any depth link correctly. `manifest.js` stores paths relative to `~/docs`.
- Home page: `index.html` draws a site plan SVG (one plot per project sized by doc count, groups as bands, docs as lots, the most recent doc in its project's accent; each plot head has a swatch) at real pixel size with a `ResizeObserver`, then a ruled recent list and all projects.
- Flow edges: `kit.js` inserts a faint ink line and an ink dash outline under each `.d-edge.flow` (and each moving stepper edge) so the accent dashes read on white.
- Search: `⌘K` / `Ctrl+K` / `/`; ranks title > headings > tags > summary > body; arrows + Enter, Esc to close.
- State in localStorage: `docs-theme` (light|dark; absent = System), `docs-font` (pairing id; absent = `m`), `docs-nav` (sidebar groups open/closed), `docs-accent` (accent id; absent = follow the doc), `docs-sidebar` (`collapsed`|`open`).
- `build_index.py` indexes `~/docs/**/*.html` except the root `index.html` and everything in `_kit/` apart from `_kit/showcase/`. It also records file mtime as "updated" for the home page's recent list.
