// One encoder, many texts: the same encoder reads two to six texts. Each text's characters are
// coloured by what they cost (nearly free ones fade into the card, surprises glow), with its bits
// per character against plain text's 8. The numbers come from the real encoder (the API).

import * as api from "./api.js";
import { charCosts } from "./char-costs.js";
import { EncoderPicker, pickerElements } from "./encoder-picker.js";
import { persona } from "./encoders.js";
import { displayChar, escapeHtml } from "./format.js";
import { initGlossary } from "./glossary.js";

const SETS = [
  { label: "its kind of text vs the rest", model: "python_small",
    note: "Each encoder is cheapest on the kind of text it learned from. Switch encoder and watch the order change.",
    texts: ["def add(a, b):\n    return a + b", "My lord, I pray thee, hear me speak.",
      "Once upon a time, there was a little cat.", "Please contact us for more information."] },
  { label: "predictable vs surprising", model: "web_bytes",
    note: "Counting and well-worn phrases are nearly free; a random string costs about as much as plain text.",
    texts: ["one, two, three, four, five, six, seven", "the cat sat on the mat",
      "Zebras quietly juggle purple violins.", "xq zvbk wpj rtyl mnq"] },
  { label: "same meaning, other words", model: "gpt2",
    note: "Four ways to say thanks: the common ones are cheap, the unusual ones are paid for in bits.",
    texts: ["Thank you very much.", "Many thanks.", "I am deeply grateful to you.", "Cheers, mate!"] },
  { label: "other languages", model: "gpt2",
    note: "GPT-2 read mostly English: other languages cost more, and Hebrew most of all (2 bytes a letter).",
    texts: ["Good morning, my friend.", "Bonjour, mon ami.", "Guten Morgen, mein Freund.", "בוקר טוב, חבר שלי."] },
];
const ANY_TEXT = ["web_bytes", "gpt2", "web_words", "uniform_bytes"];  // offered when the encoder can't take a text
const MIN_ROWS = 2;
const MAX_ROWS = 6;
// cost of one character, in bits: the bins' lower edges, and the sequential blue ramp (dark card -> bright)
const HEAT_EDGES = [0.25, 1, 2, 3, 4.5, 6.5, 9];
const HEAT_FILL = ["#0e3d7e", "#1757ac", "#2370cd", "#338ced", "#6aabf1", "#9dc8f7", "#cce3fd"];
const DARK_INK_FROM = 3;  // bins from here on are light enough for dark text

const $ = (id) => document.getElementById(id);
const state = { models: [], model: null, rows: [], debounce: null, token: 0 };
const cache = new Map();
const encode = (modelId, text) => {
  const key = `${modelId}:${text}`;
  if (!cache.has(key)) cache.set(key, api.encode(modelId, text).catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};

initGlossary();
const picker = new EncoderPicker(pickerElements($("picker")), { onSelect: (m) => { state.model = m; showModel(); encodeAll(); } });

function heatBin(bits) {
  let k = -1;
  while (k + 1 < HEAT_EDGES.length && bits >= HEAT_EDGES[k + 1]) k++;
  return k;  // -1: nearly free (no fill)
}

$("heat-scale").innerHTML = [-1, ...HEAT_FILL.keys()].map((k) =>
  `<i style="background:${k < 0 ? "transparent" : HEAT_FILL[k]}"></i>`).join("");

// ---- the rows -------------------------------------------------------------------------------------

function addRow(text = "") {
  if (state.rows.length >= MAX_ROWS) return;
  const el = document.createElement("article");
  el.className = "text-row";
  el.innerHTML = `<div class="text-row-top">
      <textarea class="text-input" rows="1" maxlength="160" spellcheck="false" aria-label="a text"></textarea>
      <div class="heat" role="button" tabindex="0" title="edit this text" aria-label="edit this text"></div>
      <button type="button" class="remove-row" title="remove this text" aria-label="remove this text">×</button>
    </div>
    <div class="text-stats">
      <div class="bpc-track" title="bits per character, against plain text's 8"><span class="bpc-fill"></span></div>
      <span class="bpc-value"></span>
      <span class="row-rank"></span>
    </div>
    <p class="row-error error" role="alert"></p>`;
  const row = { el, input: el.querySelector("textarea"), result: null, error: null };
  row.input.value = text;
  row.input.addEventListener("input", () => { fit(row.input); scheduleEncode(); });
  // the text shows once: coloured by cost, and as a text box while it's being edited
  const edit = () => { el.classList.add("editing"); fit(row.input); row.input.focus(); };
  const heatEl = el.querySelector(".heat");
  heatEl.addEventListener("click", edit);
  heatEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); edit(); } });
  row.input.addEventListener("blur", () => { if (row.input.value) el.classList.remove("editing"); });
  if (!text) el.classList.add("editing");
  el.querySelector(".remove-row").addEventListener("click", () => {
    if (state.rows.length <= MIN_ROWS) return;
    state.rows.splice(state.rows.indexOf(row), 1);
    el.remove();
    render();
    writeUrl();
  });
  state.rows.push(row);
  $("rows").appendChild(el);
  fit(row.input);
  syncButtons();
  return row;
}

/** Grow a textarea to its content (code and two-line texts). */
function fit(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight + 2}px`;
}

function syncButtons() {
  $("add-row").disabled = state.rows.length >= MAX_ROWS;
  state.rows.forEach((r) => { r.el.querySelector(".remove-row").disabled = state.rows.length <= MIN_ROWS; });
}

function unknownChars(model, text) {
  if (!model.vocab) return [];
  const vocab = new Set(model.vocab);
  return [...new Set([...text].filter((c) => !vocab.has(c)))];
}

function scheduleEncode() {
  clearTimeout(state.debounce);
  state.debounce = setTimeout(encodeAll, 300);
}

async function encodeAll() {
  const token = ++state.token;
  const model = state.model;
  writeUrl();
  await Promise.all(state.rows.map(async (row) => {
    const text = row.input.value;
    row.result = null;
    row.error = null;
    if (!text) return;
    const unknown = unknownChars(model, text);
    if (unknown.length) {
      row.error = `The ${persona(model).title} can't take ${unknown.slice(0, 4).map((c) => `'${displayChar(c)}'`).join(" ")}.`;
      return;
    }
    try { row.result = await encode(model.id, text); } catch (e) { row.error = e.message; }
  }));
  if (token === state.token) render();
}

/** A text not (yet) encoded: shown as it is, uncoloured. */
const plain = (text) => escapeHtml(text).replace(/\n/g, "<br>");

function render() {
  const done = state.rows.filter((r) => r.result);
  const bpcs = done.map((r) => r.result.stats.bpc);
  const [lo, hi] = [Math.min(...bpcs), Math.max(...bpcs)];
  for (const row of state.rows) {
    const heat = row.el.querySelector(".heat");
    const fill = row.el.querySelector(".bpc-fill");
    const value = row.el.querySelector(".bpc-value");
    const rank = row.el.querySelector(".row-rank");
    const errorEl = row.el.querySelector(".row-error");
    errorEl.innerHTML = "";
    row.el.classList.toggle("failed", Boolean(row.error));
    if (row.error) {
      heat.innerHTML = plain(row.input.value);
      fill.style.width = "0";
      value.textContent = "";
      rank.textContent = "";
      const fallback = ANY_TEXT.map((id) => state.models.find((m) => m.id === id && m.available)).find(Boolean);
      errorEl.innerHTML = `${escapeHtml(row.error)}${fallback && fallback !== state.model
        ? ` <button type="button" class="fix">switch to the ${escapeHtml(persona(fallback).title)}</button>` : ""}`;
      errorEl.querySelector(".fix")?.addEventListener("click", () => { state.model = fallback; showModel(); encodeAll(); });
      continue;
    }
    if (!row.result) { heat.innerHTML = plain(row.input.value); fill.style.width = "0"; value.textContent = ""; rank.textContent = ""; continue; }
    const r = row.result;
    const costs = charCosts(r.text, r.trace);
    heat.innerHTML = costs.chars.map((ch, c) => {
      const bits = costs.perChar[c];
      const k = heatBin(bits);
      const style = k < 0 ? "" : ` style="background:${HEAT_FILL[k]};color:${k >= DARK_INK_FROM ? "#0b0f17" : "#f0efec"}"`;
      const shown = ch === "\n" ? "↵" : ch === " " ? "&nbsp;" : escapeHtml(ch);
      const tile = `<span class="hc${k < 0 ? " free" : ""}${ch === "\n" ? " nl" : ""}" data-c="${c}"${style}>${shown}</span>`;
      // a word's tiles stay together on one line: lines break only at spaces and newlines
      const gap = ch === " " || ch === "\n";
      return `${gap ? "</span>" : ""}${tile}${ch === "\n" ? "<br>" : ""}${gap ? '<span class="hw">' : ""}`;
    }).join("").replace(/^/, '<span class="hw">').replace(/$/, "</span>");
    heat.dataset.costs = JSON.stringify(costs.perChar.map((b) => Math.round(b * 100) / 100));
    const s = r.stats;
    fill.style.width = `${Math.min(100, (100 * s.bpc) / 8)}%`;
    value.innerHTML = `<b>${s.bpc.toFixed(2)}</b> bits/char · ${s.payload_bits} bits for ${costs.chars.length} characters ` +
      `<a href="encode.html?model=${encodeURIComponent(state.model.id)}&amp;text=${encodeURIComponent(r.text)}">watch it encode ▸</a>`;
    rank.textContent = done.length > 1 && s.bpc === lo ? "easiest" : done.length > 1 && s.bpc === hi ? "hardest" : "";
    rank.className = `row-rank ${rank.textContent}`;
  }
  const easiest = done.find((r) => r.result.stats.bpc === lo);
  const hardest = done.find((r) => r.result.stats.bpc === hi);
  const quote = (r) => { const t = r.result.text.replace(/\n/g, " "); return `“${escapeHtml(t.length > 32 ? `${t.slice(0, 31)}…` : t)}”`; };
  $("texts-summary").innerHTML = done.length > 1 && lo !== hi
    ? `The <b>${escapeHtml(persona(state.model).title)}</b> finds ${quote(easiest)} easiest (<b>${lo.toFixed(2)}</b> bits/char) ` +
      `and ${quote(hardest)} hardest (<b>${hi.toFixed(2)}</b>): ${(hi / lo).toFixed(1)}× the cost per character.`
    : "";
}

// ---- hover: what one character cost ---------------------------------------------------------------

function showTip(span) {
  const heat = span.closest(".heat");
  const c = Number(span.dataset.c);
  const bits = JSON.parse(heat.dataset.costs ?? "[]")[c];
  if (bits === undefined) return;
  const ch = [...state.rows.find((r) => r.el.contains(heat)).result.text][c];
  const tip = $("heat-tip");
  tip.innerHTML = `'${escapeHtml(displayChar(ch))}' cost <b>${bits < 0.1 ? bits.toFixed(2) : bits.toFixed(1)} bits</b>` +
    `<br><span class="muted">plain text: 8</span>`;
  tip.hidden = false;
  const r = span.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - t.width / 2, innerWidth - t.width - 8)) + scrollX}px`;
  tip.style.top = `${r.top + scrollY - t.height - 8}px`;
}
$("rows").addEventListener("pointerover", (e) => { const s = e.target.closest(".hc"); if (s) showTip(s); });
$("rows").addEventListener("pointerout", (e) => { if (e.target.closest(".hc")) $("heat-tip").hidden = true; });
window.addEventListener("scroll", () => { $("heat-tip").hidden = true; }, { passive: true });

// ---- sets, the encoder, the address ----------------------------------------------------------------

function useSet(set) {
  $("rows").innerHTML = "";
  state.rows = [];
  set.texts.forEach((t) => addRow(t));
  $("set-note").textContent = set.note;
  const model = state.models.find((m) => m.id === set.model && m.available);
  if (model) { state.model = model; showModel(); }
  encodeAll();
}

function renderSets() {
  $("sets").innerHTML = "";
  for (const set of SETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = set.label;
    b.addEventListener("click", () => {
      $("sets").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      useSet(set);
    });
    $("sets").appendChild(b);
  }
}

function showModel() {
  picker.show(state.model);
}

function writeUrl() {
  const params = new URLSearchParams({ model: state.model.id });
  state.rows.forEach((r) => params.append("t", r.input.value));
  history.replaceState(null, "", `?${params}`);
}

$("add-row").addEventListener("click", () => { addRow("")?.input.focus(); });

async function init() {
  try {
    const { models } = await api.getModels();
    state.models = models;
    picker.setModels(models);
    renderSets();
    const params = new URLSearchParams(location.search);
    const texts = params.getAll("t");
    const linked = models.find((m) => m.id === params.get("model") && m.available);
    if (texts.length >= MIN_ROWS && linked) {
      state.model = linked;
      showModel();
      texts.slice(0, MAX_ROWS).forEach((t) => addRow(t));
      encodeAll();
    } else {
      $("sets").querySelector("button").classList.add("active");
      useSet(SETS[0]);
    }
  } catch (error) {
    $("texts-summary").textContent = `could not reach the API: ${error.message}`;
  }
}

init();
