"use strict";
Object.assign(MC, {
  colors: [
    "#557a64",
    "#89a385",
    "#9bbcb0",
    "#b8c6a0",
    "#c8ad80",
    "#ac9ab1",
    "#ce9d95",
    "#9cabb1",
  ],
  observeCharts() {
    if (!("IntersectionObserver" in window)) return;
    if (!this.chartObserver)
      this.chartObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) =>
            entry.target.classList.toggle(
              "chart-visible",
              entry.isIntersecting,
            ),
          );
        },
        { threshold: 0.15 },
      );
    ["trend-chart", "donut-chart"].forEach((id) => {
      const chart = document.getElementById(id);
      chart.classList.remove("chart-visible");
      this.chartObserver.unobserve(chart);
      this.chartObserver.observe(chart);
    });
  },
  renderAnalytics() {
    const list = this.selected(),
      tot = this.totals(list);
    document.getElementById("balance").textContent = this.money(
      this.totals(this.state.transactions).balance,
    );
    document.getElementById("income").textContent = this.money(tot.income);
    document.getElementById("expense").textContent = this.money(tot.expense);
    const sums = this.categories.expense.map((c) => ({
      name: c,
      value:
        Math.round(
          list
            .filter((t) => t.type === "expense" && t.category === c)
            .reduce((s, t) => s + t.amount * 100, 0),
        ) / 100,
    }));
    let offset = 0;
    const rings = sums
      .map((c, i) => {
        const n = tot.expense ? (c.value / tot.expense) * 100 : 0;
        const str = `<circle class="chart-ring" style="--ring-segment:${n} ${100 - n};--ring-duration:${Math.max(120, n * 10)}ms;--ring-delay:${offset * 10}ms" cx="90" cy="90" r="65" fill="none" stroke="${this.colors[i]}" stroke-width="18" pathLength="100" stroke-dasharray="${n} ${100 - n}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"><title>${c.name}: ${this.money(c.value)}</title></circle>`;
        offset += n;
        return str;
      })
      .join("");
    document.getElementById("donut-chart").innerHTML =
      `<svg viewBox="0 0 180 180" role="img" aria-label="Расходы по категориям: ${this.money(tot.expense)}"><circle cx="90" cy="90" r="65" fill="none" stroke="#f0f3f9" stroke-width="18"/>${rings}<text x="90" y="84" text-anchor="middle" font-size="10" fill="#7b88a1">Всего расходов</text><text x="90" y="105" text-anchor="middle" font-size="${this.money(tot.expense).length > 13 ? 12 : 17}" font-weight="650" fill="#334363">${this.money(tot.expense)}</text></svg>`;
    document.getElementById("category-legend").innerHTML = tot.expense
      ? sums
          .map((c, i) =>
            c.value
              ? `<div class="category-row"><span><i class="dot" style="background:${this.colors[i]}"></i>${c.name}</span><b>${this.money(c.value)} <small>${Math.round((c.value / tot.expense) * 100)}%</small></b></div>`
              : "",
          )
          .join("")
      : "<p>За этот период расходов нет.</p>";
    let buckets = [];
    if (["month", "lastmonth"].includes(this.state.period)) {
      const month =
        this.state.period === "lastmonth" ? this.lastMonth() : this.month();
      const days = new Date(
        Number(month.slice(0, 4)),
        Number(month.slice(5)),
        0,
      ).getDate();
      for (let start = 1; start <= days; start += 7)
        buckets.push({
          label: `${start}–${Math.min(start + 6, days)}`,
          match: (t) =>
            Number(t.date.slice(8)) >= start &&
            Number(t.date.slice(8)) <= Math.min(start + 6, days),
        });
    } else if (this.state.period === "year") {
      const months = [
        "Янв",
        "Фев",
        "Мар",
        "Апр",
        "Май",
        "Июн",
        "Июл",
        "Авг",
        "Сен",
        "Окт",
        "Ноя",
        "Дек",
      ];
      buckets = months.map((label, i) => ({
        label,
        match: (t) => Number(t.date.slice(5, 7)) === i + 1,
      }));
    } else if (this.state.period === "custom") {
      const months = [...new Set(list.map((t) => t.date.slice(0, 7)))].sort();
      buckets = (
        months.length ? months : [this.state.range.from.slice(0, 7)]
      ).map((m) => ({
        label: m.slice(5) + "." + m.slice(2, 4),
        match: (t) => t.date.slice(0, 7) === m,
      }));
    } else {
      const years = [...new Set(list.map((t) => t.date.slice(0, 4)))].sort();
      buckets = (years.length ? years : [this.today().slice(0, 4)]).map(
        (y) => ({ label: y, match: (t) => t.date.startsWith(y) }),
      );
    }
    const values = buckets.map((b) => ({
        ...b,
        ...this.totals(list.filter(b.match)),
      })),
      max = Math.max(1, ...values.flatMap((v) => [v.income, v.expense])),
      W = window.innerWidth < 700 ? 420 : 660,
      H = 245,
      left = 60,
      right = 12,
      bottom = 28,
      top = 15,
      plotH = H - bottom - top,
      plotW = W - left - right;
    let svg = "";
    for (let i = 0; i <= 4; i++) {
      const y = top + (plotH * i) / 4;
      svg += `<line x1="${left}" y1="${y}" x2="${W - right}" y2="${y}" stroke="#edf0f6"/><text x="${left - 9}" y="${y + 3}" text-anchor="end">${new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 }).format(max * (1 - i / 4))}</text>`;
    }
    values.forEach((v, i) => {
      const slot = plotW / values.length,
        x = left + slot * (i + 0.5),
        bw = Math.min(18, slot * 0.22);
      ["income", "expense"].forEach((type, j) => {
        const h = (v[type] / max) * plotH;
        svg += `<rect class="chart-bar" style="--bar-delay:${Math.min(i, 12) * 45 + j * 35}ms;transform-origin:0px ${top + plotH}px" x="${x + (j ? 2 : -bw - 2)}" y="${top + plotH - h}" width="${bw}" height="${h}" rx="3" fill="${j ? "#e98d96" : "#4ba991"}"><title>${v.label} – ${type === "income" ? "доходы" : "расходы"}: ${this.money(v[type])}</title></rect>`;
      });
      if (values.length <= 20 || i % Math.ceil(values.length / 12) === 0)
        svg += `<text x="${x}" y="${H - 7}" text-anchor="middle">${v.label}</text>`;
    });
    document.getElementById("trend-chart").innerHTML =
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="График доходов и расходов; суммы в тенге">${svg}</svg>${list.length ? "" : "<p>Добавьте операции, чтобы увидеть динамику.</p>"}`;
    this.observeCharts();
  },
});
