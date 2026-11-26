// The sky behind every page: a still, seeded field of stars and faint galaxies on a fixed canvas.
// It is drawn once per size, in tiles, so a phone's toolbar resizing the window doesn't move the
// stars. drawStar() and rng() are shared with the dive (sky-zoom.js), so both skies match.

const TILE = 1024;  // css px; the field repeats every tile

/** A small seeded random generator (mulberry32): the same seed always gives the same sky. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * One star at (x, y): a soft core of radius r. spikes: the telescope's diffraction spikes (six long,
 * two short), for the brightest stars and the chosen one. rgb: "r,g,b".
 */
export function drawStar(ctx, x, y, r, rgb, alpha = 1, spikes = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = `rgb(${rgb})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (spikes > 0) {
    ctx.strokeStyle = `rgb(${rgb})`;
    ctx.lineCap = "round";
    const arms = [[0, 1], [60, 1], [120, 1], [180, 1], [240, 1], [300, 1], [90, 0.45], [270, 0.45]];
    for (const [deg, length] of arms) {
      const a = (deg * Math.PI) / 180;
      const len = spikes * length;
      const g = ctx.createLinearGradient(x, y, x + Math.sin(a) * len, y - Math.cos(a) * len);
      g.addColorStop(0, `rgba(${rgb},${0.9 * alpha})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(0.6, r * 0.35);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

const STAR_RGB = ["242,239,230", "242,239,230", "207,216,255", "207,216,255", "255,226,190"];

/** The stars and galaxies of one tile, in tile coordinates. */
function tileContent(seed) {
  const rand = rng(seed);
  const stars = [];
  for (let i = 0; i < 230; i++) {
    const m = rand();  // most stars are faint: brightness falls off steeply
    stars.push({ x: rand() * TILE, y: rand() * TILE, r: 0.35 + 1.1 * m ** 6, a: 0.18 + 0.7 * m ** 3,
      rgb: STAR_RGB[Math.floor(rand() * STAR_RGB.length)], spikes: m > 0.992 ? 9 + 14 * rand() : 0 });
  }
  const galaxies = [];
  for (let i = 0; i < 7; i++) {
    galaxies.push({ x: rand() * TILE, y: rand() * TILE, rx: 2 + 5 * rand(), ry: 1 + 2.5 * rand(), rot: rand() * Math.PI,
      rgb: rand() < 0.5 ? "255,214,170" : "190,200,255", a: 0.1 + 0.18 * rand() });
  }
  return { stars, galaxies };
}

const drawn = new WeakMap();  // canvas → its ResizeObserver, so drawSky is safe to call twice

/** Fill canvas (fixed behind the page) with the field for seed, and redraw it on resize. */
export function drawSky(canvas, seed = 1948) {
  if (!canvas) return;
  const content = tileContent(seed);
  const paint = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (let ty = 0; ty < h; ty += TILE) {
      for (let tx = 0; tx < w; tx += TILE) {
        for (const g of content.galaxies) {
          ctx.save();
          ctx.globalAlpha = g.a;
          ctx.fillStyle = `rgb(${g.rgb})`;
          ctx.beginPath();
          ctx.ellipse(tx + g.x, ty + g.y, g.rx, g.ry, g.rot, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        for (const s of content.stars) drawStar(ctx, tx + s.x, ty + s.y, s.r, s.rgb, s.a, s.spikes);
      }
    }
  };
  paint();
  if (!drawn.has(canvas)) {
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    drawn.set(canvas, ro);
  }
}
