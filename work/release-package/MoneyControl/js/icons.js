"use strict";
// Единый набор локальных SVG-иконок, без сетевых зависимостей.
window.MCIcons = {
  paths: {
    user: "M20 21v-2a6 6 0 0 0-6-6h-4a6 6 0 0 0-6 6v2 M16 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    swap: "M4 7h15m-4-4 4 4-4 4 M20 17H5m4-4-4 4 4 4",
    chart: "M4 3v17h17 M8 15v-4 M13 15V7 M18 15V4",
    wallet:
      "M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v11H5a3 3 0 0 1-3-3V6 M20 12h-6v5h6 M17 14.5h.01",
    target: "M21 12a9 9 0 1 1-9-9 M17 3h4v4 M21 3l-9 9 M16 12a4 4 0 1 1-4-4",
    spark: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z",
    trash: "M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7",
    settings: "M4 7h16 M4 17h16 M8 4v6 M16 14v6",
    plus: "M12 5v14 M5 12h14",
    arrow: "M5 19 19 5 M5 5h14v14",
    down: "M12 4v16 m-6-6 6 6 6-6",
    up: "M12 20V4 m-6 6 6-6 6 6",
    shield: "m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z m-4 9 3 3 5-6",
    search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    edit: "m15 4 5 5 M4 20l1-6L16 3l5 5-11 11z",
    copy: "M8 8h12v13H8z M16 8V3H3v13h5",
    restore: "M3 11a9 9 0 1 1 2 7 M3 4v7h7 M12 7v6l4 2",
    download: "M12 3v12 m-5-5 5 5 5-5 M4 16v5h16v-5",
    upload: "M12 16V3 m-5 5 5-5 5 5 M4 16v5h16v-5",
    file: "M14 2H4v20h16V8z M14 2v6h6 M8 12h8 M8 16h6",
    calendar:
      "M5 5h14a2 2 0 0 1 2 2v14H3V7a2 2 0 0 1 2-2 M7 2v6 M17 2v6 M3 11h18",
    bag: "M4 8h16l1 13H3z M8 8V6a4 4 0 0 1 8 0v2",
    cart: "M2 3h3l3 12h11l3-8H6 M10 20h.01 M18 20h.01",
    car: "m5 6-2 7v6h3v-3h12v3h3v-6l-2-7z M3 12h18 M7 14h.01 M17 14h.01",
    play: "M9 7v10l8-5z M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    heart: "M20 4c-3-2-6 0-8 2-2-2-5-4-8-2-6 5 3 12 8 16 5-4 14-11 8-16z",
    book: "M3 3h7l2 2 2-2h7v16h-7l-2 2-2-2H3z M12 5v16",
    home: "m2 11 10-9 10 9 M5 9v12h14V9 M9 21v-7h6v7",
    gift: "M3 8h18v5H3z M5 13v8h14v-8 M12 8v13 M12 8C3 8 5 0 9 3l3 5c9 0 7-8 3-5z",
    briefcase: "M3 7h18v14H3z M8 7V3h8v4 M3 12l9 3 9-3",
    coins:
      "M20 7c0 3-16 3-16 0s16-3 16 0 M4 7v10c0 4 16 4 16 0V7 M4 12c0 4 16 4 16 0",
    more: "M5 12h.01 M12 12h.01 M19 12h.01",
    close: "m6 6 12 12 M6 18 18 6",
    check: "m5 12 4 4L19 6",
    sun: "M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1 1 M18 18l1 1 M19 5l-1 1 M6 18l-1 1 M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0",
  },
  svg(name) {
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${this.paths[name] || this.paths.coins}"/></svg>`;
  },
};
