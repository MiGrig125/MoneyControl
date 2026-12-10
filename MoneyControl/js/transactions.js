"use strict";
window.MC = {
  categories: {
    expense: [
      "Продукты",
      "Транспорт",
      "Развлечения",
      "Покупки",
      "Здоровье",
      "Образование",
      "Коммунальные услуги",
      "Другое",
    ],
    income: [
      "Зарплата",
      "Подработка",
      "Подарки",
      "Инвестиции",
      "Другие доходы",
    ],
  },
  icons: {
    Продукты: "◈",
    Транспорт: "⇢",
    Развлечения: "♫",
    Покупки: "▢",
    Здоровье: "♡",
    Образование: "▤",
    "Коммунальные услуги": "⌂",
    Другое: "⋯",
    Зарплата: "↓",
    Подработка: "↙",
    Подарки: "◇",
    Инвестиции: "↗",
    "Другие доходы": "＋",
  },
  key: MCAuth.storageKey("moneycontrol.v1"),
  today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  },
  month() {
    return this.today().slice(0, 7);
  },
  money(n) {
    return (
      new Intl.NumberFormat("ru-RU", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(n) + " ₸"
    );
  },
  escape(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  },
  id() {
    return window.crypto && crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  },
  validDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s < "1900-01-01" || s > "2100-12-31")
      return false;
    const d = new Date(s + "T12:00:00");
    return (
      !isNaN(d) &&
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` ===
        s
    );
  },
  validate(t) {
    return (
      !!t &&
      ["income", "expense"].includes(t.type) &&
      Number.isFinite(t.amount) &&
      t.amount > 0 &&
      t.amount <= 999999999999 &&
      Math.abs(t.amount * 100 - Math.round(t.amount * 100)) < 0.01 &&
      this.categories[t.type].includes(t.category) &&
      typeof t.description === "string" &&
      t.description.trim().length > 0 &&
      t.description.length <= 120 &&
      this.validDate(t.date) &&
      typeof t.id === "string" &&
      t.id.length > 0 && t.id.length <= 200 &&
      (t.demo === undefined || typeof t.demo === "boolean") &&
      this.validConversion(t)
    );
  },
  demo() {
    const m = this.month(),
      prev = new Date();
    prev.setDate(1);
    prev.setMonth(prev.getMonth() - 1);
    const pm = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
    return [
      ["income", 420000, "Зарплата", "Зарплата за месяц", m + "-01"],
      ["income", 65000, "Подработка", "Дизайн презентации", m + "-03"],
      ["expense", 28500, "Продукты", "Продукты на неделю", m + "-02"],
      ["expense", 8500, "Транспорт", "Проезд и такси", m + "-02"],
      ["expense", 18000, "Развлечения", "Кино и встреча с друзьями", m + "-03"],
      ["expense", 32000, "Покупки", "Осенняя одежда", m + "-04"],
      ["expense", 12000, "Здоровье", "Аптека", m + "-04"],
      ["expense", 35000, "Образование", "Курс английского", m + "-05"],
      [
        "expense",
        42000,
        "Коммунальные услуги",
        "Квартплата и интернет",
        m + "-05",
      ],
      ["expense", 3500, "Другое", "Мелкие расходы", m + "-01"],
      ["income", 390000, "Зарплата", "Зарплата прошлого месяца", pm + "-01"],
      ["expense", 215000, "Другое", "Расходы прошлого месяца", pm + "-20"],
    ].map((a, i) => ({
      id: "demo-" + i,
      type: a[0],
      amount: a[1],
      category: a[2],
      description: a[3],
      date: a[4],
      demo: true,
    }));
  },
  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.state));
      this.storageError = "";
      if (this.showStorageWarning) this.showStorageWarning();
      return true;
    } catch (e) {
      this.storageError =
        "Не удалось сохранить данные в браузере. Проверьте доступ к LocalStorage и свободное место. Текущие изменения остаются только в памяти.";
      if (this.showStorageWarning) this.showStorageWarning();
      return false;
    }
  },
  totals(list) {
    const income =
      Math.round(
        list
          .filter((t) => t.type === "income")
          .reduce((s, t) => s + t.amount * 100, 0),
      ) / 100;
    const expense =
      Math.round(
        list
          .filter((t) => t.type === "expense")
          .reduce((s, t) => s + t.amount * 100, 0),
      ) / 100;
    return {
      income,
      expense,
      balance: Math.round((income - expense) * 100) / 100,
    };
  },
  openTransaction(id) {
    const f = document.getElementById("transaction-form");
    f.reset();
    document.getElementById("form-error").textContent = "";
    const t = this.state.transactions.find((t) => t.id === id);
    document.getElementById("form-title").textContent = t
      ? "Редактирование операции"
      : "Новая операция";
    document.getElementById("transaction-id").value = t ? t.id : "";
    document.getElementById("type").value = t ? t.type : "expense";
    this.fillCategories();
    document.getElementById("amount").value = t ? t.amount : "";
    document.getElementById("date").value = t ? t.date : this.today();
    document.getElementById("date").min = "1900-01-01";
    document.getElementById("date").max = "2100-12-31";
    document.getElementById("description").value = t ? t.description : "";
    if (t) document.getElementById("category").value = t.category;
    this.openCurrency(t);
    document.getElementById("transaction-dialog").showModal();
  },
  fillCategories() {
    document.getElementById("category").innerHTML = this.categories[
      document.getElementById("type").value
    ]
      .map((c) => `<option>${c}</option>`)
      .join("");
  },
  filteredTransactions() {
    const q = document
        .getElementById("search")
        .value.trim()
        .toLocaleLowerCase("ru"),
      type = document.getElementById("filter-type").value,
      cat = document.getElementById("filter-category").value;
    const source = document.getElementById("filter-period").checked ? this.selected() : this.state.transactions;
    return source
      .filter(
        (t) =>
          (type === "all" || t.type === type) &&
          (cat === "all" || t.category === cat) &&
          (t.description.toLocaleLowerCase("ru").includes(q) ||
            t.category.toLocaleLowerCase("ru").includes(q)),
      )
      .sort((a, b) =>
        this.state.sort === "asc"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
      );
  },
  renderTransactions() {
    const list = this.filteredTransactions();
    const query = document.getElementById("search").value.trim();
    const type = document.getElementById("filter-type").value;
    const category = document.getElementById("filter-category").value;
    const limitPeriod = document.getElementById("filter-period").checked;
    const { period, range, sort } = this.state;
    const periodKey = limitPeriod ? [period, range.from, range.to] : [];
    const filterKey = JSON.stringify([query, type, category, sort, periodKey]);
    const isFiltered = !!query || type !== "all" || category !== "all" || limitPeriod;
    const fullHistory = document.body.dataset.page === "transactions";
    if (this.historyFilter !== filterKey) this.historyPage = 1;
    this.historyFilter = filterKey;
    const pages = Math.max(1, Math.ceil(list.length / 50));
    this.historyPage = Math.max(1, Math.min(pages, this.historyPage || 1));
    const start = (this.historyPage - 1) * 50;
    document.getElementById("history-pagination").hidden = !fullHistory || pages <= 1;
    document.getElementById("history-prev").disabled = this.historyPage <= 1;
    document.getElementById("history-next").disabled = this.historyPage >= pages;
    document.getElementById("history-page").textContent = `Страница ${this.historyPage} из ${pages}`;
    document.getElementById("export-table-xlsx").disabled = !list.length;
    document.getElementById("history-count").textContent =
      (fullHistory
        ? `Найдено: ${list.length}${list.length > 50 ? ` · Показаны ${start + 1}–${Math.min(start + 50, list.length)}` : ""}`
        : `Показано ${Math.min(6, list.length)} из ${list.length}`) +
      (limitPeriod ? " · Выбранный период" : " · Все даты");
    const empty = document.getElementById("history-empty");
    empty.hidden = !!list.length;
    if (!list.length) empty.textContent = isFiltered
      ? "По этим фильтрам ничего не найдено. Измените условия или сбросьте фильтры."
      : "История пока пуста. Добавьте первый доход или расход.";
    document.getElementById("history-table").hidden = !list.length;
    document.getElementById("reset-history-filters").hidden = !isFiltered;
    const summary = document.getElementById("history-totals");
    summary.hidden = !list.length || (!fullHistory && !isFiltered);
    if (!summary.hidden) {
      const totals = this.totals(list);
      document.getElementById("history-income").textContent = this.money(totals.income);
      document.getElementById("history-expense").textContent = this.money(totals.expense);
      const balance = document.getElementById("history-balance");
      balance.textContent = this.money(totals.balance);
      balance.className = totals.balance < 0 ? "negative-text" : "positive-text";
    }
    document.getElementById("transaction-list").innerHTML = (
      fullHistory ? list.slice(start, start + 50) : list.slice(0, 6)
    )
      .map(
        (t) =>
          `<tr role="row">
            <td role="cell"><div class="transaction-name"><span class="category-icon" aria-hidden="true">${this.icons[t.category]}</span><div><b>${this.escape(t.description)}</b><small>${this.escape(t.category)}${t.demo ? " · демо" : ""}</small>${t.conversion ? `<small class="conversion-note">${this.escape(this.conversionNote(t))}</small>` : ""}</div></div></td>
            <td role="cell"><time datetime="${t.date}">${new Date(t.date + "T12:00:00").toLocaleDateString("ru-RU")}</time></td>
            <td role="cell" class="amount-${t.type}">${t.type === "income" ? "+" : "−"}${this.money(t.amount)}</td>
            <td role="cell"><button class="row-button" data-copy="${this.escape(t.id)}" aria-label="Повторить ${this.escape(t.description)}">${this.icon("copy")}</button><button class="row-button" data-edit="${this.escape(t.id)}" aria-label="Редактировать ${this.escape(t.description)}">${this.icon("edit")}</button><button class="row-button" data-delete="${this.escape(t.id)}" aria-label="Удалить ${this.escape(t.description)}">${this.icon("trash")}</button></td>
          </tr>`,
      )
      .join("");
  },
  initTransactions() {
    this.initCurrency();
    document.getElementById("history-prev").onclick = () => { this.historyPage--; this.renderTransactions(); };
    document.getElementById("history-next").onclick = () => { this.historyPage++; this.renderTransactions(); };
    document.getElementById("add-transaction").onclick = () =>
      this.openTransaction();
    document.getElementById("type").onchange = () => this.fillCategories();
    document.getElementById("transaction-form").onsubmit = (e) => {
      e.preventDefault();
      const converted = this.readCurrency();
      if (!converted) {
        document.getElementById("form-error").textContent =
          "Проверьте сумму и курс: итог в тенге должен быть от 0,01 до 999 999 999 999. Курс – больше нуля, до 6 знаков после запятой.";
        return;
      }
      const id = document.getElementById("transaction-id").value;
      const t = {
        id: id || this.id(),
        type: document.getElementById("type").value,
        ...converted,
        category: document.getElementById("category").value,
        description: document.getElementById("description").value.trim(),
        date: document.getElementById("date").value,
        demo: false,
      };
      if (!this.validate(t)) {
        document.getElementById("form-error").textContent =
          "Проверьте поля: сумма больше нуля (до двух знаков после запятой), описание и корректная дата обязательны.";
        return;
      }
      const i = this.state.transactions.findIndex((x) => x.id === id);
      if (i >= 0) this.state.transactions[i] = t;
      else this.state.transactions.push(t);
      const saved = this.save();
      this.rememberRate(t.conversion);
      this.render();
      document.getElementById("transaction-dialog").close();
      this.toast(
        saved
          ? "Операция сохранена"
          : "Операция добавлена только в память – сохранение недоступно",
      );
    };
    const filter = document.getElementById("filter-category");
    Object.values(this.categories)
      .flat()
      .forEach((c) => {
        const o = document.createElement("option");
        o.value = c;
        o.textContent = c;
        filter.append(o);
      });
    ["search", "filter-type", "filter-category", "filter-period"].forEach((id) =>
      document
        .getElementById(id)
        .addEventListener(id === "search" ? "input" : "change", () =>
          this.renderTransactions(),
        ),
    );
    document.getElementById("reset-history-filters").onclick = () => {
      const search = document.getElementById("search");
      search.value = "";
      document.getElementById("filter-type").value = "all";
      document.getElementById("filter-category").value = "all";
      document.getElementById("filter-period").checked = false;
      search.focus();
      this.renderTransactions();
    };
    document.getElementById("sort").value = this.state.sort;
    document.getElementById("sort").onchange = (e) => {
      this.state.sort = e.target.value;
      this.save();
      this.renderTransactions();
    };
    document.getElementById("transaction-list").onclick = (e) => {
      const edit = e.target.closest("[data-edit]"),
        del = e.target.closest("[data-delete]"),
        copy = e.target.closest("[data-copy]");
      if (edit) this.openTransaction(edit.dataset.edit);
      if (copy) {
        this.openTransaction(copy.dataset.copy);
        document.getElementById("transaction-id").value = "";
        document.getElementById("date").value = this.today();
        document.getElementById("form-title").textContent =
          "Повторить операцию";
      }
      if (
        del &&
        confirm("Переместить операцию в корзину? Её можно будет восстановить.")
      ) {
        document.getElementById("search").focus({ preventScroll: true });
        this.moveToTrash([del.dataset.delete], { undo: true });
        if (e.detail === 0) document.getElementById("toast-undo").focus();
      }
    };
    document.getElementById("clear-demo").onclick = () => {
      if (!this.state.transactions.some((t) => t.demo)) {
        if (
          !confirm(
            "Вернуть демонстрационные операции для аналитики? Ваши записи и месячные лимиты сохранятся.",
          )
        )
          return;
        const ids = new Set(this.state.transactions.map((t) => t.id));
        // Never replace an edited personal record kept in the trash with a demo.
        this.state.trash.filter((t) => !t.demo).forEach((t) => ids.add(t.id));
        const restored = this.demo().filter((t) => !ids.has(t.id));
        this.state.transactions.push(...restored);
        const restoredIds = new Set(restored.map((t) => t.id));
        this.state.trash = this.state.trash.filter(
          (t) => !restoredIds.has(t.id),
        );
        const saved = this.save();
        this.render();
        this.toast(
          saved
            ? `Восстановлено операций: ${restored.length}`
            : "Примеры восстановлены только в памяти – сохранение недоступно",
        );
        return;
      }
      const demoMonth = this.state.demoBudgetMonth;
      const clearMessage = demoMonth
        ? "Убрать демонстрационные операции и пример лимита? Ваши записи сохранятся."
        : "Убрать демонстрационные операции? Ваши добавленные и отредактированные записи сохранятся.";
      if (confirm(clearMessage)) {
        if (demoMonth) {
          delete this.state.budgets[demoMonth];
          delete this.state.demoBudgetMonth;
        }
        this.moveToTrash(
          this.state.transactions.filter((t) => t.demo).map((t) => t.id),
        );
      }
    };
  },
};
