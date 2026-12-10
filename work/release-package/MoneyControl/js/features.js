"use strict";
// Дополнительные возможности работают с тем же локальным состоянием.
Object.assign(MC, {
  icon(name) {
    return MCIcons.svg(name);
  },
  paintIcons() {
    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = this.icon(el.dataset.icon);
    });
  },
  validMoney(n, zero = false) {
    return (
      Number.isFinite(n) &&
      n >= (zero ? 0 : 0.01) &&
      n <= 999999999999 &&
      Math.abs(n * 100 - Math.round(n * 100)) < 0.01
    );
  },
  validGoal(g) {
    return (
      g &&
      typeof g.id === "string" &&
      g.id.length > 0 && g.id.length <= 200 &&
      typeof g.name === "string" &&
      g.name.trim().length > 0 &&
      g.name.length <= 60 &&
      this.validMoney(g.target) &&
      this.validMoney(g.saved, true) &&
      (g.date === "" || this.validDate(g.date))
    );
  },
  lastMonth() {
    const d = new Date(this.month() + "-01T12:00:00");
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  },
  selected() {
    const { period, range, transactions } = this.state;
    if (period === "all") return transactions;
    if (period === "custom") return transactions.filter((t) => t.date >= range.from && t.date <= range.to);
    const prefix = period === "lastmonth" ? this.lastMonth()
      : period === "year" ? this.today().slice(0, 4) : this.month();
    return transactions.filter((t) => t.date.startsWith(prefix));
  },
  moveToTrash(ids, { undo = false } = {}) {
    const chosen = new Set(ids),
      existing = new Set(this.state.trash.map((t) => t.id));
    this.state.transactions
      .filter((t) => chosen.has(t.id))
      .forEach((t) => {
        if (!existing.has(t.id))
          this.state.trash.push({ ...t, deletedAt: new Date().toISOString() });
      });
    this.state.transactions = this.state.transactions.filter(
      (t) => !chosen.has(t.id),
    );
    const saved = this.save();
    this.render();
    this.toast(
      saved
        ? "Операции перемещены в корзину"
        : "Корзина обновлена только в памяти – сохранение недоступно",
      undo ? () => this.restoreTrash(ids) : null,
    );
  },
  restoreTrash(ids) {
    const chosen = new Set(ids),
      existing = new Set(this.state.transactions.map((t) => t.id));
    let count = 0;
    this.state.trash
      .filter((t) => chosen.has(t.id))
      .forEach((t) => {
        if (!existing.has(t.id)) {
          const { deletedAt, ...record } = t;
          this.state.transactions.push(record);
          existing.add(t.id);
          count++;
        }
      });
    this.state.trash = this.state.trash.filter((t) => !chosen.has(t.id));
    const saved = this.save();
    this.render();
    this.toast(
      saved
        ? `Восстановлено операций: ${count}`
        : "Записи восстановлены только в памяти",
    );
  },
  renderTrash() {
    document.getElementById("trash-count").textContent =
      this.state.trash.length;
    document.getElementById("restore-all").disabled = !this.state.trash.length;
    document.getElementById("trash-list").innerHTML = this.state.trash.length
      ? this.state.trash
          .slice()
          .reverse()
          .map(
            (t) =>
              `<div class="trash-item"><span class="category-icon">${this.icons[t.category]}</span><div><b>${this.escape(t.description)}</b><small>${this.escape(t.category)} · ${new Date(t.date + "T12:00:00").toLocaleDateString("ru-RU")}</small>${t.conversion ? `<small>${this.escape(this.conversionNote(t))}</small>` : ""}</div><b class="amount-${t.type}">${this.money(t.amount)}</b><button class="secondary" data-restore="${this.escape(t.id)}" aria-label="Восстановить ${this.escape(t.description)}">${this.icon("restore")}<span>Восстановить</span></button></div>`,
          )
          .join("")
      : `<div class="empty-state"><span class="empty-icon">${this.icon("trash")}</span><h3>Всё на своих местах</h3><p>Удалённые операции появятся здесь. Их можно будет вернуть в любой момент.</p></div>`;
  },
  openGoal(id) {
    const g = this.state.goals.find((g) => g.id === id);
    document.getElementById("goal-form").reset();
    document.getElementById("goal-title").textContent = g
      ? "Изменить цель"
      : "Новая цель";
    document.getElementById("goal-id").value = g ? g.id : "";
    document.getElementById("goal-name").value = g ? g.name : "";
    document.getElementById("goal-target").value = g ? g.target : "";
    document.getElementById("goal-saved").value = g ? g.saved : 0;
    document.getElementById("goal-date").value = g ? g.date : "";
    document.getElementById("goal-error").textContent = "";
    document.getElementById("goal-dialog").showModal();
  },
  renderGoals() {
    document.getElementById("goals-list").innerHTML = this.state.goals.length
      ? this.state.goals
          .map((g, i) => {
            const pct = Math.min(100, Math.floor((g.saved / g.target) * 100));
            return `<article class="goal"><div class="goal-top"><span class="goal-icon hue-${i % 3}">${this.icon(g.saved >= g.target ? "check" : "target")}</span><div class="goal-actions"><button class="row-button" data-goal-edit="${this.escape(g.id)}" aria-label="Изменить цель ${this.escape(g.name)}">${this.icon("edit")}</button><button class="row-button" data-goal-delete="${this.escape(g.id)}" aria-label="Удалить цель ${this.escape(g.name)}">${this.icon("trash")}</button></div></div><h3>${this.escape(g.name)}</h3><p>${g.date ? "К " + new Date(g.date + "T12:00:00").toLocaleDateString("ru-RU") : "В вашем темпе"}${g.saved >= g.target ? " · Цель достигнута!" : ""}</p><div class="goal-amount"><strong>${this.money(g.saved)}</strong><span>из ${this.money(g.target)}</span></div><div class="progress"><div style="width:${pct}%"></div></div><div class="goal-bottom"><span>${pct}% накоплено</span><button class="text-button" data-goal-edit="${this.escape(g.id)}">Обновить прогресс ${this.icon("arrow")}</button></div></article>`;
          })
          .join("")
      : `<div class="goal-empty"><span class="goal-empty-art">${this.icon("target")}<i>${this.icon("spark")}</i></span><div><h3>У каждой мечты может быть план</h3><p>Отпуск, новый ноутбук или финансовая подушка – начните с первой цели.</p><button class="text-button" data-new-goal>Создать первую цель ${this.icon("arrow")}</button></div></div>`;
  },
  download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type })),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  validateBackup(s, limits = true) {
    if (
      !s ||
      !Array.isArray(s.transactions) ||
      (limits && s.transactions.length > 10000) ||
      !s.transactions.every((t) => this.validate(t))
    )
      throw Error("Некорректный список операций.");
    if (
      !s.budgets ||
      typeof s.budgets !== "object" ||
      Array.isArray(s.budgets) ||
      !Object.entries(s.budgets).every(
        ([k, v]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && this.validMoney(v),
      )
    )
      throw Error("Некорректные месячные лимиты.");
    const trash = s.trash === undefined ? [] : s.trash,
      goals = s.goals === undefined ? [] : s.goals;
    if (
      !Array.isArray(trash) ||
      (limits && trash.length > 10000) ||
      !trash.every((t) => this.validate(t)) ||
      !Array.isArray(goals) ||
      (limits && goals.length > 1000) ||
      !goals.every((g) => this.validGoal(g))
    )
      throw Error("Некорректные цели или корзина.");
    const ids = [...s.transactions, ...trash].map((t) => t.id);
    if (
      new Set(ids).size !== ids.length ||
      new Set(goals.map((g) => g.id)).size !== goals.length
    )
      throw Error("В копии найдены повторяющиеся идентификаторы.");
    return { transactions: s.transactions, trash, goals, budgets: s.budgets };
  },
  async importBackup(file) {
    const result = document.getElementById("import-result");
    try {
      if (!file) return;
      if (file.size > 20 * 1024 * 1024) throw Error("Файл больше 20 МБ.");
      let raw;
      try {
        raw = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
      } catch (e) {
        throw Error(
          "Не удалось прочитать JSON. Выберите резервную копию MoneyControl.",
        );
      }
      if (raw && raw.app !== undefined && raw.app !== "MoneyControl") throw Error("Этот файл создан другим приложением.");
      if (raw && raw.version !== undefined && ![1, 2].includes(raw.version)) throw Error("Версия резервной копии не поддерживается.");
      const imported = this.validateBackup(raw && raw.data ? raw.data : raw);
      if (
        !confirm(
          `Добавить данные из копии? Операций: ${imported.transactions.length}, в корзине: ${imported.trash.length}, целей: ${imported.goals.length}. Ваши существующие записи сохранятся.`,
        )
      ) {
        result.textContent = "Импорт отменён.";
        return;
      }
      const ids = new Set(
        [...this.state.transactions, ...this.state.trash].map((t) => t.id),
      );
      let count = 0;
      for (const key of ["transactions", "trash"])
        for (const t of imported[key])
          if (!ids.has(t.id)) {
            this.state[key].push({ ...t });
            ids.add(t.id);
            count++;
          }
      const goalIds = new Set(this.state.goals.map((g) => g.id));
      for (const g of imported.goals)
        if (!goalIds.has(g.id)) {
          this.state.goals.push({ ...g });
          goalIds.add(g.id);
        }
      // Ограничиваем слияние собственными ключами, не принимаем служебные свойства.
      for (const [key, value] of Object.entries(imported.budgets))
        if (!Object.hasOwn(this.state.budgets, key))
          this.state.budgets[key] = value;
      const saved = this.save();
      this.render();
      result.textContent = saved
        ? `Копия объединена. Добавлено записей: ${count}. Совпадения пропущены.`
        : "Данные объединены только в памяти. Сохранение недоступно.";
    } catch (e) {
      result.textContent = "Ошибка импорта: " + e.message;
    } finally {
      document.getElementById("import-file").value = "";
    }
  },
  initFeatures() {
    const map = {
      Продукты: "cart",
      Транспорт: "car",
      Развлечения: "play",
      Покупки: "bag",
      Здоровье: "heart",
      Образование: "book",
      "Коммунальные услуги": "home",
      Другое: "more",
      Зарплата: "briefcase",
      Подработка: "coins",
      Подарки: "gift",
      Инвестиции: "chart",
      "Другие доходы": "down",
    };
    this.icons = Object.fromEntries(
      Object.entries(map).map(([c, name]) => [c, this.icon(name)]),
    );
    this.paintIcons();
    document.getElementById("quick-income").onclick = () => {
      this.openTransaction();
      document.getElementById("type").value = "income";
      this.fillCategories();
    };
    document.getElementById("quick-expense").onclick = () =>
      this.openTransaction();
    document.getElementById("range-from").value = this.state.range.from;
    document.getElementById("range-to").value = this.state.range.to;
    document.getElementById("range-form").onsubmit = (e) => {
      e.preventDefault();
      const from = document.getElementById("range-from").value,
        to = document.getElementById("range-to").value;
      if (!this.validDate(from) || !this.validDate(to) || from > to) {
        document.getElementById("range-error").textContent =
          "Начало периода должно быть не позже конца.";
        return;
      }
      document.getElementById("range-error").textContent = "";
      this.state.range = { from, to };
      this.save();
      this.render();
    };
    document.getElementById("trash-list").onclick = (e) => {
      const b = e.target.closest("[data-restore]");
      if (b) this.restoreTrash([b.dataset.restore]);
    };
    document.getElementById("restore-all").onclick = () =>
      this.restoreTrash(this.state.trash.map((t) => t.id));
    document.getElementById("add-goal").onclick = () => this.openGoal();
    document.getElementById("goals-list").onclick = (e) => {
      const edit = e.target.closest("[data-goal-edit]"),
        del = e.target.closest("[data-goal-delete]");
      if (edit) this.openGoal(edit.dataset.goalEdit);
      if (e.target.closest("[data-new-goal]")) this.openGoal();
      if (
        del &&
        confirm(
          "Удалить цель накоплений? Для возврата понадобится резервная копия.",
        )
      ) {
        this.state.goals = this.state.goals.filter(
          (g) => g.id !== del.dataset.goalDelete,
        );
        this.save();
        this.render();
      }
    };
    document.getElementById("goal-form").onsubmit = (e) => {
      e.preventDefault();
      const g = {
        id: document.getElementById("goal-id").value || this.id(),
        name: document.getElementById("goal-name").value.trim(),
        target: Number(document.getElementById("goal-target").value),
        saved: Number(document.getElementById("goal-saved").value),
        date: document.getElementById("goal-date").value,
      };
      if (!this.validGoal(g)) {
        document.getElementById("goal-error").textContent =
          "Укажите название и корректные суммы с точностью до двух знаков.";
        return;
      }
      const i = this.state.goals.findIndex((x) => x.id === g.id);
      if (i < 0) this.state.goals.push(g);
      else this.state.goals[i] = g;
      const saved = this.save();
      this.render();
      document.getElementById("goal-dialog").close();
      this.toast(saved ? "Цель сохранена" : "Цель изменена только в памяти");
    };
    document.getElementById("export-json").onclick = () =>
      this.download(
        `MoneyControl-${this.today()}.json`,
        JSON.stringify(
          {
            app: "MoneyControl",
            version: 2,
            exportedAt: new Date().toISOString(),
            data: this.state,
          },
          null,
          2,
        ),
        "application/json;charset=utf-8",
      );
    document.getElementById("export-table-xlsx").onclick = () =>
      this.exportExcel(this.filteredTransactions(), "Выбранные операции");
    document.getElementById("export-xlsx").onclick = () =>
      this.exportExcel(this.state.transactions.slice().sort((a, b) => b.date.localeCompare(a.date)), "Все операции");
    document.getElementById("export-csv").onclick = () => {
      const cell = (value) =>
        '"' +
        String(value)
          .replace(/^\s*([=+\-@])/, "'$1")
          .replace(/"/g, '""') +
        '"';
      const rows = [
        [
          "Дата",
          "Тип",
          "Категория",
          "Описание",
          "Сумма, ₸",
          "Исходная сумма",
          "Валюта",
          "Курс, ₸ за 1 ед.",
        ],
        ...this.state.transactions.map((t) => [
          t.date,
          t.type === "income" ? "Доход" : "Расход",
          t.category,
          t.description,
          t.amount.toFixed(2).replace(".", ","),
          (t.conversion ? t.conversion.amount : t.amount)
            .toFixed(2)
            .replace(".", ","),
          t.conversion ? t.conversion.currency : "KZT",
          String(t.conversion ? t.conversion.rate : 1).replace(".", ","),
        ]),
      ];
      this.download(
        `MoneyControl-${this.today()}.csv`,
        "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n"),
        "text/csv;charset=utf-8",
      );
    };
    document.getElementById("import-json").onclick = () =>
      document.getElementById("import-file").click();
    document.getElementById("import-file").onchange = (e) =>
      this.importBackup(e.target.files[0]);
    document.getElementById("demo-settings").onclick = () =>
      document.getElementById("clear-demo").click();
  },
  renderFeatures() {
    this.renderGoals();
    this.renderTrash();
    const t = this.totals(this.selected());
    document.getElementById("period-net").textContent = this.money(t.balance);
    document.getElementById("period-net").className =
      t.balance >= 0 ? "positive-text" : "negative-text";
    document.getElementById("saving-rate").textContent = t.income
      ? t.balance >= 0
        ? `Осталось ${Math.round((t.balance / t.income) * 100)}% от доходов`
        : `Дефицит: ${Math.round((-t.balance / t.income) * 100)}% от доходов`
      : "Доходы минус расходы";
    document.getElementById("demo-settings").textContent =
      document.getElementById("clear-demo").textContent;
  },
});
