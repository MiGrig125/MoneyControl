"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const playwright = require("playwright");
const { createServer } = require("../scripts/serve.cjs");
const { register, login } = require("./auth-helpers.cjs");
const engine = process.env.PW_ENGINE || "chromium";
const out = path.resolve(__dirname, "../test-results", engine + "-" + (process.env.PW_CHANNEL || "default"));
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name) => { results.push(name); console.log("PASS:", name); };
(async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await playwright[engine].launch({ headless: true, ...(engine === "chromium" && process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [], consoleErrors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("favicon.ico")) consoleErrors.push(m.text()); });
  // Deterministic provider response; the real API is checked separately.
  await context.route("https://open.er-api.com/**", (route) => route.fulfill({ json: { result: "success", base_code: "USD", rates: { USD: 1, KZT: 500, EUR: 0.8, RUB: 100 }, time_last_update_unix: Math.floor(Date.now() / 1000) - 60, time_next_update_unix: Math.floor(Date.now() / 1000) + 86400 } }));
  try {
    await page.goto(base + "#transactions");
    await register(page);
    assert.equal(await page.locator("#transaction-list tr").count(), 12);
    assert.equal(await page.evaluate(() => MC.totals(MC.state.transactions).balance), 480500);
    assert.equal(await page.locator("#demo-notice").isVisible(), true);
    ok("Первый запуск, демоданные и баланс");

    await page.locator('[data-period="lastmonth"]').click();
    await page.locator("#filter-period").check();
    assert.equal(await page.locator("#transaction-list tr").count(), 2);
    assert.match(await page.locator("#history-balance").innerText(), /175\s000/);
    await page.locator("#search").fill("ДРУГОЕ");
    assert.equal(await page.locator("#transaction-list tr").count(), 1);
    assert.match(await page.locator("#history-expense").innerText(), /215\s000/);
    const [periodDownload] = await Promise.all([page.waitForEvent("download"), page.locator("#export-table-xlsx").click()]);
    await periodDownload.saveAs(path.join(out, "period.xlsx"));
    await page.locator("#search").fill("нет совпадений");
    assert.equal(await page.locator("#history-table").isVisible(), false);
    assert.match(await page.locator("#history-empty").innerText(), /сбросьте/);
    await page.locator("#reset-history-filters").click();
    assert.equal(await page.locator("#transaction-list tr").count(), 12);
    assert.equal(await page.locator("#filter-period").isChecked(), false);
    await page.locator('[data-period="month"]').click();
    await page.goto(base + "#toString");
    await page.waitForFunction(() => document.body.dataset.page === "overview");
    assert.equal(await page.locator("body").getAttribute("data-page"), "overview");
    await page.goto(base + "#transactions");
    await page.waitForFunction(() => document.body.dataset.page === "transactions");
    ok("История: поиск по категории, выбранный период, итоги, XLSX и сброс фильтров");

    async function add(type, amount, description, currency = "KZT") {
      await page.locator("#add-transaction").click();
      await page.locator("#type").selectOption(type);
      await page.locator("#currency").selectOption(currency);
      await page.locator("#amount").fill(amount);
      if (currency !== "KZT") await page.locator("#exchange-rate").fill("500.123456");
      await page.locator("#description").fill(description);
      await page.locator('#transaction-form [type="submit"]').click();
      assert.equal(await page.locator("#transaction-dialog").evaluate((e) => e.open), false);
    }
    await add("income", "100.25", "Доход для проверки");
    await add("expense", "1.23", '=HYPERLINK("https://example.com") <img src=x onerror=alert(1)>', "USD");
    assert.equal(await page.evaluate(() => MC.state.transactions.at(-1).amount), 615.15);
    assert.equal(await page.locator("#transaction-list img").count(), 0);
    await page.locator("#search").fill("HYPERLINK");
    await page.locator("[data-edit]").click();
    assert.equal(await page.locator("#exchange-rate").inputValue(), "500.123456");
    await page.locator("#amount").fill("2");
    await page.locator('#transaction-form [type="submit"]').click();
    assert.equal(await page.evaluate(() => MC.state.transactions.at(-1).amount), 1000.25);
    await page.locator("[data-copy]").click();
    assert.equal(await page.locator("#transaction-id").inputValue(), "");
    await page.locator('#transaction-form [type="submit"]').click();
    assert.equal(await page.locator("#transaction-list tr").count(), 2);
    page.once("dialog", (d) => d.dismiss());
    await page.locator("[data-delete]").first().click();
    assert.equal(await page.locator("#transaction-list tr").count(), 2);
    page.once("dialog", (d) => d.accept());
    await page.locator("[data-delete]").first().focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#transaction-list tr").count(), 1);
    assert.equal(await page.locator("#toast-undo").evaluate((e) => e === document.activeElement), true);
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#transaction-list tr").count(), 2);
    assert.equal(await page.evaluate(() => MC.state.trash.length), 0);
    page.once("dialog", (d) => d.accept());
    await page.locator("[data-delete]").first().click();
    await page.goto(base + "#trash");
    await page.reload();
    assert.equal(await page.locator("[data-restore]").count(), 1);
    await page.locator("[data-restore]").click();
    ok("Добавление, валюта, точность сумм, редактирование, повтор, корзина и защита от HTML");

    await page.goto(base + "#transactions");
    await page.locator("#search").fill("HYPERLINK");
    let [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-table-xlsx").click()]);
    await download.saveAs(path.join(out, "filtered.xlsx"));
    await page.locator("#search").fill("ничего не найдено");
    assert.equal(await page.locator("#export-table-xlsx").isDisabled(), true);
    await page.locator("#search").fill("");
    await page.goto(base + "#settings");
    [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-xlsx").click()]);
    await download.saveAs(path.join(out, "all.xlsx"));
    [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-csv").click()]);
    await download.saveAs(path.join(out, "all.csv"));
    assert.match(fs.readFileSync(path.join(out, "all.csv"), "utf8"), /'=HYPERLINK/);
    const zipMagic = fs.readFileSync(path.join(out, "all.xlsx")).readUInt32LE(0);
    assert.equal(zipMagic, 0x04034b50);
    ok("Скачивание настоящего XLSX, учёт фильтров, пустая выборка и безопасный CSV");

    await page.goto(base + "#goals");
    const balance = await page.evaluate(() => MC.totals(MC.state.transactions).balance);
    await page.locator("#add-goal").click();
    await page.locator("#goal-name").fill("Отпуск");
    await page.locator("#goal-target").fill("500000");
    await page.locator("#goal-saved").fill("150000");
    await page.locator("#goal-form .primary").click();
    assert.match(await page.locator("#goals-list").innerText(), /30%/);
    assert.equal(await page.evaluate(() => MC.totals(MC.state.transactions).balance), balance);
    await page.goto(base + "#budget");
    await page.locator("#edit-budget").click();
    await page.locator("#limit-input").fill("100000");
    await page.locator("#budget-form .primary").click();
    assert.match(await page.locator("#budget-status").innerText(), /превышен/);
    await page.locator("#edit-budget").click();
    page.once("dialog", (d) => d.accept());
    await page.locator("#remove-budget").click();
    await page.reload();
    assert.match(await page.locator("#budget-limit").innerText(), /Не установлен/);
    assert.equal(await page.evaluate(() => MC.state.transactions.length), 15);
    await page.locator("#edit-budget").click();
    assert.equal(await page.locator("#remove-budget").isVisible(), false);
    await page.locator("#limit-input").fill("100000");
    await page.locator("#budget-form .primary").click();
    await page.goto(base + "#analytics");
    await page.locator('[data-period="lastmonth"]').click();
    assert.equal(await page.evaluate(() => MC.totals(MC.selected()).expense), 215000);
    await page.locator('[data-period="custom"]').click();
    await page.locator("#range-from").fill("2026-01-01");
    await page.locator("#range-to").fill("2026-01-31");
    await page.locator("#range-form button").click();
    await page.reload();
    assert.equal(await page.evaluate(() => MC.selected().length), 0);
    await page.locator('[data-period="month"]').click();
    ok("Цели, бюджет, аналитика, произвольные даты и сохранение настроек");

    await page.goto(base + "#settings");
    [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-json").click()]);
    await download.saveAs(path.join(out, "backup.json"));
    const before = await page.evaluate(() => JSON.stringify(MC.state));
    for (const content of ['{bad', 'null', JSON.stringify({ transactions: [], budgets: {}, goals: [{ id: "x" }] })]) {
      await page.locator("#import-file").setInputFiles({ name: "broken.json", mimeType: "application/json", buffer: Buffer.from(content) });
      await page.waitForFunction(() => document.getElementById("import-result").textContent.includes("Ошибка"));
      assert.equal(await page.evaluate(() => JSON.stringify(MC.state)), before);
    }
    page.once("dialog", (d) => d.accept());
    await page.locator("#import-file").setInputFiles(path.join(out, "backup.json"));
    await page.waitForFunction(() => document.getElementById("import-result").textContent.includes("объединена"));
    assert.equal(await page.evaluate(() => JSON.stringify(MC.state)), before);
    ok("JSON-копия, отклонение повреждённого импорта и объединение без дубликатов");

    await page.goto(base + "#account");
    const imageData = await page.evaluate(() => {
      const c = document.createElement("canvas"); c.width = 600; c.height = 400;
      const x = c.getContext("2d"); x.fillStyle = "#285846"; x.fillRect(0, 0, 600, 400);
      x.fillStyle = "#f6cd8c"; x.beginPath(); x.arc(300, 200, 130, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#285846"; x.font = "bold 120px sans-serif"; x.textAlign = "center"; x.fillText("MC", 300, 245);
      return c.toDataURL("image/png").split(",")[1];
    });
    await page.locator("#avatar-file").setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: Buffer.from(imageData, "base64") });
    await page.waitForFunction(() => document.getElementById("avatar-status").textContent.includes("Предпросмотр"));
    await page.locator("#profile-name").fill("Анна Иванова");
    await page.locator('#profile-form [type="submit"]').click();
    await page.reload();
    assert.equal(await page.locator("[data-profile-initial] img").count(), 3);
    assert.equal(await page.locator(".account-avatar img").evaluate((e) => e.naturalWidth), 256);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: path.join(out, "account-desktop.png"), fullPage: true });
    for (const [name, mime, buffer] of [["bad.svg", "image/svg+xml", Buffer.from("<svg/>")], ["bad.png", "image/png", Buffer.from("invalid")], ["large.png", "image/png", Buffer.alloc(5 * 1024 * 1024 + 1)]]) {
      await page.locator("#avatar-file").setInputFiles({ name, mimeType: mime, buffer });
      await page.waitForFunction(() => !document.querySelector('#profile-form [type="submit"]').disabled);
      assert.equal(await page.locator("[data-profile-initial] img").count(), 3);
      assert.notEqual(await page.locator("#avatar-status").innerText(), "Обрабатываем фото…");
    }
    await page.locator("#remove-avatar").click();
    await page.locator('#profile-form [type="submit"]').click();
    await page.reload();
    assert.equal(await page.locator("[data-profile-initial] img").count(), 0);
    assert.equal(await page.locator(".account-avatar").innerText(), "АИ");
    ok("Загрузка, уменьшение, сохранение и удаление фото; повреждённые, SVG и большие файлы");

    const pages = ["overview", "transactions", "analytics", "budget", "goals", "tips", "trash", "settings", "account"];
    const switchTheme = async (theme) => {
      if (await page.locator("html").getAttribute("data-theme") !== theme) await page.locator("#theme-toggle").click();
    };
    await page.setViewportSize({ width: 390, height: 844 });
    const menuButton = page.locator("#menu-toggle");
    const navigation = page.locator("#primary-navigation");
    assert.equal(await navigation.isVisible(), false);
    await menuButton.focus();
    await page.keyboard.press("Enter");
    assert.equal(await menuButton.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Tab");
    assert.equal(await page.locator('[data-page="overview"]').evaluate((el) => el === document.activeElement), true);
    await page.keyboard.press("Escape");
    assert.equal(await navigation.isVisible(), false);
    assert.equal(await menuButton.evaluate((el) => el === document.activeElement), true);
    for (const name of pages) {
      await menuButton.click();
      await page.locator(`#primary-navigation [data-page="${name}"]`).click();
      await page.waitForFunction((name) => document.body.dataset.page === name, name);
      assert.equal(await navigation.isVisible(), false);
      assert.equal(await page.locator("body").getAttribute("data-page"), name);
      assert.equal(await page.locator("#main-content").evaluate((el) => el === document.activeElement), true);
    }
    await menuButton.click();
    await page.locator("#crumb").click();
    assert.equal(await menuButton.getAttribute("aria-expanded"), "false");
    await menuButton.click();
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.waitForFunction(() => document.getElementById("menu-toggle").getAttribute("aria-expanded") === "false");
    assert.equal(await menuButton.isVisible(), false);
    assert.equal(await navigation.isVisible(), true);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await navigation.isVisible(), false);
    for (const width of [320, 390, 700]) {
      await page.setViewportSize({ width, height: 568 });
      await menuButton.click();
      assert.equal(await page.locator("#primary-navigation a").count(), 9);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.keyboard.press("Escape");
    }
    ok("Мобильное бургер-меню: клавиатура, Escape, 9 переходов, клик снаружи, смена ширины и отсутствие переполнения");
    for (const theme of ["light", "dark"]) {
      await switchTheme(theme);
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const name of pages) {
          await page.goto(base + "#" + name);
          await page.waitForFunction((name) => document.body.dataset.page === name, name);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Переполнение: ${theme}, ${width}, ${name}`);
        }
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(base + "#account");
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: path.join(out, "account-mobile.png"), fullPage: true });
    await page.goto(base + "#transactions");
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: path.join(out, "transactions-mobile.png"), fullPage: true });
    ok("9 разделов × 5 ширин × 2 темы без горизонтального переполнения");

    await context.route("**/js/__axe-test.js", (route) => route.fulfill({ contentType: "text/javascript", body: fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8") }));
    const accessibility = [];
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const theme of ["light", "dark"]) {
        await switchTheme(theme);
        if (width === 390) {
          await menuButton.click();
          if (!(await page.evaluate(() => typeof window.axe !== "undefined"))) await page.addScriptTag({ url: base + "js/__axe-test.js" });
          const menuAudit = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } }));
          assert.deepEqual(menuAudit.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })), [], `Открытое меню ${theme}`);
          await page.screenshot({ path: path.join(out, `mobile-menu-${theme}.png`), fullPage: false });
          await page.keyboard.press("Escape");
        }
        for (const name of pages) {
          await page.goto(base + "#" + name);
          await page.waitForFunction((name) => document.body.dataset.page === name, name);
          if (!(await page.evaluate(() => typeof window.axe !== "undefined"))) await page.addScriptTag({ url: base + "js/__axe-test.js" });
          const audit = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } }));
          accessibility.push({ width, theme, page: name, violations: audit.violations });
          assert.deepEqual(audit.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })) })), [], `Доступность ${width} ${theme} ${name}`);
        }
        for (const dialog of ["transaction", "budget", "goal", "erase"]) {
          await page.evaluate((name) => document.getElementById(name + "-dialog").showModal(), dialog);
          const audit = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } }));
          assert.deepEqual(audit.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })) })), [], `Диалог ${width} ${theme} ${dialog}`);
          await page.keyboard.press("Escape");
        }
      }
    }
    fs.writeFileSync(path.join(out, "accessibility.json"), JSON.stringify(accessibility, null, 2));
    ok("Автоматический аудит WCAG 2.1 AA: все разделы и диалоги в двух темах на мобильном и настольном экранах");

    await page.goto(base + "#transactions");
    const beforePagination = await page.evaluate(() => JSON.stringify(MC.state));
    await page.evaluate(() => {
      MC.state.transactions = Array.from({ length: 151 }, (_, i) => ({ id: "pagination-" + i, date: MC.today(), description: "Проверка страницы " + i, type: "income", category: "Подарки", amount: 1.25 }));
      MC.save(); MC.render();
    });
    assert.equal(await page.locator("#transaction-list tr").count(), 50);
    assert.equal(await page.locator("#history-prev").isDisabled(), true);
    for (let i = 0; i < 3; i++) await page.locator("#history-next").click();
    assert.equal(await page.locator("#transaction-list tr").count(), 1);
    assert.equal(await page.locator("#history-next").isDisabled(), true);
    [download] = await Promise.all([page.waitForEvent("download"), page.locator("#export-table-xlsx").click()]);
    await download.saveAs(path.join(out, "paginated.xlsx"));
    await page.locator("#search").fill("Проверка страницы 15");
    assert.equal(await page.locator("#transaction-list tr").count(), 2);
    assert.equal(await page.locator("#history-pagination").isVisible(), false);
    await page.locator("#search").fill("");
    await page.evaluate((s) => { MC.state = JSON.parse(s); MC.save(); MC.render(); }, beforePagination);
    ok("Разбиение большой истории на страницы, сброс страницы при поиске и полная выгрузка всех 151 записей");

    await page.locator("#search").fill("Зарплата за месяц");
    await page.locator("[data-edit]").click();
    await page.locator("#description").fill("Личная отредактированная запись");
    await page.locator('#transaction-form [type="submit"]').click();
    await page.locator("#search").fill("Личная отредактированная запись");
    page.once("dialog", (d) => d.accept());
    await page.locator("[data-delete]").click();
    page.once("dialog", (d) => d.accept());
    await page.locator("#clear-demo").click();
    page.once("dialog", (d) => d.accept());
    await page.locator("#clear-demo").click();
    assert.equal(await page.evaluate(() => MC.state.trash.some((t) => t.id === "demo-0" && t.description === "Личная отредактированная запись" && !t.demo)), true);
    assert.equal(await page.evaluate(() => MC.state.transactions.some((t) => t.id === "demo-0")), false);
    await page.locator("#search").fill("");
    await page.evaluate((s) => { MC.state = JSON.parse(s); MC.save(); MC.render(); }, beforePagination);
    ok("Возврат демоданных сохраняет отредактированную личную запись в корзине");

    const second = await context.newPage();
    await second.goto(base + "#transactions");
    await login(second);
    await second.evaluate(() => { MC.state.transactions.push({ id: "other-tab", type: "income", amount: 1, date: MC.today(), description: "Другая вкладка", category: "Подарки" }); MC.save(); });
    await page.waitForFunction(() => !document.getElementById("tab-conflict").hidden);
    const saved = await page.evaluate(() => localStorage.getItem(MC.key));
    assert.equal(await page.evaluate(() => { MC.state.transactions = []; return MC.save(); }), false);
    assert.equal(await page.evaluate(() => localStorage.getItem(MC.key)), saved);
    await second.close();
    await page.reload();
    ok("Другая вкладка не может затереть более свежие данные");

    await page.evaluate(() => localStorage.setItem(MC.key, '{broken-record'));
    await page.reload();
    assert.equal(await page.evaluate(() => MC.state.transactions.length), 0);
    await page.goto(base + "#settings");
    assert.equal(await page.locator("#download-damaged").isVisible(), true);
    assert.equal(await page.evaluate(() => MC.save()), false);
    assert.equal(await page.evaluate(() => localStorage.getItem(MC.key)), '{broken-record');
    [download] = await Promise.all([page.waitForEvent("download"), page.locator("#download-damaged").click()]);
    await download.saveAs(path.join(out, "recovery.json"));
    assert.equal(fs.readFileSync(path.join(out, "recovery.json"), "utf8"), '{broken-record');
    await page.locator("#erase-data").click();
    await page.locator("#erase-confirm").fill("нет");
    await page.locator('#erase-form [type="submit"]').click();
    assert.equal(await page.evaluate(() => localStorage.getItem(MC.key)), '{broken-record');
    await page.locator("#erase-confirm").fill("УДАЛИТЬ");
    await Promise.all([page.waitForEvent("load"), page.locator('#erase-form [type="submit"]').click()]);
    assert.equal(await page.evaluate(() => MC.state.transactions.length), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem(MCAuth.storageKey("moneycontrol.profile.v1"))), null);
    await page.reload();
    assert.equal(await page.evaluate(() => MC.state.transactions.length), 0);
    ok("Сохранение повреждённого оригинала, скачивание для восстановления, подтверждение очистки");

    const blocked = await browser.newContext();
    const bp = await blocked.newPage();
    await bp.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } }); });
    await bp.goto(base + "#transactions");
    assert.equal(await bp.locator("#auth-error").isVisible(), true);
    assert.match(await bp.locator("#auth-error").innerText(), /хранение/);
    assert.equal(await bp.locator("#app-shell").isVisible(), false);
    assert.equal(await bp.locator("#auth-submit").isDisabled(), true);
    await blocked.close();
    ok("При заблокированном LocalStorage вход недоступен, показано явное предупреждение");

    const fp = await context.newPage();
    await fp.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href + "#transactions");
    await register(fp, "file-user");
    assert.equal(await fp.locator("#transaction-list tr").count(), 12);
    fp.once("dialog", (d) => d.accept());
    await fp.locator("#start-own-data").click();
    assert.deepEqual(await fp.evaluate(() => [MC.state.transactions.length, MC.state.trash.length, MC.budgetData().limit]), [0, 12, 0]);
    await fp.reload();
    assert.deepEqual(await fp.evaluate(() => [MC.state.transactions.length, MC.state.trash.length, MC.budgetData().limit]), [0, 12, 0]);
    await fp.close();
    ok("Прямой запуск file:// и чистый старт без демонстрационного лимита");

    assert.deepEqual(errors, []);
    assert.deepEqual(consoleErrors, []);
    ok("Нет ошибок JavaScript и нарушений CSP");
    fs.writeFileSync(path.join(out, "release-results.json"), JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
