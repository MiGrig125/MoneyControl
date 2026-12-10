"use strict";
// Validate the entire saved state and stop stale tabs from overwriting newer data.
(() => {
  let baseline;
  let conflict = false;
  const save = MC.save;
  MC.save = function () {
    if (this.damagedStorage !== undefined && this.damagedStorage !== null) {
      this.showStorageWarning?.();
      return false;
    }
    try {
      const current = localStorage.getItem(this.key);
      if (conflict || (baseline !== undefined && current !== baseline)) {
        conflict = true;
        document.getElementById("tab-conflict").hidden = false;
        this.storageError = "Изменения остаются только в памяти: сохранённые данные изменились в другой вкладке. Скачайте копию перед обновлением страницы.";
        this.showStorageWarning?.();
        return false;
      }
    } catch (_) { /* The common save handler reports unavailable storage. */ }
    const saved = save.call(this);
    if (saved) baseline = JSON.stringify(this.state);
    return saved;
  };
  MC.load = function () {
    this.state = { transactions: [], trash: [], goals: [], budgets: {}, period: "month", sort: "desc", range: { from: this.month() + "-01", to: this.today() } };
    try {
      const raw = localStorage.getItem(this.key);
      baseline = raw;
      if (raw === null) {
        this.state.transactions = this.demo();
        this.state.demoBudgetMonth = this.month();
        this.state.budgets[this.state.demoBudgetMonth] = 250000;
        this.save();
        return;
      }
      const parsed = JSON.parse(raw);
      const data = this.validateBackup(parsed, false);
      Object.assign(this.state, data);
      if (typeof parsed.demoBudgetMonth === "string" && data.budgets[parsed.demoBudgetMonth] === 250000) {
        this.state.demoBudgetMonth = parsed.demoBudgetMonth;
      }
      this.state.sort = parsed.sort === "asc" ? "asc" : "desc";
      if (["month", "lastmonth", "year", "all", "custom"].includes(parsed.period)) this.state.period = parsed.period;
      if (parsed.range && this.validDate(parsed.range.from) && this.validDate(parsed.range.to) && parsed.range.from <= parsed.range.to) this.state.range = { from: parsed.range.from, to: parsed.range.to };
    } catch (_) {
      // Keep the original record intact until explicit recovery, even after edits.
      this.damagedStorage = typeof baseline === "string" ? baseline : null;
      this.storageError = this.damagedStorage !== null
        ? "Не удалось прочитать сохранённые данные. Исходная запись сохранена. Скачайте её в разделе «Мои данные». Для восстановления из исправной копии сначала очистите данные, затем импортируйте копию."
        : "Браузер запретил локальное хранение. Изменения доступны только до закрытия страницы. Скачивайте резервные копии.";
      if (this.damagedStorage !== null) conflict = true;
    }
  };
  const init = MC.initFeatures;
  MC.initFeatures = function () {
    init.call(this);
    document.getElementById("start-own-data").onclick = () => document.getElementById("clear-demo").click();
    document.getElementById("conflict-backup").onclick = () => document.getElementById("export-json").click();
    document.getElementById("reload-data").onclick = () => location.reload();
    document.getElementById("download-damaged").hidden = this.damagedStorage === undefined || this.damagedStorage === null;
    document.getElementById("download-damaged").onclick = () => this.download(`MoneyControl-recovery-${this.today()}.json`, this.damagedStorage, "application/json;charset=utf-8");
    document.getElementById("erase-data").onclick = () => {
      document.getElementById("erase-confirm").value = "";
      document.getElementById("erase-error").textContent = "";
      document.getElementById("erase-dialog").showModal();
    };
    document.getElementById("erase-form").onsubmit = (e) => {
      e.preventDefault();
      if (document.getElementById("erase-confirm").value.trim() !== "УДАЛИТЬ") {
        document.getElementById("erase-error").textContent = "Введите слово УДАЛИТЬ, чтобы подтвердить очистку.";
        return;
      }
      try {
        // Save an empty valid state so demo records don't reappear on reload.
        const empty = { transactions: [], trash: [], goals: [], budgets: {}, period: "month", sort: "desc", range: { from: this.month() + "-01", to: this.today() } };
        localStorage.setItem(this.key, JSON.stringify(empty));
        for (const key of [MCAuth.storageKey("moneycontrol.profile.v1"), this.rateKey, this.autoRateKey]) localStorage.removeItem(key);
        location.reload();
      } catch (_) { document.getElementById("erase-error").textContent = "Браузер не разрешил очистку. Удалите данные сайта в настройках браузера."; }
    };
    window.addEventListener("storage", (e) => {
      if (e.key === this.key || e.key === null) {
        conflict = true;
        document.getElementById("tab-conflict").hidden = false;
      }
    });
  };
  const render = MC.renderFeatures;
  MC.renderFeatures = function () {
    render.call(this);
    document.getElementById("demo-notice").hidden = !this.state.transactions.some((t) => t.demo);
  };
})();
