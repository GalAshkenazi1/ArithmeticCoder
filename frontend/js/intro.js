// Start page, a landing page: the core idea as one animation (a language model encodes a famous
// line, then the receiver decodes it), a three-way comparison on two lines, the families, and the
// three words the pages use. The numbers come from the real encoders (the API), so they match
// what the other pages show.

import * as api from "./api.js";
import { FAMILIES, avatarSvg, persona, sortModels } from "./encoders.js";
import { escapeHtml } from "./format.js";
import { initGlossary } from "./glossary.js";
import { SpreadAnimation } from "./llm-spread.js";

const HERO_TEXT = "To be, or not to be";
const HERO_MODELS = ["gpt2", "shakespeare_char"];  // the first one available: GPT-2 reads it word by word
const LINES = {
  hamlet: "To be, or not to be",
  unseen: "DUKE OF YORK:\nMy lord, the king is coming.",
};
// the three contenders: no model (one byte per character), a big pretrained model, a small specialist
const CONTENDERS = [
  ["uniform_bytes", "no model: a byte per character"],
  ["gpt2", "pretrained LLM, 124M parameters"],
  ["shakespeare_char", "small, trained on Shakespeare's plays"],
];

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = { models: [] };
const byId = (id) => state.models.find((m) => m.id === id && m.available);

// the same request is made once per page
const cache = new Map();
const encode = (modelId, text) => {
  const key = `${modelId}:${text}`;
  if (!cache.has(key)) cache.set(key, api.encode(modelId, text).catch((e) => { cache.delete(key); throw e; }));
  return cache.get(key);
};

/** A named animation: calling it again restarts it; stale() tells an old run to stop. */
const players = {};
function player(name, body) {
  let token = 0;
  const play = () => { const mine = ++token; return body(() => mine !== token); };
  players[name] = play;
  return play;
}
document.querySelectorAll("[data-replay]").forEach((b) => b.addEventListener("click", () => players[b.dataset.replay]?.()));

/** Run fn once, when el first scrolls into view. */
function onView(el, fn, threshold = 0.25) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { threshold });
  io.observe(el);
}

// ---- hero: sending, then receiving ---------------------------------------------------------------

const spread = new SpreadAnimation($("spread"));
const setPhase = (phase) => document.querySelectorAll(".hero-phases .phase").forEach((el) =>
  el.classList.toggle("on", el.dataset.phase === phase));

const playHero = player("hero", async (stale) => {
  const model = HERO_MODELS.map(byId).find(Boolean);
  if (!model) return;
  $("hero-result").textContent = "";
  let r;
  try { r = await encode(model.id, HERO_TEXT); } catch (e) { $("hero-result").textContent = `could not reach the API: ${e.message}`; return; }
  if (stale()) return;
  const speed = r.trace.length > 10 ? 2.4 : 1.25;  // a character model has many more steps than GPT-2
  setPhase("send");
  await spread.play(model, r, stale, { speed });
  if (stale()) return;
  await sleep(1600);
  if (stale()) return;
  setPhase("receive");
  await spread.play(model, r, stale, { receiving: true, speed: speed * 1.4 });
  if (stale()) return;
  const s = r.stats;
  $("hero-result").innerHTML = `“${escapeHtml(HERO_TEXT)}”: plain text needs ${s.utf8_bits} bits, ` +
    `the ${escapeHtml(persona(model).title)} <b>${s.payload_bits}</b>: <b>${s.ratio.toFixed(1)}× smaller</b>.`;
});

$("btn-how").addEventListener("click", (event) => {  // scroll to the animation and play it from the start
  event.preventDefault();
  $("how").scrollIntoView({ behavior: "smooth", block: "center" });
  playHero();
});

// ---- who squeezes it best ------------------------------------------------------------------------

const showLine = (text) => escapeHtml(text).replace(/\n/g, "<br>");

const playShowdown = player("showdown", async (stale) => {
  const models = CONTENDERS.filter(([id]) => byId(id));
  for (const [key, text] of Object.entries(LINES)) {
    const plainBits = 8 * new TextEncoder().encode(text).length;
    $(`line-${key}`).innerHTML = `${showLine(text)} <span class="muted">(${[...text].length} characters)</span>`;
    $(`rows-${key}`).innerHTML = models.map(([id, about]) => {
      const m = byId(id);
      return `<div class="duel-row" data-id="${id}">
          <span class="avatar">${avatarSvg(m)}</span>
          <div class="duel-main"><div class="duel-name">${escapeHtml(persona(m).title)} <span>${escapeHtml(about)}</span></div>
            <div class="duel-track"><span class="duel-fill"></span></div></div>
          <div class="duel-bits"><b>…</b><span>bits</span></div>
        </div>`;
    }).join("");
    const results = [];
    for (const [id] of models) {
      try { results.push([id, await encode(id, text)]); } catch { /* an encoder that fails just stays empty */ }
      if (stale()) return;
    }
    const best = Math.min(...results.map(([, r]) => r.stats.payload_bits));
    for (const [id, r] of results) {
      const row = $(`rows-${key}`).querySelector(`[data-id="${id}"]`);
      row.querySelector(".duel-fill").style.width = `${(100 * r.stats.payload_bits) / plainBits}%`;
      row.querySelector(".duel-bits b").textContent = String(r.stats.payload_bits);
      row.classList.add("done");
      row.classList.toggle("best", r.stats.payload_bits === best);
      await sleep(220);
      if (stale()) return;
    }
  }
});

// ---- families, and start ---------------------------------------------------------------------------

function renderFamilies() {
  const sorted = sortModels(state.models.filter((m) => m.available));
  $("intro-families").innerHTML = FAMILIES.map((f) => {
    const members = sorted.filter((m) => persona(m).family === f.id);
    if (!members.length) return "";
    return `<a class="family-card" href="encoders.html#${f.id}">
        <span class="family-title">${escapeHtml(f.title)}</span><span class="family-tagline">${escapeHtml(f.tagline)}</span>
        <span class="family-faces">${members.map((m) => `<span class="avatar" title="${escapeHtml(persona(m).title)}">${avatarSvg(m)}</span>`).join("")}</span>
        <span class="family-count">${members.length} encoder${members.length === 1 ? "" : "s"} ▸</span></a>`;
  }).join("");
}

async function init() {
  initGlossary();
  try {
    state.models = (await api.getModels()).models;
  } catch (e) {
    $("hero-result").textContent = `could not reach the API: ${e.message}`;
    return;
  }
  renderFamilies();
  playHero();
  onView($("showdown"), playShowdown);
}

init();
