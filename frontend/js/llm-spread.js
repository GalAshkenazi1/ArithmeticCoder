// The start page's animation of the core idea, one symbol at a time, sending and then receiving.
// Sending:
//   1. the text so far goes into the language model;
//   2. the model gives every possible next symbol a probability (the bars);
//   3. the probabilities spread over the current range as slices, each as wide as its probability;
//   4. the real next symbol's slice is chosen, and it stretches to become the new range.
// Receiving: the same model makes the same guesses, so the receiver draws the same slices; the
// received number (the green dot) lands in one slice, and that slice's symbol is the next one.
// Everything is drawn in one SVG with a fixed viewBox, so it scales with the stage. Wide stages lay
// the pieces out left to right; narrow ones (phones) stack them, so the text stays readable.

import { avatarSvg, persona } from "./encoders.js";
import { displaySymbol, formatCost, formatDecimal, formatOdds, svgEl } from "./format.js";

const TOP_K = 5;  // bars for the likeliest symbols, plus one for "everything else"
const MONO = "ui-monospace, Consolas, monospace";
const VIOLET = "#9085e9";
const PINK = "#d55181";
const GREEN = "#4ade80";
const NARROW_BELOW = 560;  // px of stage width
const MAX_LABEL = 11;      // characters of a symbol's label before it's cut short

/** Where everything goes, side by side (wide) or stacked (narrow). Sizes are in viewBox units. */
const LAYOUTS = {
  wide: {
    W: 760, H: 352, caption: 12,
    textCaption: [16, 28], textBox: { x: 16, y: 38, w: 240, h: 52 }, prefix: [30, 71, 18],
    arrow1: [260, 64, 286, 64],
    model: { x: 292, y: 24, w: 180, h: 80, face: [302, 42, 1.1], title: [354, 56, 14], sub: [354, 73, 11.5], status: [354, 91, 11.5] },
    arrow2: [476, 64, 500, 64],
    barsCaption: [506, 28], bars: { x: 606, w: 88, y0: 40, dy: 20, label: 13, odds: 11.5 },
    spreadPath: "M 640 168 C 640 192, 420 182, 380 204",
    rangeCaption: [24, 198], line: { x0: 24, x1: 736, y: 238 }, seg: { y: 248, h: 34 }, ends: 12,
    choice: [380, 312, 14], bits: [380, 336, 12.5],
  },
  narrow: {
    W: 360, H: 500, caption: 12,
    textCaption: [16, 20], textBox: { x: 16, y: 28, w: 328, h: 44 }, prefix: [28, 56, 17],
    arrow1: [180, 74, 180, 88],
    model: { x: 16, y: 92, w: 328, h: 58, face: [24, 101, 1], title: [72, 117, 14], sub: [72, 134, 11.5], status: [336, 125, 11.5],
      statusAnchor: "end" },
    arrow2: [180, 152, 180, 166],
    barsCaption: [16, 184], bars: { x: 128, w: 130, y0: 192, dy: 22, label: 14, odds: 12 },
    spreadPath: "M 190 326 C 190 342, 180 338, 180 352",
    rangeCaption: [16, 370], line: { x0: 16, x1: 344, y: 400 }, seg: { y: 410, h: 36 }, ends: 12,
    choice: [180, 470, 13.5], bits: [180, 492, 12],
  },
};

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Animate fn(e) for e from 0 to 1 over ms (eased); ends early when stale() says so. */
function tween(ms, fn, stale) {
  if (reducedMotion()) { fn(1); return Promise.resolve(); }
  return new Promise((resolve) => {
    const start = performance.now();
    const frame = (now) => {
      if (stale()) { resolve(); return; }
      const t = Math.min(1, (now - start) / ms);
      fn(ease(t));
      if (t < 1) requestAnimationFrame(frame); else resolve();
    };
    requestAnimationFrame(frame);
  });
}

const mix = (a, b, e) => a + (b - a) * e;
const setAttrs = (el, attrs) => { for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); };
const label = (s) => { const d = displaySymbol(s); return d.length > MAX_LABEL ? `${d.slice(0, MAX_LABEL - 1)}…` : d; };

export class SpreadAnimation {
  constructor(container) {
    this.container = container;
    this.svg = svgEl("svg", { class: "spread-svg", role: "img", "aria-label": "the language model's probabilities spread over the range" });
    container.appendChild(this.svg);
    this.L = LAYOUTS.wide;
  }

  _lineX(rel) {
    const { x0, x1 } = this.L.line;
    return x0 + rel * (x1 - x0);
  }

  /** The fixed parts: the text box, the model, the arrows and the captions. */
  _scene(model, receiving) {
    const L = this.L;
    const svg = this.svg;
    svg.setAttribute("viewBox", `0 0 ${L.W} ${L.H}`);
    svg.replaceChildren();
    const defs = svgEl("defs");
    defs.innerHTML = `<marker id="spread-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0,0 L10,5 L0,10 z" fill="#59647a"/></marker>
      <clipPath id="spread-avatar-clip"><circle cx="20" cy="20" r="20"/></clipPath>`;
    svg.appendChild(defs);
    const caption = ([x, y], text) => svg.appendChild(svgEl("text", { x, y, "font-size": L.caption, fill: "#a3a29b" }, text));
    const arrow = ([x1, y1, x2, y2]) => svg.appendChild(svgEl("line", { x1, y1, x2, y2, stroke: "#59647a", "stroke-width": 1.5,
      "marker-end": "url(#spread-arrow)" }));

    // 1. the text so far (sending) or decoded so far (receiving)
    caption(L.textCaption, receiving ? "decoded so far" : "the text so far");
    const tb = L.textBox;
    svg.appendChild(svgEl("rect", { x: tb.x, y: tb.y, width: tb.w, height: tb.h, rx: 10, fill: "#0e1420",
      stroke: receiving ? "rgba(74,222,128,0.45)" : "#2f3a4e" }));
    this.prefix = svgEl("text", { x: L.prefix[0], y: L.prefix[1], "font-size": L.prefix[2], "font-family": MONO, fill: "#f0efec" });
    svg.appendChild(this.prefix);
    arrow(L.arrow1);

    // 2. the language model
    const m = L.model;
    this.modelBox = svgEl("rect", { x: m.x, y: m.y, width: m.w, height: m.h, rx: 14, fill: "#151c2b", stroke: "#3a4560", "stroke-width": 1.5 });
    svg.appendChild(this.modelBox);
    const face = svgEl("g", { transform: `translate(${m.face[0]} ${m.face[1]}) scale(${m.face[2]})`, "clip-path": "url(#spread-avatar-clip)" });
    face.innerHTML = avatarSvg(model).replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    svg.appendChild(face);
    svg.appendChild(svgEl("text", { x: m.title[0], y: m.title[1], "font-size": m.title[2], "font-weight": 650, fill: "#f0efec" },
      persona(model).title.replace(/ Encoder$/, "")));
    svg.appendChild(svgEl("text", { x: m.sub[0], y: m.sub[1], "font-size": m.sub[2], fill: "#c3c2b7" },
      receiving ? "the same model" : "language model"));
    this.status = svgEl("text", { x: m.status[0], y: m.status[1], "font-size": m.status[2], fill: "#a3a29b",
      "text-anchor": m.statusAnchor ?? "start" }, "");
    svg.appendChild(this.status);
    arrow(L.arrow2);

    // 3. its probabilities
    caption(L.barsCaption, receiving ? "the same guesses" : "its guesses for the next symbol");
    this.bars = svgEl("g");
    svg.appendChild(this.bars);

    // 4. the range
    caption(L.rangeCaption, this.L === LAYOUTS.wide ? "the range: every message that starts with the text so far" : "the range");
    const { x0, x1, y } = L.line;
    svg.appendChild(svgEl("line", { x1: x0, x2: x1, y1: y, y2: y, stroke: "#c3c2b7", "stroke-width": 1.5 }));
    for (const x of [x0, x1]) svg.appendChild(svgEl("line", { x1: x, x2: x, y1: y - 6, y2: y + 6, stroke: "#c3c2b7", "stroke-width": 1.5 }));
    this.lo = svgEl("text", { x: x0, y: y - 10, "font-size": L.ends, "font-family": MONO, fill: "#c3c2b7" });
    this.hi = svgEl("text", { x: x1, y: y - 10, "font-size": L.ends, "font-family": MONO, fill: "#c3c2b7", "text-anchor": "end" });
    svg.append(this.lo, this.hi);
    this.spreadArrow = svgEl("path", { d: L.spreadPath, fill: "none", stroke: "#59647a", "stroke-width": 1.5, "stroke-dasharray": "4 4",
      "marker-end": "url(#spread-arrow)", opacity: 0 });
    svg.appendChild(this.spreadArrow);
    this.segments = svgEl("g");
    this.marks = svgEl("g");  // the pointer at the chosen slice, and (receiving) the received number
    svg.append(this.segments, this.marks);
    this.choice = svgEl("text", { x: L.choice[0], y: L.choice[1], "font-size": L.choice[2], fill: "#f0efec", "text-anchor": "middle" });
    this.bitsLine = svgEl("text", { x: L.bits[0], y: L.bits[1], "font-size": L.bits[2], "font-family": MONO, fill: GREEN,
      "text-anchor": "middle" });
    svg.append(this.choice, this.bitsLine);
  }

  _range(lo, hi) {
    this.lo.textContent = lo;
    this.hi.textContent = hi;
  }

  /** A small violet pointer above the chosen slice: it may be too thin to see on its own. */
  _pointAt(x) {
    const y = this.L.seg.y - 3;
    this.marks.appendChild(svgEl("path", { d: `M ${x - 6} ${y - 9} L ${x + 6} ${y - 9} L ${x} ${y} z`, fill: VIOLET }));
  }

  /**
   * Play the message, sending or receiving. result: an /api/encode response; stale(): true once
   * replaced; speed: >1 plays faster; onStep(i): called after symbol i.
   */
  async play(model, result, stale, { receiving = false, speed = 1, onStep = () => {} } = {}) {
    const wait = (ms) => (reducedMotion() ? sleep(Math.min(ms, 900) / speed) : sleep(ms / speed));
    const run = (ms, fn) => tween(ms / speed, fn, stale);
    this.L = this.container.clientWidth < NARROW_BELOW ? LAYOUTS.narrow : LAYOUTS.wide;
    const { bars: B, line: LINE, seg: SEG } = this.L;
    this._scene(model, receiving);
    const chars = [...result.text];
    const trace = result.trace;
    const bits = result.trace.at(-1)?.running_bits ?? "";
    this._range("0", "1");
    this.bitsLine.textContent = receiving ? `received: 0.${bits}` : "sent: none yet";
    for (let i = 0; i < trace.length; i++) {
      const t = trace[i];
      const prev = trace[i - 1];
      if (stale()) return;
      this.bars.replaceChildren();
      this.segments.replaceChildren();
      this.marks.replaceChildren();
      this.bars.setAttribute("opacity", 1);
      this.choice.textContent = "";
      this.spreadArrow.setAttribute("opacity", 0);
      if (prev) this._range(formatDecimal(prev.l_dec_after, prev.dec_shared_after), formatDecimal(prev.h_dec_after, prev.dec_shared_after));

      // 1-2: the text so far goes in, the model thinks
      this.prefix.textContent = `${chars.slice(0, t.char_start).join("")}▍`;
      this.status.textContent = "reading…";
      await run(500, (e) => this.modelBox.setAttribute("stroke", e < 0.5 ? (receiving ? GREEN : VIOLET) : "#3a4560"));
      this.status.textContent = receiving ? "same guesses" : "its guesses";

      // 3: its probabilities, the likeliest few as bars plus "everything else"
      const known = t.top_segments.filter((s) => s.char !== null);
      const top = [...known].sort((a, b) => b.prob - a.prob).slice(0, TOP_K);
      const rest = 1 - top.reduce((sum, s) => sum + s.prob, 0);
      const rows = [...top.map((s) => ({ seg: s, text: label(s.char), p: s.prob })), { seg: null, text: "…", p: rest }];
      // bars scale to the likeliest guess (a big model spreads its bets thin); "the rest" is cut at full width
      const scale = B.w / Math.max(top[0]?.prob ?? 1, 0.05);
      const barRects = rows.map((row, k) => {
        const y = B.y0 + k * B.dy;
        this.bars.appendChild(svgEl("text", { x: B.x - 8, y: y + 12, "font-size": B.label, "font-family": MONO, fill: "#f0efec",
          "text-anchor": "end" }, row.text));
        const rect = svgEl("rect", { x: B.x, y: y + 2, width: 0, height: 13, rx: 3, fill: row.seg ? PINK : "#3a4152" });
        this.bars.appendChild(rect);
        this.bars.appendChild(svgEl("text", { x: B.x + B.w + 6, y: y + 12, "font-size": B.odds, fill: "#c3c2b7" },
          row.seg ? formatOdds(row.p) : "the rest"));
        return { rect, x: B.x, y: y + 2, w: Math.max(2, Math.min(B.w, row.p * scale)), h: 13, selected: Boolean(row.seg?.is_selected) };
      });
      await run(450, (e) => barRects.forEach((b) => b.rect.setAttribute("width", b.w * e)));
      await wait(250);
      if (stale()) return;

      // 4: spread: every slice flies from its bar to its place in the range (the rest come out of "…")
      this.spreadArrow.setAttribute("opacity", 1);
      const flying = t.top_segments.map((seg) => {
        const k = top.indexOf(seg);
        const from = barRects[k >= 0 ? k : barRects.length - 1];
        const x0 = this._lineX(seg.rel_start);
        const x1 = this._lineX(seg.rel_end);
        const isTop = k >= 0;
        const rect = svgEl("rect", { rx: 4, fill: isTop ? "rgba(213,81,129,0.16)" : "#1a2130",
          stroke: isTop ? "rgba(213,81,129,0.75)" : "#2c3546", "stroke-width": 1 });
        this.segments.appendChild(rect);
        return { seg, rect, from, to: { x: x0 + (x1 - x0 > 4 ? 1 : 0), y: SEG.y, w: Math.max(1, x1 - x0 - (x1 - x0 > 4 ? 2 : 0)), h: SEG.h } };
      });
      await run(900, (e) => {
        for (const f of flying) {
          setAttrs(f.rect, { x: mix(f.from.x, f.to.x, e), y: mix(f.from.y, f.to.y, e), width: mix(f.from.w, f.to.w, e),
            height: mix(f.from.h, f.to.h, e) });
        }
        this.bars.setAttribute("opacity", 1 - 0.6 * e);
      });
      if (stale()) return;
      for (const f of flying) {  // the symbols' labels, where they fit
        const w = f.to.w;
        const text = f.seg.char === null ? "" : label(f.seg.char);
        if (text && w > 8.4 * text.length + 4) {
          this.segments.appendChild(svgEl("text", { x: f.to.x + w / 2, y: SEG.y + SEG.h / 2 + 5, "font-size": 13.5, "font-family": MONO,
            "text-anchor": "middle", fill: "#f2b8cf" }, text));
        }
      }
      await wait(350);
      if (stale()) return;

      const chosen = flying.find((f) => f.seg.is_selected);
      if (receiving) {
        // the received number lands in exactly one slice: that's the next symbol
        const x = this._lineX(Math.min(1, Math.max(0, t.received_rel_before ?? t.r_rel_before)));
        this.marks.appendChild(svgEl("line", { x1: x, x2: x, y1: LINE.y - 2, y2: SEG.y + SEG.h + 4, stroke: GREEN, "stroke-width": 1.5 }));
        this.marks.appendChild(svgEl("circle", { cx: x, cy: LINE.y, r: 5.5, fill: "#0ca30c", stroke: "#0e1420", "stroke-width": 2 }));
        await wait(550);
        if (stale()) return;
      }

      // 5: the real next symbol's slice is chosen...
      setAttrs(chosen.rect, { fill: VIOLET, stroke: "#c9c2ff", "stroke-width": 1.5 });
      if (!receiving) this._pointAt(chosen.to.x + chosen.to.w / 2);
      barRects.find((b) => b.selected)?.rect.setAttribute("fill", VIOLET);
      this.bars.setAttribute("opacity", 1);
      this.segments.querySelectorAll("text").forEach((el) => {
        const x = Number(el.getAttribute("x"));
        if (x >= chosen.to.x && x <= chosen.to.x + chosen.to.w) el.setAttribute("fill", "#ffffff");
      });
      const sym = `'${displaySymbol(t.symbol)}'`;
      this.choice.textContent = receiving ? `the number lands in ${sym}`
        : `${sym} had ${formatOdds(t.prob)} → costs ${formatCost(t.prob)}`;
      if (receiving) this.prefix.textContent = `${chars.slice(0, t.char_end).join("")}▍`;
      await wait(800);
      if (stale()) return;

      // 6: ...and stretches to become the new range
      this.segments.querySelectorAll("text").forEach((el) => el.remove());
      this.marks.replaceChildren();
      const c = chosen.to;
      await run(700, (e) => {
        setAttrs(chosen.rect, { x: mix(c.x, LINE.x0, e), width: mix(c.w, LINE.x1 - LINE.x0, e) });
        for (const f of flying) if (f !== chosen) f.rect.setAttribute("opacity", 1 - e);
      });
      if (stale()) return;
      this._range(formatDecimal(t.l_dec_after, t.dec_shared_after), formatDecimal(t.h_dec_after, t.dec_shared_after));
      if (!receiving) {
        this.bitsLine.textContent = t.running_bits ? `sent: 0.${t.running_bits}${t.bits_added ? `  (+${t.bits_added})` : "  (+0)"}`
          : "sent: none yet";
      }
      onStep(i);
      await wait(500);
    }
    if (stale()) return;
    this.prefix.textContent = result.text;
    this.status.textContent = "done";
    this.bars.replaceChildren();
    this.segments.replaceChildren();
    this.marks.replaceChildren();
    this.spreadArrow.setAttribute("opacity", 0);
    this.choice.textContent = receiving ? `the text is back: ${chars.length} characters from ${result.stats.payload_bits} bits`
      : `the whole message: ${result.stats.payload_bits} bits instead of ${result.stats.utf8_bits}`;
  }
}
