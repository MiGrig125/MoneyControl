"use strict";
Object.assign(MC, {
  budgetData() {
    const month = this.month();
    const spent = this.totals(
        this.state.transactions.filter(
          (t) => t.date.startsWith(month),
        ),
      ).expense,
      limit = this.state.budgets[month] || 0;
    return {
      spent,
      limit,
      ratio: limit ? spent / limit : 0,
      left: Math.round((limit - spent) * 100) / 100,
    };
  },
  renderBudget() {
    const b = this.budgetData();
    document.getElementById("edit-budget-label").textContent = b.limit ? "Изменить лимит" : "Установить лимит";
    document.getElementById("budget-spent").textContent = this.money(b.spent);
    document.getElementById("budget-limit").textContent = b.limit
      ? this.money(b.limit)
      : "Не установлен";
    const bar = document.getElementById("budget-bar");
    bar.style.width = `${Math.min(100, b.ratio * 100)}%`;
    bar.parentElement.className =
      "progress" + (b.ratio > 1 ? " exceeded" : b.ratio >= 0.8 ? " risk" : "");
    bar.parentElement.setAttribute(
      "aria-valuenow",
      Math.round(Math.min(100, b.ratio * 100)),
    );
    document.getElementById("budget-status").textContent = !b.limit
      ? "Установите лимит для текущего месяца"
      : b.ratio > 1
        ? "Лимит превышен"
        : b.ratio >= 0.8
          ? "Вы близки к лимиту – использовано " +
            Math.round(b.ratio * 100) +
            "%"
          : "Использовано " + Math.round(b.ratio * 100) + "% месячного бюджета";
    document.getElementById("budget-left").textContent = !b.limit
      ? ""
      : b.left >= 0
        ? "Осталось " + this.money(b.left)
        : "Превышение " + this.money(-b.left);
  },
  initBudget() {
    const dialog = document.getElementById("budget-dialog");
    const input = document.getElementById("limit-input");
    const remove = document.getElementById("remove-budget");
    let month;
    const applyLimit = (value) => {
      if (value === null) delete this.state.budgets[month];
      else this.state.budgets[month] = value;
      if (this.state.demoBudgetMonth === month) delete this.state.demoBudgetMonth;
      const saved = this.save();
      dialog.close();
      this.render();
      this.toast(saved ? (value === null ? "Месячный лимит снят" : "Месячный лимит сохранён") : "Лимит изменён только в памяти");
    };
    document.getElementById("edit-budget").onclick = () => {
      month = this.month();
      input.value = this.state.budgets[month] || "";
      remove.hidden = !input.value;
      dialog.showModal();
    };
    remove.onclick = () => {
      if (Object.hasOwn(this.state.budgets, month) && confirm("Снять лимит на этот месяц? Операции сохранятся.")) applyLimit(null);
    };
    document.getElementById("budget-form").onsubmit = (e) => {
      e.preventDefault();
      if (this.validMoney(input.valueAsNumber)) applyLimit(input.valueAsNumber);
    };
  },
});
