# Showcase redesign: The Deep Field

Date: 2026-11-26 · Branch: `polish-phones-desktop` · Direction record: `.impeccable/surfaces/frontend-index-html.md`

## Intent

Replace the showcase's look completely. The owner's reasons: it looks generic (like every dark developer tool),
it isn't memorable for people clicking through from LinkedIn, and it is hard to follow (too many boxes, labels
and controls). The one moment a visitor should remember and retell: **the range zooming in**, letter by letter.
The owner asked for something more futuristic, then for the familiar end of the options, and chose **The Deep
Field**: encoding as zooming into a space-telescope deep field.

Who it is for and what a visit must achieve is in `PRODUCT.md`: LinkedIn visitors, often on a phone, a few
minutes; they leave with the core idea, having tried their own text, and with a sense of how encoders differ.

## Goals

- One world across all four pages (Start, Encode, Compare, The encoders), built mobile-first.
- Start's first screen *is* the zoom: running on its own, then on the visitor's own text.
- Fewer boxes and labels: every view is one framed "observation" with a caption, not a stack of cards.
- Every number on screen still comes from the live coder and models.

## Non-goals

- No change to the backend, the API, the coder, the models or the studies.
- No new product features (no accounts, sharing service, analytics).
- No new illustration of the encoder personas.

## Anti-goals (failure even if it works)

- A dark dashboard with neon glow, glass panels or gradients: the look being replaced.
- A space theme pasted on as decoration while the explanation stays as it was. The zoom must *be* the mechanism.
- Anything that misstates the maths: widths are probabilities, cost is −log₂ P, bits are the shortest binary
  fraction inside the range.
- Slower or heavier on phones than today, or motion that can't be skipped or reduced.

## Constraints

- Plain HTML, CSS and JS modules; no build step; nothing loaded from third parties at runtime. Fonts are
  self-hosted woff2 files in `frontend/fonts/` (OFL), fetched once with `impeccable font-fetch`.
- Plain-language voice and British spelling (`PRODUCT.md`). Copy keeps its facts; wording may be tightened.
- Works on phones (touch, ≥40 px targets, 16 px inputs, safe areas) and desktop; `prefers-reduced-motion`
  replaces the dive with instant steps.
- The service worker's offline cache keeps working (add the font files to its core list).
- Existing behaviour stays: encoder picker, playback, receiver, compare charts, glossary, tour, deep links
  (`encode.html?model=…&text=…`), installable app.

## Approaches considered

Four rounds of directions were shown on the decision page. Rejected by the owner (re-rolled): the slide rule,
Powers of Ten, a film cutting bench, a departures board, a survey map, a dial-up bulletin board, a nixie
counter, a simulation mesh, a silicon die; after "safer": an instrument face, a product-keynote look, and the
standard explainer article. **Chosen: The Deep Field.** Its risk, stated on the card: space imagery is a familiar
"future" look and dark-with-gold sits near the old look, so the build must earn it with the real zoom and the
telescope-image furniture, never with glow.

## Decided

**World.**
- Ground: deep-sky black (≈ `#05070d`) with a seeded, static star field (canvas). Text: starlight white
  (≈ `#f2efe6`) with a secondary and a muted tone that both pass 4.5:1.
- Gold (≈ `#d9a441`, the JWST mirror) is reserved for: the frame, the chosen slice, the current letter, the primary
  action. Other candidate symbols are dimmer stars, brightness by probability.
- The ten encoders take star colours from the spectral sequence (O blue → M red); Compare uses two of them.
- Furniture from space-telescope press images: hairline frames with corner ticks, a scale bar and a compass on
  every view, small-caps captions, coordinates in a mono face. The chosen star carries diffraction spikes.
  No glow, no gradients, no glass, no rounded card stacks.
- Type: Archivo (variable; expanded width for display, normal for text), Martian Mono for bits, symbols and numbers.
- Dark is forced by the subject (night sky), not by default.

**Signature interaction: the dive (new module, `sky-zoom.js`).** A canvas view of the interval: the current range
is the frame's width; the next symbol's candidates sit inside it as stars at their slice's position, brightness
by probability, with their letters; the chosen one gets spikes and a gold frame, then the view zooms into it
(width shrinks by P, log-interpolated). Stars are generated from position at several scales, so zooming reveals
new faint stars and the dive feels endless. A readout shows the bits so far (the settled binary digits) and the
running total against plain text. Reduced motion: no tween, the frame steps.

**Pages.**
- Start: first viewport as in the direction record; the five chapters stay in order but are rebuilt as framed
  observations in the world (the halving chapter halves a patch of sky; the guessing chapter shows candidates as
  stars; the "Word in 12 bits" chapter is the dive in full); the families end the page as a small catalogue.
- Encode: the dive at the top as the viewfinder; the existing ladder, graph, bits and receiver restyled as
  captioned plates in the world; fewer visible controls (secondary ones behind one row).
- Compare: the same plates; the two encoders in their spectral colours; charts recoloured.
- The encoders: a survey catalogue: each encoder an entry with a catalogue number, its spectral colour, its
  facts and its symbols; avatars kept inside spectral-colour apertures.
- All drawing code reads colours from one `theme.js` that takes them from CSS custom properties.

**Also in scope (owner's answer):** new favicon, home-screen icons and manifest theme colour in the new world, and
fresh README screenshots and animated GIF recorded from the new site at the end.

**Order of work.** Shared world first (fonts, tokens, theme module, sky, nav), then Start, then Encode, Compare,
The encoders, then icons, the finish review, DESIGN.md, and the README pictures.

## Settled after the builder check (my calls, for the owner to check)

- **The dive's readout is "bits sent so far"** (`running_bits`, the shortest binary fraction inside the range),
  the same number Encode shows. The digits the range's two ends already share (`shared_prefix_bits`) are in full
  ink; the rest are lighter, because they can still change. It is never called "settled" or "coordinates".
- **Compare keeps colour per side**, as the code deliberately does today: two fixed colours from the world that
  are far apart and clear of the gold and the text white. The spectral colours mark the four **families**, not
  the ten encoders (rings on avatars, catalogue entries), so no two neighbours need telling apart.
- **The visitor's text on Start** starts with the Shakespearian encoder (the 90-vs-336 story). When it can't take
  the text (an accent, an emoji, a digit), the Web Byte encoder takes over and the caption says why. Up to 60
  characters (the Hamlet line is 42). The chapters keep their fixed examples; chapter 4 stays "'Word' in 12 bits".
- **Performance budget:** fonts cut to Latin, `font-display: swap`, at most about 150 KB added in total; the hero
  dive plays once per text and stops (replay on request), pauses off-screen, and steps without tweening under
  reduced motion; the star field is drawn once per frame size, not animated.

## Left to the builder

Exact token values, spacing scale and sizes; star-field density and seeding; how the dive's frame and labels lay
out at each width; the catalogue numbering scheme; which secondary controls fold away on Encode; whether the
avatars stay (drop them if they clash, and say so).
