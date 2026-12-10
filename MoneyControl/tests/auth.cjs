"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const playwright = require("playwright");
const { createServer } = require("../scripts/serve.cjs");
const { register, login, password } = require("./auth-helpers.cjs");
const engine = process.env.PW_ENGINE || "chromium";
const out = path.resolve(__dirname, "../test-results", engine + "-" + (process.env.PW_CHANNEL || "default"));
const registryKey = "moneycontrol.accounts.v1";
const results = [];
const ok = (name) => { results.push(name); console.log("PASS:", name); };
(async () => {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  let browser;
  try {
    browser = await playwright[engine].launch({ headless: true, ...(engine === "chromium" && process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}) });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
    await context.route("https://open.er-api.com/**", (route) => route.abort());
    const page = await context.newPage();
    const errors = [];
    context.on("weberror", (error) => errors.push(error.error().message));
    await page.goto(base + "#transactions");
    assert.equal(await page.locator("#app-shell").isVisible(), false);
    assert.equal(await page.evaluate(() => typeof window.MC), "undefined");
    await page.goto(base + "#account");
    assert.equal(await page.locator("#app-shell").isVisible(), false);
    ok("Прямой переход к разделу не открывает приложение без входа");

    // A real old-format record is moved exactly once, without reparsing or loss.
    const legacy = JSON.stringify({ transactions: [{ id: "legacy", type: "income", amount: 123, date: "2026-11-24", description: "Старая запись", category: "Подарки" }], trash: [], goals: [], budgets: {} });
    await page.evaluate((raw) => {
      localStorage.setItem("moneycontrol.v1", raw);
      localStorage.setItem("moneycontrol.profile.v1", JSON.stringify({ name: "Старый профиль", motto: "Сохранить", color: "sage" }));
      localStorage.setItem("moneycontrol.rates.v1", JSON.stringify({ USD: 501 }));
    }, legacy);
    await page.locator("#auth-register").click();
    assert.equal(await page.locator("#auth-migration").isVisible(), true);
    await page.locator("#auth-name").fill("Анна");
    await page.locator("#auth-username").fill("anna");
    await page.locator("#auth-password").fill(password);
    await page.locator("#auth-confirm").fill("Mismatch-Password");
    await page.locator("#auth-submit").click();
    assert.match(await page.locator("#auth-error").innerText(), /не совпадают/);
    assert.equal(await page.evaluate((key) => localStorage.getItem(key), registryKey), null);
    await page.locator("#auth-confirm").fill(password);
    await page.locator("#auth-submit").click();
    await page.locator("#app-shell").waitFor({ state: "visible" });
    assert.equal(await page.evaluate(() => MC.state.transactions[0].id), "legacy");
    assert.equal(await page.locator("#profile-name").inputValue(), "Старый профиль");
    const annaKey = await page.evaluate(() => MC.key);
    assert.equal(await page.evaluate(() => localStorage.getItem("moneycontrol.v1")), null);
    assert.equal(await page.evaluate(() => localStorage.getItem(MC.rateKey)), '{"USD":501}');
    const registry = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), registryKey);
    assert.equal(JSON.stringify(registry).includes(password), false);
    assert.equal(registry.users[0].hash.length, 64);
    assert.equal(registry.users[0].salt.length, 32);
    ok("Подтверждение пароля, хеширование и перенос старых финансов, профиля и курсов");

    await page.reload();
    await page.locator("#app-shell").waitFor({ state: "visible" });
    assert.equal(await page.evaluate(() => MC.key), annaKey);
    await page.locator("#auth-logout").click();
    await page.locator("#auth-screen").waitFor({ state: "visible" });
    await page.waitForFunction(() => typeof window.MC === "undefined");
    assert.equal(await page.evaluate(() => sessionStorage.getItem("moneycontrol.session.v1")), null);
    await page.goBack();
    assert.equal(await page.locator("#app-shell").isVisible(), false);
    await page.locator("#auth-username").fill("anna");
    await page.locator("#auth-password").fill("Wrong-Password-42");
    await page.locator("#auth-submit").click();
    await page.waitForFunction(() => document.getElementById("auth-error").textContent.includes("Неверный"));
    assert.equal(await page.locator("#app-shell").isVisible(), false);
    await login(page, "ANNA");
    ok("Сессия после обновления, выход, кнопка назад, неверный пароль и регистр логина");

    const second = await context.newPage();
    await second.goto(base + "#account");
    assert.equal(await second.locator("#app-shell").isVisible(), false);
    await second.locator("#auth-register").click();
    await second.locator("#auth-name").fill("Другая Анна");
    await second.locator("#auth-username").fill("ANNA");
    await second.locator("#auth-password").fill(password);
    await second.locator("#auth-confirm").fill(password);
    await second.locator("#auth-submit").click();
    await second.waitForFunction(() => document.getElementById("auth-error").textContent.includes("занят"));
    assert.equal(await second.evaluate((key) => JSON.parse(localStorage.getItem(key)).users.length, registryKey), 1);
    await register(second, "boris", "Борис");
    assert.notEqual(await second.evaluate(() => MC.key), annaKey);
    assert.equal(await second.evaluate(() => MC.state.transactions.some((entry) => entry.id === "legacy")), false);
    assert.equal(await second.locator("#profile-name").inputValue(), "Борис");
    const users = await second.evaluate((key) => JSON.parse(localStorage.getItem(key)).users, registryKey);
    assert.notEqual(users[0].salt, users[1].salt);
    assert.notEqual(users[0].hash, users[1].hash);
    await second.evaluate(() => { MC.state.transactions = []; MC.save(); });
    assert.equal(await page.locator("#tab-conflict").isVisible(), false);
    await second.locator("#erase-data").evaluate((button) => button.click());
    await second.locator("#erase-confirm").fill("УДАЛИТЬ");
    await second.locator('#erase-form [type="submit"]').click();
    await second.locator("#app-shell").waitFor({ state: "visible" });
    await page.reload();
    assert.equal(await page.evaluate(() => MC.state.transactions[0].id), "legacy");
    assert.equal(await page.locator("#profile-name").inputValue(), "Старый профиль");
    await second.close();
    const fresh = await context.newPage();
    await fresh.goto(base);
    assert.equal(await fresh.locator("#app-shell").isVisible(), false);
    await login(fresh, "boris");
    assert.equal(await fresh.evaluate(() => MC.state.transactions.length), 0);
    ok("Отдельные сессии вкладок, запрет дублей, изоляция финансов, профилей и очистки");

    const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
    const access = await context.newPage();
    await access.goto(base);
    for (const theme of ["light", "dark"]) {
      for (const width of [320, 390, 1440]) {
        await access.setViewportSize({ width, height: 1000 });
        await access.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
        for (const mode of ["login", "register"]) {
          await access.locator(`#auth-${mode}`).click();
          const violations = await access.evaluate(async (source) => { window.eval(source); return (await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations; }, axe);
          assert.deepEqual(violations.map((violation) => ({ theme, width, mode, id: violation.id, nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })) })), []);
          assert.equal(await access.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        }
      }
    }
    fs.mkdirSync(out, { recursive: true });
    await access.screenshot({ path: path.join(out, "auth-desktop.png"), fullPage: true });
    await access.setViewportSize({ width: 390, height: 844 });
    await access.screenshot({ path: path.join(out, "auth-mobile.png"), fullPage: true });
    ok("Регистрация и вход: доступность и отсутствие переполнения, 3 ширины × 2 темы");

    const damaged = await browser.newContext();
    const dp = await damaged.newPage();
    await dp.goto(base);
    await dp.evaluate((key) => localStorage.setItem(key, "{broken"), registryKey);
    await dp.reload();
    assert.match(await dp.locator("#auth-error").innerText(), /повреждена/);
    assert.equal(await dp.locator("#auth-submit").isDisabled(), true);
    assert.equal(await dp.evaluate((key) => localStorage.getItem(key), registryKey), "{broken");
    await damaged.close();
    await page.evaluate((key) => localStorage.removeItem(key), registryKey);
    await fresh.locator("#auth-screen").waitFor({ state: "visible" });
    assert.equal(await fresh.locator("#app-shell").isVisible(), false);
    ok("Повреждённый реестр не затирается; удаление аккаунтов завершает активные сессии");

    const rollback = await browser.newContext();
    const rp = await rollback.newPage();
    await rp.goto(base);
    await rp.evaluate(({ key, raw }) => {
      localStorage.setItem("moneycontrol.v1", raw);
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException("Full", "QuotaExceededError");
        return set.call(this, name, value);
      };
    }, { key: registryKey, raw: legacy });
    await rp.locator("#auth-register").click();
    await rp.locator("#auth-name").fill("Владелец");
    await rp.locator("#auth-username").fill("owner");
    await rp.locator("#auth-password").fill(password);
    await rp.locator("#auth-confirm").fill(password);
    await rp.locator("#auth-submit").click();
    await rp.waitForFunction(() => document.getElementById("auth-error").textContent.includes("Недостаточно"));
    assert.equal(await rp.evaluate(() => localStorage.getItem("moneycontrol.v1")), legacy);
    assert.equal(await rp.evaluate((key) => localStorage.getItem(key), registryKey), null);
    assert.equal(await rp.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith("moneycontrol.user."))), false);
    await rollback.close();
    ok("Ошибка записи аккаунта откатывает перенос и сохраняет исходные данные");

    const concurrent = await browser.newContext();
    await concurrent.route("https://open.er-api.com/**", (route) => route.abort());
    const contenders = await Promise.all([concurrent.newPage(), concurrent.newPage()]);
    for (const contender of contenders) {
      await contender.goto(base);
      await contender.locator("#auth-register").click();
      await contender.locator("#auth-name").fill("Владелец");
      await contender.locator("#auth-username").fill("shared-login");
      await contender.locator("#auth-password").fill(password);
      await contender.locator("#auth-confirm").fill(password);
    }
    await Promise.all(contenders.map((contender) => contender.locator("#auth-submit").click()));
    await Promise.all(contenders.map((contender) => contender.waitForFunction(() => !document.getElementById("app-shell").hidden || document.getElementById("auth-error").textContent.includes("занят"))));
    assert.equal(await contenders[0].evaluate((key) => JSON.parse(localStorage.getItem(key)).users.length, registryKey), 1);
    assert.equal((await Promise.all(contenders.map((contender) => contender.locator("#app-shell").isVisible()))).filter(Boolean).length, 1);
    await concurrent.close();
    ok("Одновременная регистрация одного логина в двух вкладках создаёт один аккаунт");
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, "auth-results.json"), JSON.stringify({ date: new Date().toISOString(), results }, null, 2));
  } finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
