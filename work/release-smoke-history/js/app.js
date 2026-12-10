"use strict";
Object.assign(MC, {
  pages: {
    account: [
      "Личный кабинет",
      "Ваш профиль, ваши привычки, ваши планы.",
      "Личный кабинет",
    ],
    goals: [
      "Ближе к вашим целям",
      "У каждой мечты может быть понятный финансовый план.",
      "Цели накоплений",
    ],
    trash: [
      "Ничего важного не потеряется",
      "Верните случайно удалённые операции вместе с их историей.",
      "Корзина",
    ],
    settings: [
      "Ваши данные – в ваших руках",
      "Сохраняйте резервные копии и переносите историю между устройствами.",
      "Мои данные",
    ],
    overview: [
      "Финансы под контролем",
      "Вся картина ваших денег – в одном месте.",
      "Обзор",
    ],
    transactions: [
      "История ваших операций",
      "Каждое поступление и каждая трата имеют значение.",
      "Операции",
    ],
    analytics: [
      "Взгляните на деньги шире",
      "Замечайте закономерности и принимайте взвешенные решения.",
      "Аналитика",
    ],
    budget: [
      "Ваш план на этот месяц",
      "Оставьте место для важного. Контролируйте доступный лимит.",
      "Бюджет",
    ],
    tips: [
      "Больше осознанности в финансах",
      "Персональные подсказки на основе простых и прозрачных правил.",
      "Советы",
    ],
  },
  showPage() {
    const name = location.hash.slice(1),
      page = Object.hasOwn(this.pages, name) ? name : "overview";
    document
      .querySelectorAll("[data-view]")
      .forEach(
        (el) => (el.hidden = !el.dataset.view.split(" ").includes(page)),
      );
    document.querySelectorAll("[data-page]").forEach((a) => {
      a.classList.toggle("active", a.dataset.page === page);
      if (a.dataset.page === page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.getElementById("page-title").textContent = this.pages[page][0];
    document.getElementById("page-description").textContent =
      this.pages[page][1];
    document.getElementById("crumb").textContent = this.pages[page][2];
    document.getElementById("all-transactions").hidden =
      page === "transactions";
    document.querySelector(".stats").hidden = [
      "goals",
      "trash",
      "settings",
      "account",
    ].includes(page);
    document.querySelector(".period-toolbar").hidden = [
      "goals",
      "trash",
      "settings",
      "account",
    ].includes(page);
    document.body.dataset.page = page;
    document.title = this.pages[page][2] + " · MoneyControl";
    document.getElementById("range-form").hidden =
      this.state.period !== "custom" ||
      ["goals", "trash", "settings", "account"].includes(page);
    this.renderTransactions();
  },
  showStorageWarning() {
    const el = document.getElementById("storage-warning");
    el.hidden = !this.storageError;
    el.textContent = this.storageError || "";
  },
  toast(message, undo = null) {
    const el = document.getElementById("toast");
    const action = document.getElementById("toast-undo");
    const previousFocus = document.activeElement;
    if (previousFocus !== action) this.toastReturnFocus = previousFocus;
    el.hidden = false;
    document.getElementById("toast-message").textContent = message;
    action.hidden = !undo;
    action.onclick = undo ? () => {
      const returnFocus = this.toastReturnFocus;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      undo();
    } : null;
    clearTimeout(this.toastTimer);
    const dismiss = () => {
      if (document.activeElement === action) {
        this.toastTimer = setTimeout(dismiss, 1000);
        return;
      }
      el.hidden = true;
      action.onclick = null;
    };
    this.toastTimer = setTimeout(dismiss, undo ? 12000 : 4000);
  },
  render() {
    this.showStorageWarning();
    this.renderAnalytics();
    this.renderBudget();
    this.renderTransactions();
    this.renderTips();
    document
      .querySelectorAll("[data-period]")
      .forEach((b) =>
        {
          b.classList.toggle("active", b.dataset.period === this.state.period);
          b.setAttribute("aria-pressed", String(b.dataset.period === this.state.period));
        },
      );
    const d = new Date();
    document.getElementById("period-label").textContent =
      this.state.period === "month"
        ? d.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
        : this.state.period === "year"
          ? `${d.getFullYear()} год`
          : "Все сохранённые операции";
    document.getElementById("clear-demo").textContent =
      this.state.transactions.some((t) => t.demo)
        ? "Убрать демоданные"
        : "Вернуть демоданные";
    this.renderFeatures();
    const custom = this.state.period === "custom";
    document.getElementById("range-form").hidden =
      !custom ||
      ["goals", "trash", "settings", "account"].includes(
        document.body.dataset.page,
      );
    if (custom)
      document.getElementById("period-label").textContent =
        this.state.range.from.split("-").reverse().join(".") +
        " – " +
        this.state.range.to.split("-").reverse().join(".");
    if (this.state.period === "lastmonth")
      document.getElementById("period-label").textContent = new Date(
        this.lastMonth() + "-01T12:00:00",
      ).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  },
  init() {
    this.load();
    this.initFeatures();
    this.initTransactions();
    this.initBudget();
    document.querySelectorAll("[data-period]").forEach(
      (b) =>
        (b.onclick = () => {
          this.state.period = b.dataset.period;
          this.save();
          this.render();
        }),
    );
    document
      .querySelectorAll("[data-close]")
      .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
    document.querySelectorAll("dialog").forEach((d) =>
      d.addEventListener("click", (e) => {
        if (e.target === d) {
          const r = d.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            d.close();
        }
      }),
    );
    document.getElementById("all-transactions").onclick = () =>
      (location.hash = "transactions");
    window.addEventListener("resize", () => {
      clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => this.renderAnalytics(), 150);
    });
    window.addEventListener("hashchange", () => this.showPage());
    this.showPage();
    this.render();
  },
});
MC.init();
