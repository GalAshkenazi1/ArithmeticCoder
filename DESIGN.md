---
name: Arithmetic Coding Showcase
description: Fewer bits, by guessing the next letter. Encoding drawn as a dive into a deep-sky image.
colors:
  ground: "#05070d"
  plate: "#080b14"
  plate-2: "#0c101b"
  line: "#262c38"
  line-2: "#3a4252"
  ink: "#f2efe6"
  ink-2: "#bdb9ae"
  muted: "#8a877e"
  gold: "#d9a441"
  gold-2: "#e8bb62"
  star: "#c9d3f5"
  star-dim: "#6d7896"
  plain: "#7b808c"
  bad: "#ff6b6b"
  side-a: "#5fb4ff"
  side-b: "#ff6f3c"
  fam-characters: "#b8c8ff"
  fam-bytes-words: "#6f8fff"
  fam-pretrained: "#ff8f70"
  fam-baselines: "#9aa0ad"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "clamp(2.1rem, 4.6vw, 3.9rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.15rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontVariation: "'wdth' 118"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "1.02rem"
    fontWeight: 700
    lineHeight: 1.3
    fontVariation: "'wdth' 112"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, Segoe UI, sans-serif"
    fontSize: "0.7rem"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0.16em"
    fontVariation: "'wdth' 112"
  mono:
    fontFamily: "Martian Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.86rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0px"
  aperture: "50%"
spacing:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
  xl: "40px"
  chapter: "56px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "42px"
  button-primary-hover:
    backgroundColor: "{colors.gold-2}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "42px"
  field:
    backgroundColor: "{colors.plate-2}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.none}"
    padding: "11px 14px"
  plate:
    backgroundColor: "{colors.plate}"
    rounded: "{rounded.none}"
    padding: "20px"
  well:
    backgroundColor: "{colors.plate-2}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.none}"
    padding: "5px 11px"
  nav-tab:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    padding: "11px 0 9px"
  nav-tab-current:
    textColor: "{colors.ink}"
---

# Design System: Arithmetic Coding Showcase

## Overview

**Creative North Star: "The Deep Field"**

Encoding is a dive into a deep-sky image. The range is a strip of sky. Each letter frames a smaller patch around the model's guess and the view zooms into it, until one point is left; its coordinates are the bits. The whole showcase is dressed as a space-telescope press image: a near-black sky with a seeded star field fixed behind every page, framed views ("plates") with hairline borders and corner ticks, small-caps captions, a scale bar and a compass at the foot of every dive, and coordinates set in a mono.

Density is calm and instrument-like. Text is starlight on black; one warm colour, mirror gold, marks only what the encoder is acting on. Candidate symbols are stars whose size and brightness follow their probability. Encoder families carry colours from the stellar spectral sequence (O blue to M red). Depth comes from overlap, not light: plates sit on the sky, the headline block overlaps the hero plate's lower left, wells are tinted fills inside a plate.

The system refuses the dark dashboard of rounded cards and the white explainer article. There are no rounded rectangles, no glow on interface surfaces, no gradient fills, no glass.

**Key Characteristics:**
- Deep-sky black ground with a fixed canvas star field behind all content.
- Square hairline plates with corner ticks; nothing in the interface is rounded except circular apertures (avatars, stars, dots).
- Gold is rationed to the frame, the chosen slice, the current letter and the primary action.
- Archivo on its width axis: expanded (125%) for display, 112% for small-caps labels; Martian Mono for bits, symbols and coordinates.
- Telescope furniture (caption, scale bar, compass) on every dive view.

## Colors

A near-black, slightly blue sky, warm starlight text, one rationed gold, and cool star colours for everything the model only considered.

### Primary
- **Mirror Gold** (`gold`): the frame closing on the chosen slice, the chosen star and its diffraction spikes, the current letter, the selected chip or tab underline, the focus ring, the text caret, and the one primary action per view. **Bright Gold** (`gold-2`) is its hover only.

### Secondary
- **Candidate Starlight** (`star`): the other candidates in a dive or guess list, hex bytes and model symbols. **Faint Star** (`star-dim`): their tracks, symbol chip borders, the symbols bar in comparisons.

### Tertiary
- **Spectral family colours** (`fam-characters` pale blue, `fam-bytes-words` O blue, `fam-pretrained` K orange, `fam-baselines` grey): one per encoder family, on the family dot and as the ring around each member's avatar. Never used for text or fills.
- **Compare sides** (`side-a` blue, `side-b` orange-red): one colour per encoder in a 1-v-1, as tinted borders and fills via color-mix.

### Neutral
- **Night Sky** (`ground`): the page and the app theme colour; also the dark text on gold.
- **Plate Black** (`plate`): a framed view, one step above the sky; floating menus, tooltips and popovers.
- **Well Black** (`plate-2`): wells inside a plate (fields, charts, bit readouts, ladders).
- **Hairline** (`line`) and **Strong Hairline** (`line-2`): plate borders, dividers, chart grids; `line-2` for controls and fields.
- **Starlight** (`ink`): primary text, bits, emphasised numbers. **Dim Starlight** (`ink-2`): body copy, corner ticks, furniture. **Dust** (`muted`): captions, nav at rest, digits that can still change, placeholders.
- **Plain-Text Grey** (`plain`): the 8-bits-a-byte reference line.
- **Error Red** (`bad`): errors and symbols a model cannot take, only.

### Named Rules
**The Rationed Gold Rule.** Gold marks what the encoder is acting on right now (frame, chosen slice, current letter) and the one primary action of a view. Everything else the model considered is starlight, brighter by probability.

**The Success-In-Words Rule.** Success has no colour of its own (`--ok` is starlight). A decoded message says it matched in words.

**The Stylesheet Decides Rule.** Every colour lives as a custom property on `:root` in app.css; canvas and SVG code reads it through theme.js. No hex values in drawing code.

## Typography

**Display Font:** Archivo variable, width axis 62 to 125% (with ui-sans-serif, system-ui, Segoe UI)
**Body Font:** Archivo at normal width
**Label/Mono Font:** Martian Mono (with ui-monospace, Consolas)

**Character:** A grotesque stretched wide for headlines reads like a mission title on a press release; the mono carries every bit, byte, symbol and coordinate so numbers look measured.

### Hierarchy
- **Display** (800, clamp(2.1rem, 4.6vw, 3.9rem), 0.98, width 125%, balanced wrap): the Start page headline only. Page headers on other pages use the same width at clamp(1.7rem, 4.2vw, 2.6rem).
- **Headline** (800, clamp(1.5rem, 3vw, 2.15rem), 1.05, width 118%): chapter headings, catalogue and detail headings.
- **Title** (650 to 700, about 1rem, width 112% on family titles): encoder names, family titles, card titles.
- **Body** (400, 1rem, 1.65; max 58 to 62ch): chapter prose in `ink-2`, with `ink` bold for the key fact.
- **Label** (600, 0.7 to 0.78rem, letter-spacing 0.12 to 0.16em, uppercase, width 112%): plate captions, nav tabs, buttons, counts.
- **Mono** (0.7 to 1.5rem): bits, symbols, typed text, fields, scale bars, catalogue numbers, the dive caption.

### Named Rules
**The Measured Numbers Rule.** Bits, bytes, symbols and coordinates are always in Martian Mono; counts that change use tabular figures.

**The Width Axis Rule.** Hierarchy comes from Archivo's width as much as its size: 125% display, 118% headlines, 112% labels, 100% body.

## Layout

A centred page up to 1320px wide, padded 24px (10px on phones) plus the safe-area insets, over the fixed full-bleed sky. Navigation is a row of small-caps tabs at the top. The Start page hero is a 12-column grid: the dive plate spans all columns, and the headline block (7 columns, on solid `ground` with a `line-2` border) overlaps its lower left by 150px. Chapters are two-column grids (words 0.8fr, plate 1.2fr, 40px gap, 56px vertical padding) separated by a top hairline; they stack to one column at 920px with 44px padding. Plates pad 20px (14px on phones); wells pad 10 to 12px.

Breakpoints: 1100px (family catalogue 4 to 2 columns), 920px (single column, readout drops below the dive, compass hidden), 560px (phone: tighter page, reordered hero so the field comes before the prose, secondary Encode controls folded behind a settings button). Coarse pointers raise every control to about 40px.

## Elevation & Depth

Depth is overlap and tone, not light. Sky, plate, well step up in tone (`ground`, `plate`, `plate-2`); the hero text block overlaps the hero plate; the dive caption and readout sit on solid `plate` patches over the canvas. Shadows appear only under layers that float over the page (encoder menu, tooltips, glossary popovers, the tour card), as dark ambient drops with no colour. The tour spotlight dims the page with a sky-coloured scrim and a 2px gold ring.

### Shadow Vocabulary
- **Floating menu** (`box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45)`): the encoder menu and the tour card (0.5 alpha).
- **Popover** (`box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5)`): glossary popovers; tooltips use `0 8px 20px rgba(0, 0, 0, 0.4)`.
- **Aperture ring** (`box-shadow: 0 0 0 2px var(--plate), 0 0 0 3px var(--fam)`): the spectral ring around an encoder avatar; a spacer ring in the surface colour, then the family colour.

### Named Rules
**The No-Glow Rule.** Interface surfaces never glow, blur or carry a gradient fill. Light belongs to the sky: stars are soft discs, and the brightest and the chosen one carry diffraction spikes (six long, two short) that fade along their length. That fade is the star's own rendering, not an interface effect.

## Shapes

Square everywhere (`border-radius: 0` on plates, buttons, fields, chips, menus, tooltips). The plate's signature is its corner ticks: 10px by 1px strokes in `ink-2` at each corner, drawn over a 1px `line` border. The only round shapes are apertures: encoder avatars clipped to circles, stars, family dots and the dot that marks a point on a halving bar. Dashed lines mean a reference or a split (the plain-text reference, halves of a bar).

## Components

### Buttons
Hairline rectangles in small caps; the primary one is a solid gold slab.
- **Shape:** square (0px), at least 42px tall (48px beside the hero field), 20px side padding.
- **Primary:** `gold` fill and border, `ground` text, label type; hover moves to `gold-2`. One per view.
- **Secondary:** transparent with a `line-2` border and `ink` text; hover brightens the border to `ink-2`.
- **Small tools** (replay, settings, tour, swap, copy): the same hairline rectangle at 30px, label type in `ink-2`; a toggled settings button takes a gold border.
- **Icons:** one drawn line set (icons.js), 24px grid, 1.8 stroke, round caps, coloured by the text around them and set 6px from the label.
- **Focus:** a 2px gold outline, 2px offset, on every focusable element.

### Chips
- **Style:** square, `line-2` border, transparent, `ink-2` text at 0.78rem (example presets, cut tabs, guess-who tabs, some with a 26px avatar).
- **State:** hover to `ink` text and `ink-2` border; selected takes a `gold` border and `ink` text. Symbol chips are mono: plain symbols in `ink` on `line-2`, model symbols in `star` on `star-dim`, impossible ones in `bad` struck through.

### Cards / Containers
- **Corner Style:** square with corner ticks (the plate).
- **Background:** `plate` on the sky; wells inside it are borderless `plate-2` fills, never a second frame.
- **Shadow Strategy:** none at rest (see Elevation & Depth).
- **Border:** 1px `line`; a selected catalogue entry takes a `gold` border.
- **Internal Padding:** 20px plates, 16 to 18px catalogue entries, 10 to 12px wells.

### Inputs / Fields
- **Style:** `plate-2` fill, 1px `line-2` border, square, Martian Mono at 16px so phones do not zoom, gold caret.
- **Focus:** the border turns `gold`; the hero field also takes an inset gold ring and lifts to `plate`.
- **Error / Disabled:** errors sit under the field in `bad` at 0.78rem, often with a hairline "fix" button; disabled items drop to 0.4 opacity.

### Navigation
Small-caps tabs across the top (0.76rem, 600, width 112%, 0.16em tracking, 0.08em on phones). At rest `muted`; hover `ink`; the current page is `ink` with a 1px gold underline. It wraps on phones rather than collapsing.

### Plate Caption
The small-caps line across the top of a plate (0.7rem, 600, 0.16em, `muted`, the named thing in `ink` bold): "Observing with the Shakespearian Encoder". Figure-step captions inside a stage and the hero field's label use the same style.

### The Dive (signature)
A canvas plate where the range is a strip of sky: candidate symbols as stars sized and lit by probability, the chosen slice framed in gold with a spiked gold star, then the view zooms into it. At rest it shows the last slices as nested gold frames. Furniture: a mono caption patch at the top left ("d 1 in 2.4 → 1.2 bits", the letter in gold), a scale bar ("frame = 2^-n of the line") and an N/E compass at the bottom right, and a readout of bits sent (settled digits in `ink`, open ones in `muted`) over "N bits sent · plain text M".

### Guess List
Each candidate letter is a row: mono symbol, a 1px track with a star at its end (size `--s`, brightness `--a` by probability), and its cost. The real next letter's row takes a gold border, gold symbol and gold star.

## Do's and Don'ts

### Do:
- **Do** frame every view as a plate: 1px `line` border, `ink-2` corner ticks, square corners, a small-caps caption.
- **Do** put a scale bar and a compass on every dive view, and set its numbers in Martian Mono.
- **Do** keep gold to the frame, the chosen slice, the current letter, the selected state and one primary action per view.
- **Do** show probability as star size and brightness, and colour encoder families only from the spectral set.
- **Do** read colours in canvas and SVG through theme.js, never as literals.
- **Do** keep touch targets at about 40px on coarse pointers and fields at 16px.

### Don't:
- **Don't** round a rectangle; the only curves are apertures, stars and dots.
- **Don't** add glow, blur, glass or gradient fills to interface surfaces; fading light belongs only to the stars' own spikes.
- **Don't** give success its own colour; say it in words.
- **Don't** use a second accent for emphasis; emphasis is `ink` bold on `ink-2` text.
- **Don't** draw a second border around a well inside a plate; use the `plate-2` fill.
