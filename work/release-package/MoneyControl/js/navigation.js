"use strict";
(() => {
  const sidebar = document.querySelector(".sidebar");
  const button = document.getElementById("menu-toggle");
  const navigation = document.getElementById("primary-navigation");
  const mobile = window.matchMedia("(max-width: 700px)");
  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  const setOpen = (open) => {
    open = mobile.matches && open;
    sidebar.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  };
  button.addEventListener("click", () => setOpen(!isOpen()));
  sidebar.addEventListener("click", (event) => {
    if (!mobile.matches || !event.target.closest('a[href^="#"]')) return;
    setOpen(false);
    document.getElementById("main-content").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) {
      setOpen(false);
      button.focus();
      event.preventDefault();
    }
  });
  document.addEventListener("click", (event) => {
    if (isOpen() && !sidebar.contains(event.target)) {
      setOpen(false);
      if (navigation.contains(document.activeElement)) button.focus();
    }
  });
  window.addEventListener("hashchange", () => {
    if (!isOpen()) return;
    setOpen(false);
    if (navigation.contains(document.activeElement)) document.getElementById("main-content").focus({ preventScroll: true });
  });
  mobile.addEventListener("change", () => {
    const focused = document.activeElement;
    setOpen(false);
    if (mobile.matches && navigation.contains(focused)) button.focus();
    else if (!mobile.matches && focused === button) navigation.querySelector('[aria-current="page"]')?.focus();
  });
})();
