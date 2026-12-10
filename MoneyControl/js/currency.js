"use strict";
Object.assign(MC, {
  currencies: {
    KZT: "Тенге",
    USD: "Доллар США",
    EUR: "Евро",
    RUB: "Российский рубль",
  },
  rateKey: MCAuth.storageKey("moneycontrol.rates.v1"),
  autoRateKey: MCAuth.storageKey("moneycontrol.auto-rates.v1"),
  validRateSnapshot(data) {
    return (
      data &&
      Number.isFinite(data.updatedAt) &&
      data.updatedAt > 0 &&
      Number.isFinite(data.nextUpdate) &&
      data.nextUpdate > data.updatedAt &&
      ["USD", "EUR", "RUB"].every(
        (code) =>
          Number.isFinite(data.rates?.[code]) &&
          data.rates[code] >= 0.000001 &&
          data.rates[code] <= 1000000,
      )
    );
  },
  rateSnapshotFresh() {
    return (
      this.autoRates &&
      Date.now() < this.autoRates.nextUpdate &&
      Date.now() - this.autoRates.updatedAt < 48 * 3600000
    );
  },
  applyAutoRate() {
    const code = document.getElementById("currency").value;
    if (code !== "KZT" && !this.currencyRateLocked) {
      document.getElementById("exchange-rate").value =
        this.autoRates?.rates[code] || this.exchangeRates[code] || "";
      this.previewConversion();
    }
    this.renderRateStatus();
  },
  renderRateStatus() {
    const el = document.getElementById("auto-rate-status");
    if (this.currencyRateLocked) {
      el.textContent = this.currencyRateSaved
        ? "Курс из сохранённой операции."
        : "Используется ваш курс.";
      return;
    }
    const date = this.autoRates
      ? new Date(this.autoRates.updatedAt).toLocaleDateString("ru-RU", {
          timeZone: "Asia/Almaty",
        })
      : "";
    el.textContent = this.rateLoading
      ? `Обновляем курсы…${date ? " Пока используется курс от " + date + "." : ""}`
      : this.rateLoadError
        ? `Не удалось обновить курсы.${date ? " Используется сохранённый курс от " + date + "." : " Введите курс вручную."}`
        : date
          ? `${this.rateSnapshotFresh() ? "Автоматический" : "Сохранённый"} курс от ${date}.`
          : "Введите курс вручную или обновите курсы.";
  },
  async loadExchangeRates(force = false) {
    if (this.rateRequest) return this.rateRequest;
    if (
      !force &&
      (this.rateSnapshotFresh() ||
        Date.now() - (this.rateLastAttempt || 0) < 60000)
    )
      return;
    this.rateLastAttempt = Date.now();
    this.rateLoading = true;
    this.rateLoadError = false;
    const button = document.getElementById("refresh-rates");
    button.disabled = true;
    this.renderRateStatus();
    this.rateRequest = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        // One daily response supplies all supported currencies; no financial records are sent.
        const response = await fetch("https://open.er-api.com/v6/latest/USD", {
          signal: controller.signal,
          credentials: "omit",
          referrerPolicy: "no-referrer",
        });
        if (!response.ok) throw Error("rates-http");
        const data = await response.json();
        if (
          data.result !== "success" ||
          data.base_code !== "USD" ||
          data.rates?.USD !== 1
        )
          throw Error("rates-format");
        const rates = {};
        for (const code of ["USD", "EUR", "RUB"]) {
          if (
            !Number.isFinite(data.rates[code]) ||
            data.rates[code] <= 0 ||
            !Number.isFinite(data.rates.KZT)
          )
            throw Error("rates-value");
          rates[code] =
            Math.round((data.rates.KZT / data.rates[code]) * 1000000) / 1000000;
        }
        const snapshot = {
          rates,
          updatedAt: data.time_last_update_unix * 1000,
          nextUpdate: data.time_next_update_unix * 1000,
        };
        if (
          !this.validRateSnapshot(snapshot) ||
          snapshot.updatedAt > Date.now() + 300000 ||
          (this.autoRates && snapshot.updatedAt < this.autoRates.updatedAt)
        )
          throw Error("rates-date");
        this.autoRates = snapshot;
        try {
          localStorage.setItem(this.autoRateKey, JSON.stringify(snapshot));
        } catch (_) {}
      } catch (_) {
        this.rateLoadError = true;
      } finally {
        clearTimeout(timeout);
        this.rateLoading = false;
        button.disabled = false;
        this.rateRequest = null;
        this.applyAutoRate();
      }
    })();
    return this.rateRequest;
  },
  convertedAmount(amount, rate) {
    const product = amount * rate;
    return (
      Math.round((product + Number.EPSILON * Math.abs(product)) * 100) / 100
    );
  },
  validConversion(t) {
    if (t.conversion === undefined) return true; // Existing KZT records remain compatible.
    const c = t.conversion;
    return (
      !!c &&
      ["USD", "EUR", "RUB"].includes(c.currency) &&
      this.validMoney(c.amount) &&
      Number.isFinite(c.rate) &&
      c.rate > 0 &&
      c.rate <= 1000000 &&
      Math.abs(c.rate * 1000000 - Math.round(c.rate * 1000000)) < 0.01 &&
      this.convertedAmount(c.amount, c.rate) === t.amount
    );
  },
  foreignMoney(amount, currency) {
    return (
      new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(
        amount,
      ) +
      " " +
      currency
    );
  },
  conversionNote(t) {
    if (!t.conversion) return "";
    const c = t.conversion;
    return `${this.foreignMoney(c.amount, c.currency)} · курс ${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 6 }).format(c.rate)} ₸`;
  },
  initCurrency() {
    this.exchangeRates = {};
    this.autoRates = this.validRateSnapshot(this.rateSnapshot)
      ? this.rateSnapshot
      : null;
    try {
      const cached = JSON.parse(localStorage.getItem(this.autoRateKey));
      if (
        this.validRateSnapshot(cached) &&
        cached.updatedAt <= Date.now() + 300000 &&
        (!this.autoRates || cached.updatedAt >= this.autoRates.updatedAt)
      )
        this.autoRates = cached;
    } catch (_) {}
    try {
      const rates = JSON.parse(localStorage.getItem(this.rateKey));
      for (const code of ["USD", "EUR", "RUB"]) {
        const rate = rates && rates[code];
        if (Number.isFinite(rate) && rate > 0 && rate <= 1000000)
          this.exchangeRates[code] = rate;
      }
    } catch (_) {}
    document.getElementById("currency").addEventListener("change", () => {
      this.currencyRateLocked = false;
      this.currencyRateSaved = false;
      this.applyAutoRate();
      this.previewConversion();
      if (document.getElementById("currency").value !== "KZT")
        this.loadExchangeRates();
    });
    document
      .getElementById("amount")
      .addEventListener("input", () => this.previewConversion());
    document.getElementById("exchange-rate").addEventListener("input", () => {
      this.currencyRateLocked = true;
      this.currencyRateSaved = false;
      this.previewConversion();
      this.renderRateStatus();
    });
    document.getElementById("refresh-rates").addEventListener("click", () => {
      this.currencyRateLocked = false;
      this.currencyRateSaved = false;
      this.applyAutoRate();
      this.loadExchangeRates(true);
    });
    window.addEventListener("online", () => this.loadExchangeRates());
    this.loadExchangeRates();
  },
  openCurrency(t) {
    const c = t && t.conversion;
    this.currencyRateLocked = !!c;
    this.currencyRateSaved = !!c;
    document.getElementById("currency").value = c ? c.currency : "KZT";
    document.getElementById("amount").value = c ? c.amount : t ? t.amount : "";
    document.getElementById("exchange-rate").value = c ? c.rate : "";
    this.previewConversion();
    this.renderRateStatus();
  },
  previewConversion() {
    document.getElementById("form-error").textContent = "";
    const currency = document.getElementById("currency").value;
    const foreign = currency !== "KZT";
    const rateInput = document.getElementById("exchange-rate");
    document.getElementById("conversion-fields").hidden = !foreign;
    rateInput.required = foreign;
    rateInput.disabled = !foreign;
    document.getElementById("rate-currency").textContent = currency;
    const amount = Number(document.getElementById("amount").value);
    const rate = foreign ? Number(rateInput.value) : 1;
    const total = this.convertedAmount(amount, rate);
    document.getElementById("conversion-preview").textContent =
      this.validMoney(amount) &&
      rate > 0 &&
      rate <= 1000000 &&
      this.validMoney(total)
        ? "Будет сохранено: " + this.money(total)
        : foreign
          ? "Укажите сумму и курс, чтобы увидеть итог в тенге."
          : "Все итоги и баланс ведутся в тенге.";
  },
  readCurrency() {
    const currency = document.getElementById("currency").value;
    const amount = Number(document.getElementById("amount").value);
    const rate = Number(document.getElementById("exchange-rate").value);
    if (!Object.hasOwn(this.currencies, currency) || !this.validMoney(amount))
      return null;
    if (currency === "KZT") return { amount };
    const result = {
      amount: this.convertedAmount(amount, rate),
      conversion: { currency, amount, rate },
    };
    return this.validMoney(result.amount) && this.validConversion(result)
      ? result
      : null;
  },
  rememberRate(conversion) {
    if (!conversion) return;
    this.exchangeRates[conversion.currency] = conversion.rate;
    try {
      localStorage.setItem(this.rateKey, JSON.stringify(this.exchangeRates));
    } catch (_) {}
  },
});
