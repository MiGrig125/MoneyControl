"use strict";

// Apply before the stylesheet loads to avoid a flash of the wrong theme.
(() => {
  const key = "moneycontrol.theme.v1";
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference;
  try {
    preference = localStorage.getItem(key);
  } catch (_) {}
  if (!["light", "dark"].includes(preference)) preference = null;

  function apply(theme) {
    root.dataset.theme = theme;
    const dark = theme === "dark";
    document.querySelector('meta[name="theme-color"]').content = dark
      ? "#141d1a"
      : "#224b42";
    const button = document.getElementById("theme-toggle");
    if (button) {
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? "Включить светлую тему" : "Включить ночную тему";
    }
  }

  apply(preference || (system.matches ? "dark" : "light"));
  system.addEventListener("change", (event) => {
    if (!preference) apply(event.matches ? "dark" : "light");
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== key && event.key !== null) return;
    preference = ["light", "dark"].includes(event.newValue)
      ? event.newValue
      : null;
    apply(preference || (system.matches ? "dark" : "light"));
  });
  document.addEventListener("DOMContentLoaded", () => {
    apply(root.dataset.theme);
    document.getElementById("theme-toggle").addEventListener("click", () => {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      apply(preference);
      try {
        localStorage.setItem(key, preference);
      } catch (_) {
        if (typeof MC !== "undefined")
          MC.toast("Тема изменена. Браузер не разрешил сохранить выбор.");
      }
    });
  });
})();
