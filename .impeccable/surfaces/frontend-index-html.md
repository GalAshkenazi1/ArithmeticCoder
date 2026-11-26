---
version: 1
slug: "frontend-index-html"
primary_target: "frontend/index.html"
related_targets: ["frontend/encode.html","frontend/compare.html","frontend/encoders.html"]
---

## Scope

The encoder showcase, all four pages, redesigned into one new world. Start (`frontend/index.html`) is the
flagship and leads in Experience mode: the work itself leads from the first viewport. Encode and Compare are
Operate surfaces inside the same world; The encoders is Read.

Audience, job and constraints: see PRODUCT.md (LinkedIn visitors, often on a phone; the core idea, their own
text tried, the encoders compared; no build step, no CDN; plain-language voice). User answers this round: the
old look is generic, not memorable and hard to follow; the moment to remember is the range zooming in; nothing
of the old look must be kept; "more futuristic"; picked The Deep Field from the familiar end.

## Direction contract

THESIS: Encoding is zooming into the deep field. The range is a strip of sky; every letter frames a smaller
patch around the model's guess and the view dives into it, until one point is left, and its coordinates are the
bits. Refuses the dark dashboard of rounded cards and the white explainer article.

OWN-WORLD: Deep-sky black ground with a seeded star field that grows new faint stars as you zoom; starlight
white text; JWST mirror gold only for the frame, the chosen slice, the current letter and the primary action;
the other candidates are dimmer stars, brightness by probability. Encoders take star colours from the spectral
sequence (O blue to M red). Furniture from space-telescope press images: hairline frames with corner ticks, a
scale bar and compass on every view, small-caps captions, coordinates in a mono. No glow, no gradients, no glass;
the chosen star carries diffraction spikes. Archivo (expanded width for display), Martian Mono for bits and symbols.

STORY: The visitor sees a zoom already running on a famous line, reads one sentence, types their own text and
watches it dive into the sky in bits; then steps down the chapters (characters and bytes, a bit halves the sky,
bright guesses are cheap, the full dive, bits per character) and on to Encode, Compare and the encoder catalogue.

FIRST VIEWPORT: Full-bleed sky. Small-caps nav at the top. The zoom view fills the middle: a gold frame closing
on a patch, the candidate letters as stars inside it, the current letter and its cost captioned at the frame.
Top right: the coordinates readout (bits so far) over "N bits · plain text M". Bottom left: the headline in
expanded Archivo; under it the text field "type your own" with the encoder named, the primary action. Phone: the
same order stacked, zoom view first, field reachable without scrolling.

FORM: The Deep Field, position 1 of the safer lineup (position 2 of the futuristic grounded list); seed:c8e77aa5a0c235c4

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

The dive: a gold frame closing on a patch of sky letter by letter while the bit coordinates grow, on your own words.

## Unresolved

- Whether the encoder avatars survive in the new world (kept for now inside spectral-colour apertures; dropped if they clash).
