// The dive: encoding as zooming into the sky. The frame is the current range. The model's candidates
// for the next symbol sit inside it as stars, each at the middle of its slice of the range (a slice
// as wide as its probability), brighter the likelier it is. The real next symbol's star gets
// diffraction spikes and a gold frame, then the view zooms into that slice, which becomes the next
// frame. New faint stars appear as you go deeper. Everything comes from an /api/encode trace.

import { drawStar, rng } from "./sky.js";
import { C } from "./theme.js";
import { displaySymbol, escapeHtml, formatCost, formatOdds } from "./format.js";

const APPEAR_MS = 320;
const ZOOM_MS = 760;
const HOLD_MS = 240;
const MARGIN = 0.06;  // of the width, each side: the frame never touches the edge
const FOOT = 34;      // px kept clear under the frame for the scale bar and compass
const DONE_DEPTH = 4;  // symbols in the resting tunnel
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeOut = (t) => 1 - (1 - t) ** 3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Long texts speed up after the first few symbols: full time for 4, then down to 30%. */
const tempo = (i) => (i < 4 ? 1 : Math.max(0.3, 1 - 0.1 * (i - 3)));

/**
 * The view, in the current range's coordinates, a fraction e of the way through zooming into the
 * slice [lo, hi): the width shrinks geometrically (log space) about the point the zoom leaves in
 * place, so the motion feels like a steady dive. e = 0 → [0, 1]; e = 1 → [lo, hi].
 */
export function zoomView(lo, hi, e) {
  const w1 = hi - lo;
  if (w1 >= 1 - 1e-12) return [0, 1];
  const w = w1 ** e;
  const fixed = lo / (1 - w1);
  return [fixed - fixed * w, fixed + (1 - fixed) * w];
}

/** The bits sent so far, split into the digits both ends of the range share (fixed) and the rest. */
export function readoutParts(runningBits, sharedPrefix) {
  const k = Math.min(sharedPrefix, runningBits.length);
  return { fixed: runningBits.slice(0, k), open: runningBits.slice(k) };
}

const hexRgb = (hex) => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
};

/** A string hash, for seeding: the same step always draws the same sky. */
const hash = (s) => {
  let h = [...s].reduce((a, c) => (Math.imul(a ^ c.codePointAt(0), 16777619)) >>> 0, 2166136261);  // FNV-1a
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;  // mix
  return h >>> 0;
};

export class SkyZoom {
  /** container: the element the canvas fills. readout / caption: elements this writes into. */
  constructor(container, { readout = null, caption = null, scale = null } = {}) {
    Object.assign(this, { container, readout, caption, scale });
    this.canvas = document.createElement("canvas");
    this.canvas.className = "dive-canvas";
    this.canvas.setAttribute("role", "img");
    container.prepend(this.canvas);
    this.result = null;
    this.model = null;
    this.n = 0;           // steps shown
    this.token = 0;       // each show/play/setResult supersedes the ones before
    this.visible = true;
    this.waiters = [];
    new ResizeObserver(() => this._draw(this._still())).observe(container);
    new IntersectionObserver((entries) => {
      this.visible = entries.some((e) => e.isIntersecting);
      if (this.visible) this.waiters.splice(0).forEach((resolve) => resolve());
    }).observe(container);
  }

  get count() { return this.n; }

  /** A new encoding to show (an /api/encode response) and the model that made it. */
  setResult(result, model) {
    this.token++;
    this.result = result;
    this.model = model;
    this.n = 0;
    this.canvas.setAttribute("aria-label", `the range zooming in, one symbol at a time: ${result.text}`);
    this._draw(this._still());
    this._texts();
  }

  /** Jump to the state after n symbols; animate when it's one step on and motion is allowed. */
  async show(n, { animate = false, k = 1 } = {}) {
    if (!this.result) return;
    const mine = ++this.token;
    n = Math.max(0, Math.min(n, this.result.trace.length));
    if (n === this.n) return;
    if (animate && n === this.n + 1 && !reduced()) {
      await this._step(this.n, () => mine !== this.token, k);
      return;
    }
    this.n = n;
    this._draw(this._still());
    this._texts();
  }

  /** Play every symbol from the start; stale() says a newer play has started; onStep(i) after symbol i. */
  async play(stale = () => false, onStep = () => {}) {
    if (!this.result) return;
    const mine = ++this.token;
    const outer = stale;
    stale = () => outer() || mine !== this.token;
    this.n = 0;
    this._draw(this._still());
    this._texts();
    for (let i = 0; i < this.result.trace.length; i++) {
      if (stale()) return;
      if (!this.visible) await new Promise((resolve) => this.waiters.push(resolve));
      if (reduced()) {
        this.n = i + 1;
        this._draw(this._still());
        this._texts();
        await sleep(420);
      } else {
        await this._step(i, stale, tempo(i));
      }
      if (!stale()) onStep(i);
    }
  }

  // ---- drawing ---------------------------------------------------------------------------------

  /** What a resting frame shows: the candidates of the next symbol (or the last slice at the end). */
  _still() {
    const trace = this.result?.trace ?? [];
    if (this.n < trace.length) return { i: this.n, view: [0, 1], appear: 1, chosen: 0, next: 0 };
    return { i: trace.length - 1, view: trace.length ? [trace.at(-1).sub_l_rel, trace.at(-1).sub_h_rel] : [0, 1],
      appear: 1, chosen: 1, next: 0, done: true };
  }

  async _step(i, stale, k = 1) {
    const t = this.result.trace[i];
    await this._tween(APPEAR_MS * k, (e) => this._draw({ i, view: [0, 1], appear: e, chosen: e, next: 0 }), stale);
    if (stale()) return;
    await this._tween(ZOOM_MS * k, (e) => {
      const k = easeOut(e);
      this._draw({ i, view: zoomView(t.sub_l_rel, t.sub_h_rel, k), appear: 1, chosen: 1, next: k });
    }, stale);
    if (stale()) return;
    this.n = i + 1;
    this._draw(this._still());
    this._texts();
    await sleep(HOLD_MS * k);
  }

  _tween(ms, frame, stale) {
    return new Promise((resolve) => {
      const start = performance.now();
      const tick = (now) => {
        if (stale()) { resolve(); return; }
        const e = Math.min(1, (now - start) / ms);
        frame(e);
        if (e < 1) requestAnimationFrame(tick); else resolve();
      };
      requestAnimationFrame(tick);
    });
  }

  _size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const ctx = this.canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  /** The faint background stars of the frame for step i, in that step's range coordinates. */
  _field(i) {
    const t = this.result.trace[i];
    const rand = rng(hash(`${i}:${t?.symbol_id ?? 0}:${this.result.model_id}`));
    return Array.from({ length: 130 }, () => ({ x: rand(), y: rand(), r: 0.3 + 0.8 * rand() ** 5, a: 0.15 + 0.45 * rand() ** 2 }));
  }

  _draw(state) {
    const { ctx, w, h } = this._size();
    ctx.clearRect(0, 0, w, h);
    if (!this.result || !this.result.trace.length) return;
    if (state.done) { this._drawDone(ctx, w, h); return; }
    const { i, view, appear, chosen, next } = state;
    const t = this.result.trace[i];
    const x0 = w * MARGIN, x1 = w * (1 - MARGIN);
    const X = (rel) => x0 + ((rel - view[0]) / (view[1] - view[0])) * (x1 - x0);
    const ink = hexRgb(C.ink), star = hexRgb(C.star), gold = C.gold;
    ctx.save();  // nothing outside the frame's window: the view ends at the margins
    ctx.beginPath();
    ctx.rect(x0 - 2, 0, x1 - x0 + 4, h);
    ctx.clip();

    // the deeper sky: this frame's stars, and the next frame's fading in as the zoom lands
    for (const s of this._field(i)) drawStar(ctx, X(s.x), s.y * h, s.r, ink, s.a * (1 - 0.6 * next));
    if (next > 0 && i + 1 < this.result.trace.length) {
      for (const s of this._field(i + 1)) {
        drawStar(ctx, X(t.sub_l_rel + s.x * (t.sub_h_rel - t.sub_l_rel)), s.y * h, s.r, ink, s.a * next ** 2);
      }
    }

    // the frame: the current range, edge to edge
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(X(0)) + 0.5, 8.5, Math.round(X(1) - X(0)), h - 17 - FOOT);

    // the candidates: one star per slice, at its middle; slice edges as hairlines
    const labelFont = `500 ${w < 520 ? 12 : 13}px ${getComputedStyle(document.body).getPropertyValue("--mono") || "monospace"}`;
    ctx.font = labelFont;
    ctx.textAlign = "center";
    for (const seg of t.top_segments) {
      const a = X(seg.rel_start), b = X(seg.rel_end);
      if (b < -40 || a > w + 40) continue;
      const mid = (a + b) / 2;
      const y = (h - FOOT) * (0.28 + 0.44 * ((hash(`${i}:${seg.char}`) % 1000) / 1000));
      if (b - a > 6) {
        ctx.globalAlpha = 0.5 * appear;
        ctx.strokeStyle = C.line;
        ctx.beginPath(); ctx.moveTo(a + 0.5, 9); ctx.lineTo(a + 0.5, h - 9 - FOOT); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (seg.char === null) continue;  // the many unlikely symbols, lumped: an empty slice
      const r = 1.2 + 6 * Math.sqrt(seg.prob);  // a star, not a disc
      const alpha = (0.3 + 0.7 * Math.sqrt(seg.prob)) * appear;
      if (seg.is_selected) {
        drawStar(ctx, mid, y, r, hexRgb(gold), Math.max(alpha, appear), 10 + 26 * chosen);
      } else {
        drawStar(ctx, mid, y, r, star, alpha * (1 - 0.5 * chosen), seg.prob > 0.2 ? 6 + 10 * seg.prob : 0);
      }
      if (b - a > 14 || seg.is_selected) {
        ctx.globalAlpha = seg.is_selected ? appear : 0.85 * appear * (1 - 0.6 * chosen);
        ctx.fillStyle = seg.is_selected ? gold : C.ink2;
        ctx.fillText(displaySymbol(seg.char), mid, y + r + 16);
        ctx.globalAlpha = 1;
      }
    }

    // the chosen slice, framed in gold (it becomes the next frame)
    if (chosen > 0) {
      const a = X(t.sub_l_rel), b = X(t.sub_h_rel);
      ctx.globalAlpha = chosen;
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(a + 0.75, 8.75, Math.max(1.5, b - a - 1.5), h - 17.5 - FOOT);
      const k = Math.min(12, (b - a) / 3);
      ctx.lineWidth = 2;
      for (const [x, dx] of [[a, 1], [b, -1]]) {
        for (const [y, dy] of [[8, 1], [h - 8 - FOOT, -1]]) {
          ctx.beginPath(); ctx.moveTo(x + dx * k, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * k); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /**
   * The resting state: a tunnel of gold frames for the last few symbols, each inside the one before,
   * placed where its slice really lies and labelled with its odds, down to the final point. Frames
   * are shrunk to a fixed share so the trail reads at any odds; labels and the scale bar carry widths.
   */
  _drawDone(ctx, w, h) {
    const trace = this.result.trace;
    const N = trace.length;
    const v = Math.max(0, N - DONE_DEPTH);
    let L = w * MARGIN, R = w * (1 - MARGIN), T = 8, B = h - 8 - FOOT;
    const ink = hexRgb(C.ink), star = hexRgb(C.star), gold = C.gold;
    for (const s of this._field(v)) drawStar(ctx, L + s.x * (R - L), T + s.y * (B - T), s.r, ink, s.a);
    for (const seg of trace[v].top_segments) {
      if (seg.char === null) continue;
      const y = T + (B - T) * (0.2 + 0.6 * ((hash(`${v}:${seg.char}`) % 1000) / 1000));
      drawStar(ctx, L + ((seg.rel_start + seg.rel_end) / 2) * (R - L), y, 0.9 + 4 * Math.sqrt(seg.prob), star, 0.2 + 0.5 * Math.sqrt(seg.prob));
    }
    ctx.strokeStyle = gold;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(L) + 0.5, T + 0.5, Math.round(R - L), B - T);
    ctx.font = `500 ${w < 520 ? 11 : 12}px ${C.mono}`;
    ctx.textAlign = "left";
    for (let k = v; k < N; k++) {
      const t = trace[k];
      const W = (R - L) * 0.62, H = (B - T) * 0.74;
      const centre = L + (R - L) * ((t.sub_l_rel + t.sub_h_rel) / 2);
      const nl = Math.min(Math.max(centre - W / 2, L + 8), R - 8 - W);
      [L, R, T, B] = [nl, nl + W, T + (B - T - H) / 2, T + (B - T - H) / 2 + H];
      ctx.globalAlpha = 0.45 + 0.55 * ((k - v + 1) / (N - v));
      ctx.lineWidth = k === N - 1 ? 2 : 1.25;
      ctx.strokeRect(L + 0.5, T + 0.5, R - L - 1, B - T - 1);
      ctx.fillStyle = gold;
      ctx.fillText(`${displaySymbol(t.symbol)}  ${formatOdds(t.prob)}`, L + 6, T + 15);
    }
    ctx.globalAlpha = 1;
    drawStar(ctx, (L + R) / 2, (T + B) / 2, 4, hexRgb(gold), 1, Math.min(22, (B - T) / 2.5));
  }

  // ---- the caption and the readout ---------------------------------------------------------------

  _texts() {
    const r = this.result;
    if (!r) return;
    if (!r.trace.length) {
      if (this.caption) this.caption.textContent = "";
      if (this.readout) this.readout.textContent = "";
      return;
    }
    const n = this.n;
    const last = r.trace[n - 1];
    const next = r.trace[n];
    if (this.caption) {
      if (next) {
        this.caption.innerHTML = `<span class="dive-sym">${escapeHtml(displaySymbol(next.symbol))}</span> ` +
          `${escapeHtml(formatOdds(next.prob))} → <b>${formatCost(next.prob)}</b>`;
      } else {
        this.caption.innerHTML = `<b>${escapeHtml(r.text)}</b> in <b>${r.stats.payload_bits} bits</b>, not ${r.stats.utf8_bits}`;
      }
    }
    if (this.scale) {  // the frame's width: the range still possible, as a power of two
      // at rest after the last symbol, the view is three symbols back (see _drawDone)
      const viewStep = n === r.trace.length ? Math.max(0, n - DONE_DEPTH) : n;
      const log2 = viewStep ? r.trace[viewStep - 1].log2_width_after : 0;
      this.scale.innerHTML = viewStep ? `frame = 2<sup>−${Math.abs(log2).toFixed(1)}</sup> of the line` : "frame = the whole line [0, 1)";
    }
    if (this.readout) {
      const { fixed, open } = readoutParts(last?.running_bits ?? "", last?.shared_prefix_bits ?? 0);
      const bits = n === r.trace.length ? r.bits : (last?.running_bits ?? "");
      const shown = n === r.trace.length ? { fixed: r.bits, open: "" } : { fixed, open };
      const plain = 8 * new TextEncoder().encode([...r.text].slice(0, last ? last.char_end : 0).join("")).length;
      this.readout.innerHTML = `<span class="dive-bits">0.<span class="fixed">${shown.fixed}</span>` +
        `<span class="open">${shown.open}</span></span>` +
        `<span class="dive-count"><b>${bits.length}</b> bits sent · plain text ${plain}</span>`;
    }
  }
}
