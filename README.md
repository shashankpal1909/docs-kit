# docs-kit

**[Live demo: kit tour](https://shashankpal1909.github.io/docs-kit/_kit/showcase/kit-tour.html)** · [Home page](https://shashankpal1909.github.io/docs-kit/)

A zero-dependency kit for local, offline HTML docs: the visual explainers a coding agent (such as Claude Code) writes for you instead of long chat answers. Open the files straight from `file://`. There's no server, no CDN and no build step beyond one index script.

- A sidebar that groups docs by project, global search (`⌘K`), and an on-page table of contents
- Light, dark and system themes, 9 bundled font pairings (SIL OFL), and 8 accent colours chosen per doc or per project
- Components: TL;DR, callouts, cards, tables, spec lists, tabs, and code blocks with copy buttons
- Inline SVG diagram primitives, flow edges and a step-through animation stepper that respects `prefers-reduced-motion`
- A home page with a "site plan" of all your projects and their recent docs

The visual style is an architect's drawing set: paper and ink, concrete grey planes, and one accent colour.

## Install

The kit expects to live at `~/docs/_kit/`, with docs at `~/docs/<project>/<group>/<doc>.html`.

```sh
# New machine with no ~/docs yet:
git clone <repo-url> ~/docs

# ~/docs already exists: copy the kit in
git clone <repo-url> /tmp/docs-kit
cp -R /tmp/docs-kit/_kit /tmp/docs-kit/index.html ~/docs/

uv run ~/docs/_kit/build_index.py    # needs uv: https://docs.astral.sh/uv/
open ~/docs/index.html               # then try _kit/showcase/kit-tour.html
```

The `.gitignore` tracks only the kit, so the docs you write in `~/docs/<project>/` stay out of git.

## Write a doc

1. Copy `_kit/template.html` to `~/docs/<project>/<group>/<doc>.html`.
2. Fill in the `<meta name="doc:*">` tags (project, group, title, summary).
3. Write inside `<article class="doc">`: start with a `.tldr` and include at least one diagram.
4. Run `uv run ~/docs/_kit/build_index.py` after you add, move or rename docs.

The full catalogue of components, diagrams, animation, accents and fonts is in [`_kit/README.md`](_kit/README.md). The live reference is `_kit/showcase/kit-tour.html`.

## Set it up with Claude Code

Paste this into Claude Code on the new machine:

```text
Set up the docs kit from <repo-url> (replace with this repo's clone URL).

1. If ~/docs does not exist, clone the repo to ~/docs. If it does, clone to a temp dir and copy _kit/ and index.html into ~/docs without overwriting my existing docs. Ask before replacing anything.
2. Read ~/docs/_kit/README.md and ~/docs/CLAUDE.md; they are the spec. Do not rewrite or "improve" the kit.
3. Make sure uv is installed, then run `uv run ~/docs/_kit/build_index.py`.
4. Open ~/docs/index.html and _kit/showcase/kit-tour.html over file:// and check them at 375/768/1440px in light and dark: fonts load offline (no network requests), sidebar, ⌘K search, theme/font/accent menus, the stepper, no horizontal overflow.
5. Add the "Documentation (visual explainers)" section from the docs-kit README to ~/.claude/CLAUDE.md (create the file if needed; don't duplicate it).
6. Smoke test: write ~/docs/sandbox/guides/hello.html from the template (tldr + one SVG diagram), rebuild the index, confirm it shows in the sidebar and search, then delete it and rebuild.
```

### Rules for `~/.claude/CLAUDE.md`

```markdown
## Documentation (visual explainers)

- When explaining anything non-trivial (architecture, flows, algorithms, plans, design decisions), write a local HTML doc instead of a long chat answer. Quick answers stay in chat. In chat, give a 2–3 line summary plus the file path.
- All docs live in `~/docs/<project>/<group>/<doc>.html`. `<project>` = the project's folder name (kebab-case). `<group>` clusters related docs (architecture, concepts, decisions, guides). Reuse existing groups before creating new ones. Never put docs inside a project repo unless I ask.
- Every doc uses the shared kit at `~/docs/_kit/` (kit CSS/JS, bundled fonts, theme toggle, sidebar navigation, global search, diagram and animation helpers). No one-off inline styles, no fonts or libraries from a CDN. If the kit lacks something, add it to the kit for every doc, not to one page.
- Start from `~/docs/_kit/template.html` and follow `~/docs/_kit/README.md`. After adding, moving or renaming a doc, run `uv run ~/docs/_kit/build_index.py`.
- Explain visually: every doc has at least one diagram (inline SVG using the kit's primitives). Use animation (stepper or flow edges) where order or movement matters. Respect `prefers-reduced-motion`.
- Docs must open from `file://`, work offline, and pass the 375/768/1440px check in both themes.
```

## License

MIT for the kit code. The bundled fonts are under the SIL Open Font License 1.1; see `_kit/fonts/LICENSES.md`.
