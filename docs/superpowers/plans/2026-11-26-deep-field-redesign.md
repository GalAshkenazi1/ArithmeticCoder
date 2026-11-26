# The Deep Field Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the showcase's look on all four pages with The Deep Field: encoding as zooming into a deep-sky
image, with the dive as Start's first screen.

**Architecture:** One shared world in `frontend/css/app.css` (tokens, type, sky, framed "plates") and two new
modules: `theme.js` (colours read from CSS custom properties, so every drawing module uses the same tokens) and
`sky-zoom.js` (the canvas dive, driven by `/api/encode` traces). Pages keep their current JS behaviour; markup
and drawing colours change. No backend change.

**Tech Stack:** Plain HTML, CSS, JS modules (no build step), FastAPI static serving, pytest for static checks,
headless Chrome captures (`impeccable shot` / `first-viewport`) for visual checks.

**Spec:** `docs/superpowers/specs/2026-11-26-showcase-redesign-design.md` · direction record
`.impeccable/surfaces/frontend-index-html.md` (THESIS, OWN-WORLD, STORY, FIRST VIEWPORT, FORM, FINISH).

## Global Constraints

- No build step; nothing loaded from third parties at runtime (fonts self-hosted in `frontend/fonts/`).
- Ground ≈ `#05070d`, text ≈ `#f2efe6`, gold ≈ `#d9a441` reserved for the frame, the chosen slice, the current letter and the primary action.
- Type: Archivo (variable; expanded width for display), Martian Mono for bits, symbols and numbers. Latin subsets, `font-display: swap`, ≤ about 150 KB added in total.
- No glow, no gradients, no glass, no rounded card stacks; depth only by overlap. Every view is a framed plate: hairline frame with corner ticks, a scale bar and a compass, a small-caps caption.
- Text and placeholders ≥ 4.5:1; touch targets ≥ 40 px; text inputs 16 px; safe-area padding kept.
- Plain-language voice, British spelling; facts in the copy unchanged.
- The dive's readout is "bits sent so far" (`running_bits`); digits within `shared_prefix_bits` in full ink, the rest lighter. Never "settled" or "coordinates".
- Compare: one fixed colour per side (not per encoder), clear of gold, text white and the family colours.
- Families (not encoders) take spectral colours: four, distinguishable from each other and from gold.
- Start's own text: Shakespearian encoder first; Web Byte takes over (caption says why) when the text has characters outside its vocabulary; up to 60 characters.
- The dive plays once per text and stops; replay on request; pauses off-screen; under `prefers-reduced-motion` it steps with no tween.
- Existing behaviour stays: picker, playback, receiver, charts, glossary, tour, deep links (`encode.html?model=…&text=…`), PWA offline.

## Review Focus

1. A text the Shakespearian encoder can't take typed into Start's field (`café`, `2026`, `👋`) → Web Byte takes over with a caption, never an error. Test in Task 3.
2. A long message (60 characters, or 280 on Encode) → the dive keeps a readable frame and the readout wraps, nothing overflows at 360 px. Test in Tasks 3 and 4.
3. GPT-2 picked on Encode (2–8 s per encode) → the viewfinder shows a waiting state, then dives; typing during the wait doesn't stack dives. Test in Task 4.
4. Reduced motion → the dive steps with no tween, the star field doesn't animate, chapters show their end state. Test in Task 3.
5. The API unreachable → every page says so in its own words where the result would be, and nothing throws in the console. Test in Task 3.

---

### Task 1: The shared world

**Files:**
- Create: `frontend/fonts/` (Archivo variable, Martian Mono; via `impeccable font-fetch`), `frontend/js/theme.js`, `frontend/js/sky.js`, `tests/test_frontend_static.py`
- Modify: `frontend/css/app.css` (tokens, base type, nav, plates, buttons, inputs), all four `*.html` (head: fonts preload, theme-color; nav markup; `<canvas class="sky">` background), `frontend/sw.js` (CORE list adds the font files)

**Interfaces:**
- Produces: `theme.js` → `export function color(name: string): string` (reads `--<name>` from `:root`, cached) and `export const C` (getters for `ink`, `ink2`, `muted`, `gold`, `line`, `ground`, `sideA`, `sideB`, `family(id)`).
- Produces: `sky.js` → `export function drawSky(canvas: HTMLCanvasElement, seed: number): void` (static field sized to the canvas, redrawn on resize; no animation).
- Produces: CSS classes `.plate` (framed view with corner ticks), `.plate-caption`, `.scalebar`, `.compass`, `.btn-primary` (gold), `.btn`, `.field` (16 px input).

- [ ] **Step 1: Write the failing static test** `tests/test_frontend_static.py`
  - `test_no_third_party_urls`: no `http://` or `https://` URL in `frontend/**/*.{html,css,js}` except inside comments and the Hugging Face/GitHub links in visible copy (assert the allow-list is exactly those hosts).
  - `test_fonts_exist_and_are_cached`: every `url(...)` in `app.css` `@font-face` resolves to a file under `frontend/fonts/`, each listed in `sw.js` CORE; total font bytes ≤ 160_000.
  - `test_pages_share_the_world`: each page has `<canvas class="sky"` and the same nav links in the same order.
- [ ] **Step 2: Run it to make sure it fails** — `uv run pytest tests/test_frontend_static.py -v` → FAIL (no fonts, no canvas).
- [ ] **Step 3: Fetch the fonts** — `impeccable font-fetch "Archivo" --weights 400,600,800 --out frontend/fonts` and `impeccable font-fetch "Martian Mono" --weights 400,600 --out frontend/fonts`; keep Latin files only; paste the printed `@font-face` rules into `app.css` with `font-display: swap`.
- [ ] **Step 4: Implement tokens, theme.js, sky.js, nav and plates**; replace the old `:root` palette; keep the safe-area, focus, selection and scrollbar rules from the polish pass, recoloured.
- [ ] **Step 5: Run the static test** → PASS; run `uv run pytest -q` → all pass.
- [ ] **Step 6: Capture** — `impeccable shot http://127.0.0.1:8000/encoders.html --viewport 390x844,1440x900`: sky behind, new nav and type render, nothing overflows.
- [ ] **Step 7: Commit** — "Lay down the Deep Field world: fonts, tokens, sky, nav, plates".

### Task 2: The dive (`sky-zoom.js`)

**Files:**
- Create: `frontend/js/sky-zoom.js`
- Modify: `frontend/css/app.css` (`.dive`, `.dive-readout`, `.dive-caption`)

**Interfaces:**
- Consumes: `theme.js` `C`, an `/api/encode` response (`trace[i]`: `top_segments[{char, rel_start, rel_end, prob, is_selected}]`, `sub_l_rel`, `sub_h_rel`, `prob`, `symbol`, `running_bits`, `shared_prefix_bits`, `bits_added`; `stats.payload_bits`, `stats.utf8_bits`).
- Produces: `export class SkyZoom { constructor(container: HTMLElement, { readout?: HTMLElement, caption?: HTMLElement }); setResult(result, model): void; async play(stale: () => boolean): Promise<void>; show(n: number): void; get count(): number }`.

Geometry: the frame is the current range; candidates drawn as stars at their slice centres, radius and brightness by probability, labelled when they fit; the chosen star gets diffraction spikes and a gold frame on its slice; then the view zooms into the slice (width interpolated in log space over ~700 ms, ease-out), the next step's stars fading in. Stars at each step are seeded from the step index and chosen symbol id, so a replay is identical.

- [ ] **Step 1: Build it against a fixed trace** (the "Word" trace saved from `/api/encode`) on the Start page's hero container.
- [ ] **Step 2: Verify the maths on screen** — capture each of the 4 steps: the chosen slice's frame width matches `prob` of the frame (measure in the capture), the readout equals `running_bits` with the first `shared_prefix_bits` digits in full ink, the final count equals `stats.payload_bits` (12 for "Word").
- [ ] **Step 3: Verify reduced motion and off-screen** — with `prefers-reduced-motion: reduce` the steps change with no intermediate frames; scrolled out of view, `requestAnimationFrame` stops (no frames logged).
- [ ] **Step 4: Commit** — "Add the dive: the range zooming into the sky, letter by letter".

### Task 3: Start

**Files:**
- Modify: `frontend/index.html`, `frontend/js/intro.js`, `frontend/css/app.css` (start section); remove `frontend/js/llm-spread.js` once chapter 4 uses `SkyZoom` (delete its import).

**Interfaces:**
- Consumes: `SkyZoom`, `drawSky`, `C`, `api.encode`, `api.getModels`.

First viewport as in the direction record: dive in the middle, readout top right ("N bits · plain text M"), headline bottom left in expanded Archivo, `.field` "type your own" (max 60) with the encoder named, the primary action. Phone: dive first, field reachable without scrolling at 390 × 844. Chapters keep their order and fixed examples, rebuilt as plates: 1 characters/bytes/symbols, 2 a bit halves the patch of sky, 3 candidates as stars (brightness by probability, cost in bits), 4 "'Word' in 12 bits" as the full dive with narration, 5 bits per character; families end the page as a small catalogue.

- [ ] **Step 1: Hero** — `HAMLET` dives on load; typing debounced 400 ms re-dives; `canEncode(shakespeare, text)` false → Web Byte with caption "Shakespeare's alphabet has no 'é', so the Web Byte encoder took this one." (character named from the text).
- [ ] **Step 2: Chapters and families** rebuilt in plates; old classes removed from CSS.
- [ ] **Step 3: Review-focus checks (captures + console, 390 and 1440)**: type `café`, `2026`, `👋` → Web Byte caption, no error; 60-character text → no overflow at 360; reduced motion → end states; stop the server → "could not reach the API" in the hero and chapters, console clean.
- [ ] **Step 4: First viewport** — `impeccable first-viewport http://127.0.0.1:8000/ --thesis .dive --action .field --capture .impeccable/review` passes at both sizes.
- [ ] **Step 5: Commit** — "Rebuild Start as the Deep Field: the dive first, chapters as plates".

### Task 4: Encode

**Files:**
- Modify: `frontend/encode.html`, `frontend/js/main.js`, `frontend/js/ladder.js`, `frontend/js/bpc-graph.js`, `frontend/js/output.js` (if colours), `frontend/css/app.css` (encode section)

**Interfaces:**
- Consumes: `SkyZoom` (viewfinder: `show(ladder.count)` from `syncCursor()`), `C`.

The dive at the top as the viewfinder, then the input, the result, the ladder (gold chosen box, starlight candidates, hairlines), the graph, the bits and the receiver as plates. Secondary controls (speed, simple/detailed, tour) fold into one row behind a "settings" toggle on phones; tour steps still find their targets.

- [ ] **Step 1: Viewfinder wired to playback** (play, back, forward, replay, seek from the graph all move it).
- [ ] **Step 2: Ladder, graph, receiver recoloured via `C`**; no hex colours left in these files (`grep -c "#[0-9a-f]\{6\}"` → 0 outside comments).
- [ ] **Step 3: Review-focus checks** — GPT-2 selected: viewfinder shows "GPT-2 takes a few seconds…", one dive after the result, rapid typing doesn't stack; 280 characters: no overflow at 360; tour runs all 8 steps on phone and desktop.
- [ ] **Step 4: Commit** — "Rebuild Encode: the viewfinder dive over the instrument".

### Task 5: Compare

**Files:**
- Modify: `frontend/compare.html`, `frontend/js/compare.js`, `frontend/js/compare-charts.js`, `frontend/css/app.css` (compare section)

- [ ] **Step 1: Side colours** `C.sideA` / `C.sideB` replace the per-slot colours; swap still swaps them with the encoders; charts and the animation panel use them; no hex colours left in `compare-charts.js`.
- [ ] **Step 2: Plates** for the duel, the text, the two charts and the animation.
- [ ] **Step 3: Checks** — swap, examples, an encoder that can't take the text (`other languages` example with Shakespeare), phone mirror chart scrolls sideways at full size.
- [ ] **Step 4: Commit** — "Rebuild Compare in the Deep Field".

### Task 6: The encoders

**Files:**
- Modify: `frontend/encoders.html`, `frontend/js/encoders-page.js`, `frontend/js/encoders.js` (persona colour → family colour), `frontend/css/app.css` (catalogue section)

A survey catalogue: family plates, each encoder an entry with a catalogue number (`DF-01`…), its family's spectral ring around the avatar, its facts, symbols and typical sentences. Avatars stay unless they clash in the capture; if dropped, say so in the commit and the finish report.

- [ ] **Step 1: Catalogue markup and styles**; deep links `encoders.html#<family>` still open the family.
- [ ] **Step 2: Checks** — all four families, the GPT-2 symbol sample, the 4,352-word list scrolls, phone and desktop captures.
- [ ] **Step 3: Commit** — "Rebuild The encoders as a survey catalogue".

### Task 7: Icons and theme colour

**Files:**
- Modify: `frontend/icons/*.png` (regenerated), favicon data URIs in the four pages, `frontend/manifest.webmanifest` (`background_color`, `theme_color`), `<meta name="theme-color">`

- [ ] **Step 1: Generate the icons** from SVG drawn in the world (a gold frame around one spiked star on deep sky) with Pillow at 192, 512, maskable 512 and the 180 apple-touch size; embed their provenance (generator script and parameters) with `impeccable embed-prompt`.
- [ ] **Step 2: Check** — `impeccable embed-prompt --scan frontend/icons` reports nothing missing; the manifest validates (JSON parses, sizes match files).
- [ ] **Step 3: Commit** — "New icons and theme colour for the Deep Field".

### Task 8: Finish review, DESIGN.md, README pictures

- [ ] **Step 1: Captures** into `.impeccable/review/` (`desktop.png`, `mobile.png` per page) and `impeccable detect --json` on the changed files; fix what is mechanical.
- [ ] **Step 2: Finish review** — spawn `impeccable-finish-reviewer` with the request, answers, artifact paths, captures, the direction contract, hook findings, the craft-floor path, and "code-led, no image generation"; act on its disposition word (ship / fix / rebuild / recapture).
- [ ] **Step 3: DESIGN.md** — spawn `impeccable-documenter` (no DESIGN.md exists: write new) → `DESIGN.md` and `.impeccable/design.json`.
- [ ] **Step 4: README pictures** — new `docs/images/{start,encode,compare,encoders,phone}.png` from the captures and `docs/images/word-animation.gif` from dive frames (Pillow), README alt text unchanged unless it now misdescribes.
- [ ] **Step 5: Full test run and commit** — `uv run pytest -q` all pass; commit "Finish the Deep Field: review fixes, DESIGN.md, README pictures".
