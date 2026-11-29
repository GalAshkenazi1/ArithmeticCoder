# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who click through from a LinkedIn post to the live demo (https://galashk-arithmetic-coder.hf.space):
curious technical people and recruiters, often on a phone, giving it a few minutes. The showcase is a
portfolio piece. A second way in is the GitHub README (animated GIF, four screenshots, live-demo link).

## Product Purpose

The encoder showcase makes arithmetic coding with language models tangible: a model guesses each next
symbol, and the better it guesses, the fewer bits the message needs.

A visit succeeds when the visitor leaves with:

- **the core idea:** better guessing means fewer bits, understood with no prior math;
- **their own text, tried:** they typed a message and watched it encode, then decode back;
- **the model comparison:** a sense of how the encoder families and tokenizers differ (Compare page,
  The encoders page, the studies).

## Positioning

Nothing on screen is an illustration: every number and animation comes from the live coder and real
models. One exact integer arithmetic coder (a test checks that every encoding decodes back) sits behind
ten encoders in four families: character models trained on plays, novels, Wikipedia, children's stories
and Python; byte and word models trained on web text; OpenAI's GPT-2 run on the project's own nanoGPT
code and byte-pair-encoding tokenizer; and two no-model baselines. The coder is the same for all of
them, so the only difference a visitor sees is how well each model guesses.

## Operating Context

- Four pages:
  - **Start** (`frontend/index.html`): an animated explainer in chapters: a race between plain text and
    an encoder, then "Characters, bytes and symbols", "A bit halves the possibilities", "Good guesses are
    cheap", "'Word' in 12 bits", "Compare bits per character", "Four families of encoders".
  - **Encode** (`frontend/encode.html`): type up to 280 characters and watch every symbol shrink the
    interval on the coding ladder, with playback controls and a receiver that decodes the bits.
  - **Compare** (`frontend/compare.html`): two encoders 1-v-1 on the same text, per character.
  - **The encoders** (`frontend/encoders.html`): the four families and ten models, with their training
    text and examples.
- A guided tour (shown once, then on request) and glossary popovers on every defined term.
- Hosted on Hugging Face Spaces, built from a GitHub release tag, CPU only. GPT-2 takes about 2 s to
  encode a sentence there and 8 s for the 280-character maximum; small models answer in under 1 s.
  The server rate-limits per IP and returns 503 when the models stay busy.

## Capabilities and Constraints

- **Frontend:** plain HTML, CSS and JS modules served by FastAPI. No build step, no CDN, nothing loaded
  from third parties. Binding.
- **API (JSON only):** `/api/models`, `/api/encode`, `/api/decode`, `/api/tokenize`, `/api/health`.
- **Input:** messages up to 280 characters (`MAX_MESSAGE_CHARS`); the Start page's own-text input takes 24.
  Character models accept only their vocabulary (65 characters, or 96 printable ASCII); the byte, word
  and GPT-2 encoders take any text.
- **Units:** encoders are compared in bits per character, because they cut text differently; plain text
  costs 8 bits per byte.
- **Existing device support:** taps open definitions, ladder boxes and chart tooltips; touch targets are
  at least 40 px; the Start page's animation stacks on narrow screens; installable as a home-screen app
  (manifest, icons, network-first service worker).
- **Terminology** (defined in `frontend/js/glossary.js`): character, byte, symbol, bit, bits per
  character, cost, interval, shortest binary fraction, bits sent, probability, encoder.
- **Outside the web showcase:** the peer-to-peer command-line chat and relay, the five studies, and the
  training recipes live in the same repository.

## Brand Commitments

- **Name and line:** "Fewer bits, by guessing the next letter" (page title, README, Space). Installed
  app name: "Arithmetic Coding Showcase" / "Arith Coder".
- **Voice (binding):** plain language. Short sentences, every term defined where it appears (glossary
  popovers), British spelling ("licence", "colour").
- **Encoder personas:** each model has a title and an avatar (`frontend/js/encoders.js`,
  `frontend/js/avatars.js`): Shakespearian, Victorian Novelist, Encyclopedia, Storyteller, Python, Web
  Byte, Web Word, GPT-2, No-Model Byte, No-Model ASCII.

## Evidence on Hand

- Measured headline: the 0.8M-parameter Shakespeare model sends "To be, or not to be, that is the
  question:" in 90 bits instead of 336; GPT-2 needs 52.
- Five studies with results: `studies/01_compare_models` to `studies/05_tokenizations` (CSV, Markdown,
  charts).
- Plain-language background with measured numbers: `deliberates/model_families.md`.
- Screenshots and an animated GIF: `docs/images/` (start, encode, compare, texts, encoders, phone,
  range-animation.gif).
- None on hand, so never fabricate: testimonials, user counts, usage statistics, press, endorsements.

## Product Principles

1. **The idea first, in minutes.** A visitor on a phone should get "better guessing means fewer bits"
   before any depth.
2. **Their own text is the way in.** Typing a message and watching it encode beats reading about it.
3. **Everything shown is computed.** Numbers and animations come from the live coder and models, never
   from mock-ups.
4. **Compare fairly.** Bits per character across encoders, with plain text's 8 as the yardstick.
5. **Define every word where it appears.**
