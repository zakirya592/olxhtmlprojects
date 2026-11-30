/** Category nav icons — matches React categoryIcons.jsx */

function svg(paths) {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5f6368" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const ICONS = {
  home: svg(
    `<path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h4v-6h6v6h4V10"/>`
  ),
  electronic: svg(
    `<rect x="5" y="3" width="14" height="14" rx="2"/><path d="M9 21h6M12 17v4"/>`
  ),
  fashion: svg(
    `<path d="M8 4l-3 3v4l3-1 4 6 4-6 3 1V7l-3-3-2 2h-4L8 4z"/>`
  ),
  jewelry: svg(
    `<path d="M6 3h12l-2 5H8L6 3z"/><path d="M8 8l4 13 4-13"/>`
  ),
  sport: svg(`<circle cx="12" cy="12" r="9"/><path d="M12 3a12 12 0 010 18M3 12h18"/>`),
  kids: svg(
    `<circle cx="12" cy="8" r="3"/><path d="M6 20c1.5-3 4-4.5 6-4.5S16.5 17 18 20"/>`
  ),
  beauty: svg(
    `<path d="M12 3c2 3 2 6 0 9s-2 6 0 9"/><path d="M8 7c3 1 5 1 8 0M8 17c3-1 5-1 8 0"/>`
  ),
  toys: svg(
    `<path d="M8 10V7a4 4 0 018 0v3"/><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M9 14h.01M15 14h.01"/>`
  ),
  auto: svg(
    `<path d="M5 13l1.5-4.5A2 2 0 018.4 7h7.2a2 2 0 011.9 1.5L19 13"/><path d="M4 13h16v5H4z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="16.5" cy="18" r="1.5"/>`
  ),
  art: svg(
    `<path d="M4 20l5-14 4 8 3-6 4 12H4z"/>`
  ),
  tools: svg(
    `<path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 005.4-5.4l-2.1 2.1-1.9-1.9 2-2.1z"/>`
  ),
  category: svg(
    `<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>`
  ),
};

export function categoryNavIcon(name) {
  const n = String(name || "").toLowerCase();
  if (n.includes("home") || n.includes("garden") || n.includes("decor") || n.includes("furniture"))
    return ICONS.home;
  if (n.includes("electronic") || n.includes("computer") || n.includes("mobile") || n.includes("watch"))
    return ICONS.electronic;
  if (n.includes("fashion") || n.includes("footwear") || n.includes("clothing") || n.includes("shoe") || n.includes("bag"))
    return ICONS.fashion;
  if (n.includes("jewel") || n.includes("accessor") || n.includes("gemstone"))
    return ICONS.jewelry;
  if (n.includes("sport") || n.includes("entertain") || n.includes("bike"))
    return ICONS.sport;
  if (n.includes("mother") || n.includes("kid") || n.includes("pet"))
    return ICONS.kids;
  if (n.includes("beauty") || n.includes("health") || n.includes("skincare") || n.includes("cosmetic"))
    return ICONS.beauty;
  if (n.includes("toy") || n.includes("game") || n.includes("handicraft"))
    return ICONS.toys;
  if (n.includes("auto") || n.includes("motor") || n.includes("car") || n.includes("vehicle"))
    return ICONS.auto;
  if (n.includes("collect") || n.includes("art") || n.includes("antique"))
    return ICONS.art;
  if (n.includes("tool") || n.includes("improvement") || n.includes("kitchen") || n.includes("service"))
    return ICONS.tools;
  return ICONS.category;
}
