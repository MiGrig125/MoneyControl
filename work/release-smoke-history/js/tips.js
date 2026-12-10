"use strict";
Object.assign(MC, {
  getTips() {
    const list = this.selected(),
      { income, expense, balance } = this.totals(list),
      b = this.budgetData(),
      tips = [];
    if (!list.length)
      tips.push({
        title: "Начните с одной записи",
        text: "За выбранный период пока нет операций. Добавьте доход или расход: так появятся данные для анализа.",
        icon: "＋",
      });
    if (b.limit && b.ratio >= 0.8)
      tips.push({
        title: b.ratio > 1 ? "Пересмотрите план месяца" : "Лимит уже близко",
        text: `В текущем месяце потрачено ${this.money(b.spent)} из ${this.money(b.limit)}. ${b.ratio > 1 ? "Превышение – " + this.money(-b.left) + ". Сравните план с обязательными платежами." : "До лимита осталось " + this.money(b.left) + ". Проверьте необязательные покупки."}`,
        icon: "◉",
      });
    const fun = list
      .filter((t) => t.type === "expense" && t.category === "Развлечения")
      .reduce((s, t) => s + t.amount, 0);
    if (expense && fun / expense > 0.2)
      tips.push({
        title: "Развлечения занимают заметную долю",
        text: `На развлечения ушло ${Math.round((fun / expense) * 100)}% расходов. Попробуйте сократить эту сумму на 10%: это высвободит ${this.money(fun * 0.1)}.`,
        icon: "♫",
      });
    if (balance > 0)
      tips.push({
        title: "Есть пространство для накоплений",
        text: `Доходы за период превышают расходы на ${this.money(balance)}. Рассмотрите резерв в размере 20% разницы – ${this.money(balance * 0.2)}. Прогресс накоплений можно отмечать вручную в разделе «Цели накоплений».`,
        icon: "↗",
      });
    if (expense > income)
      tips.push({
        title: "Расходы опережают поступления",
        text: `Разница за период составляет ${this.money(expense - income)}. Проверьте полноту доходов и оцените, какие траты можно отложить.`,
        icon: "⇄",
      });
    const sums = this.categories.expense
      .map((c) => ({
        name: c,
        value: list
          .filter((t) => t.type === "expense" && t.category === c)
          .reduce((s, t) => s + t.amount, 0),
      }))
      .sort((a, b) => b.value - a.value);
    if (expense && sums[0].value / expense >= 0.4)
      tips.push({
        title: "Обратите внимание на крупную категорию",
        text: `«${sums[0].name}» – ${Math.round((sums[0].value / expense) * 100)}% всех расходов (${this.money(sums[0].value)}). Разделите обязательные и необязательные покупки перед изменением плана.`,
        icon: "◈",
      });
    if (!b.limit)
      tips.push({
        title: "Задайте ориентир на месяц",
        text: "Месячный лимит ещё не установлен. Укажите доступную сумму в разделе «Бюджет», чтобы видеть остаток и предупреждения.",
        icon: "◉",
      });
    if (list.length && !tips.length)
      tips.push({
        title: "Продолжайте наблюдать за расходами",
        text: `За период записано ${list.length} операций. При текущих показателях правила не выявили превышения лимита или заметного дисбаланса. Проверяйте полноту записей.`,
        icon: "✓",
      });
    return tips;
  },
  renderTips() {
    document.getElementById("tips-list").innerHTML = this.getTips()
      .map(
        (t) =>
          `<article class="tip"><span aria-hidden="true">${this.icon("spark")}</span><h3>${this.escape(t.title)}</h3><p>${this.escape(t.text)}</p></article>`,
      )
      .join("");
  },
});
