// The showcase's icons: one drawn set, one stroke weight, coloured by the text around them.
// In HTML, mark a spot with <span data-icon="play"></span>; hydrateIcons() draws them.

const PATHS = {
  replay: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4",
  back: "M14.5 6l-6 6 6 6",
  forward: "M9.5 6l6 6-6 6",
  play: "M8 5.5v13l10-6.5z",
  pause: "M9 5.5v13M15 5.5v13",
  close: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  chevron: "M6.5 9.5l5.5 5.5 5.5-5.5",
  arrow: "M5 12h13M13 6.5l5.5 5.5-5.5 5.5",
  down: "M12 5v13M6.5 12.5l5.5 5.5 5.5-5.5",
  help: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .9-1 1.6M12 16.6v.1",
  check: "M5 12.5l4.5 4.5L19 7.5",
  swap: "M8 5v14M4.5 8.5L8 5l3.5 3.5M16 19V5M12.5 15.5L16 19l3.5-3.5",
};

/** The SVG markup of one icon. */
export function icon(name) {
  return `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${PATHS[name] ?? ""}"/></svg>`;
}

/** Draw every [data-icon] placeholder under root that hasn't been drawn yet. */
export function hydrateIcons(root = document) {
  for (const el of root.querySelectorAll("[data-icon]")) {
    if (!el.querySelector("svg")) el.innerHTML = icon(el.dataset.icon);
  }
}
