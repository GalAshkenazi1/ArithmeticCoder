// The Deep Field's colours, for code that draws (SVG and canvas). They live in app.css as custom
// properties on :root, so the stylesheet is the one place a colour is decided.

const cache = new Map();

/** The value of --<name> on :root, e.g. color("gold") → "#d9a441". */
export function color(name) {
  if (!cache.has(name)) {
    cache.set(name, getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim());
  }
  return cache.get(name);
}

/** The colours by role. */
export const C = {
  get ground() { return color("ground"); },    // the night sky
  get plate() { return color("plate"); },      // a framed view, a step above the sky
  get plate2() { return color("plate-2"); },   // a well inside a plate
  get ink() { return color("ink"); },          // starlight: text and lines
  get ink2() { return color("ink-2"); },
  get muted() { return color("muted"); },
  get line() { return color("line"); },        // hairlines and grids
  get line2() { return color("line-2"); },
  get gold() { return color("gold"); },        // the frame, the chosen slice, the current letter
  get star() { return color("star"); },        // the other candidates
  get starDim() { return color("star-dim"); },
  get plain() { return color("plain"); },      // plain text, the 8-bits-a-byte reference
  get bad() { return color("bad"); },
  get mono() { return color("mono"); },        // the font for symbols and numbers
  get sideA() { return color("side-a"); },     // compare: the top encoder
  get sideB() { return color("side-b"); },     // compare: the bottom encoder
  /** A family's spectral colour: "characters", "bytes-words", "pretrained" or "baselines". */
  family(id) { return color(`fam-${id}`) || color("ink-2"); },
};
