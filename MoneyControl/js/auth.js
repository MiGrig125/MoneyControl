"use strict";
// This is a browser-local account gate, not a server security boundary.
(() => {
  const registryKey = "moneycontrol.accounts.v1";
  const sessionKey = "moneycontrol.session.v1";
  const iterations = 600000;
  const legacyKeys = ["moneycontrol.v1", "moneycontrol.profile.v1", "moneycontrol.rates.v1", "moneycontrol.auto-rates.v1"];
  const scripts = ["icons", "transactions", "analytics", "budget", "tips", "features", "rates", "currency", "excel", "reliability", "app", "navigation", "profile"];
  const byId = (id) => document.getElementById(id);
  const form = byId("auth-form");
  let registering = false;
  let busy = false;
  let activeUser = null;
  let fatalError = "";
  const scopedKey = (id, key) => `moneycontrol.user.${id}.${key}`;
  const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const unhex = (value) => Uint8Array.from(value.match(/../g), (byte) => parseInt(byte, 16));

  function readAccounts() {
    const raw = localStorage.getItem(registryKey);
    if (raw === null) return { version: 1, users: [] };
    let data;
    try { data = JSON.parse(raw); } catch (_) { /* Report without replacing the damaged record. */ }
    if (!data || data.version !== 1 || !Array.isArray(data.users) || data.users.length > 1000 ||
      data.users.some((user) => !user || !/^[a-f0-9]{32}$/.test(user.id) ||
        typeof user.username !== "string" || !/^[a-z0-9._-]{3,40}$/.test(user.username) ||
        typeof user.name !== "string" || !user.name.trim() || user.name.length > 50 ||
        !/^[a-f0-9]{32}$/.test(user.salt) || !/^[a-f0-9]{64}$/.test(user.hash) || user.iterations !== iterations) ||
      new Set(data.users.map((user) => user.id)).size !== data.users.length ||
      new Set(data.users.map((user) => user.username)).size !== data.users.length) {
      throw Error("Запись аккаунтов повреждена. Исходные данные сохранены. Восстановите хранилище из копии; не очищайте его без сохранения данных.");
    }
    return data;
  }

  async function passwordHash(password, salt) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unhex(salt), iterations }, key, 256)));
  }

  function setBusy(value) {
    busy = value;
    form.setAttribute("aria-busy", String(value));
    form.querySelectorAll("input, button").forEach((el) => { el.disabled = value; });
    byId("auth-name").disabled = value || !registering;
    byId("auth-confirm").disabled = value || !registering;
    byId("auth-login").disabled = value;
    byId("auth-register").disabled = value;
  }

  function changeMode(value) {
    if (busy) return;
    registering = value;
    byId("auth-title").textContent = value ? "Создайте свой аккаунт" : "Вход в аккаунт";
    byId("auth-description").textContent = value ? "Отдельное пространство для ваших финансов в этом браузере." : "Войдите, чтобы продолжить работу со своими финансами.";
    byId("auth-submit").textContent = value ? "Зарегистрироваться" : "Войти";
    byId("auth-login").setAttribute("aria-pressed", String(!value));
    byId("auth-register").setAttribute("aria-pressed", String(value));
    byId("auth-name-label").hidden = !value;
    byId("auth-confirm-label").hidden = !value;
    byId("auth-password").autocomplete = value ? "new-password" : "current-password";
    byId("auth-password").value = "";
    byId("auth-confirm").value = "";
    byId("auth-error").textContent = fatalError;
    byId("auth-status").textContent = "";
    byId("auth-migration").hidden = true;
    try {
      byId("auth-migration").hidden = !value || readAccounts().users.length !== 0 || !legacyKeys.some((key) => localStorage.getItem(key) !== null);
    } catch (error) { byId("auth-error").textContent = error.message; }
    setBusy(false);
    if (fatalError) byId("auth-submit").disabled = true;
    document.title = (value ? "Регистрация" : "Вход") + " · MoneyControl";
  }

  function logout() {
    // Hide private content immediately, including any modal in the top layer.
    byId("app-shell").hidden = true;
    byId("app-shell").inert = true;
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    try { sessionStorage.removeItem(sessionKey); } catch (_) {}
    location.reload();
  }

  async function openAccount(user) {
    // Confirm the account still exists after asynchronous password verification.
    const latest = readAccounts().users.find((entry) => entry.id === user.id);
    if (!latest || latest.hash !== user.hash || latest.salt !== user.salt) throw Error("Аккаунт изменился. Войдите ещё раз.");
    sessionStorage.setItem(sessionKey, JSON.stringify({ userId: user.id }));
    activeUser = user;
    window.MCAuth = Object.freeze({ userId: user.id, userName: user.name, storageKey: (key) => scopedKey(user.id, key) });
    for (const name of scripts) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `js/${name}.js`;
        script.onload = resolve;
        script.onerror = () => reject(Error("Не удалось загрузить приложение. Обновите страницу и попробуйте снова."));
        document.body.append(script);
      });
    }
    byId("account-login").textContent = "Логин: " + user.username;
    byId("auth-logout").addEventListener("click", logout);
    form.reset();
    byId("auth-screen").hidden = true;
    byId("app-shell").hidden = false;
    byId("app-shell").inert = false;
    // Charts initialized while hidden need their final layout dimensions.
    MC.render();
    byId("main-content").focus({ preventScroll: true });
  }

  async function register(username, name, password) {
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(password, salt);
    const user = { id: hex(crypto.getRandomValues(new Uint8Array(16))), username, name, salt, hash, iterations };
    const commit = () => {
      // Read again after hashing and while holding the cross-tab registration lock.
      const registry = readAccounts();
      if (registry.users.some((entry) => entry.username === username)) throw Error("Этот логин уже занят. Выберите другой или войдите.");
      if (registry.users.length >= 1000) throw Error("Достигнут лимит локальных аккаунтов.");
      const migrate = registry.users.length === 0;
      const copied = [];
      try {
        if (migrate) {
          for (const key of legacyKeys) {
            const raw = localStorage.getItem(key);
            if (raw !== null) {
              const target = scopedKey(user.id, key);
              localStorage.setItem(target, raw);
              copied.push(target);
            }
          }
        }
        registry.users.push(user);
        localStorage.setItem(registryKey, JSON.stringify(registry));
      } catch (error) {
        // A quota error must leave all legacy records untouched and no partial account.
        for (const key of copied) { try { localStorage.removeItem(key); } catch (_) {} }
        throw error;
      }
      if (migrate) {
        for (const key of legacyKeys) { try { localStorage.removeItem(key); } catch (_) {} }
      }
      return user;
    };
    return navigator.locks ? navigator.locks.request("moneycontrol-register", commit) : commit();
  }

  byId("auth-login").addEventListener("click", () => changeMode(false));
  byId("auth-register").addEventListener("click", () => changeMode(true));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy || fatalError) return;
    byId("auth-error").textContent = "";
    const username = byId("auth-username").value.trim().toLowerCase();
    const password = byId("auth-password").value;
    const name = byId("auth-name").value.trim();
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      byId("auth-error").textContent = "Логин: от 3 до 40 латинских букв, цифр, точек, дефисов или знаков подчёркивания.";
      byId("auth-username").focus();
      return;
    }
    if (registering && (!name || password !== byId("auth-confirm").value)) {
      byId("auth-error").textContent = !name ? "Введите имя." : "Пароли не совпадают.";
      byId(!name ? "auth-name" : "auth-confirm").focus();
      return;
    }
    setBusy(true);
    byId("auth-status").textContent = registering ? "Создаём аккаунт…" : "Проверяем пароль…";
    try {
      let user;
      if (registering) user = await register(username, name, password);
      else {
        user = readAccounts().users.find((entry) => entry.username === username);
        // Use the same expensive derivation for unknown usernames.
        const hash = await passwordHash(password, user?.salt || "00000000000000000000000000000000");
        if (!user || hash !== user.hash) throw Error("Неверный логин или пароль.");
      }
      await openAccount(user);
    } catch (error) {
      byId("auth-error").textContent = error.name === "QuotaExceededError"
        ? "Недостаточно места в браузере. Освободите место и попробуйте снова."
        : error.name === "SecurityError" ? "Браузер запретил хранение. Разрешите данные сайта для регистрации и входа." : error.message;
      byId("auth-password").value = "";
      byId("auth-confirm").value = "";
      // After a partial script load, require a fresh document before trying again.
      if (activeUser) {
        fatalError = "Не удалось запустить приложение. Обновите страницу и попробуйте снова.";
        byId("auth-error").textContent = fatalError;
      }
    } finally {
      byId("auth-status").textContent = "";
      setBusy(false);
      if (fatalError) byId("auth-submit").disabled = true;
    }
  });

  window.addEventListener("storage", () => {
    if (!activeUser) return;
    try {
      const user = readAccounts().users.find((entry) => entry.id === activeUser.id);
      if (!user || user.hash !== activeUser.hash || user.salt !== activeUser.salt) logout();
    } catch (_) { logout(); }
  });
  // BFCache must not restore private content after logout in this tab.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });

  async function init() {
    changeMode(false);
    try {
      if (!window.crypto?.subtle) throw Error("Для входа нужен современный браузер и HTTPS либо локальный адрес http://127.0.0.1:4173.");
      const probe = "moneycontrol.storage-check." + hex(crypto.getRandomValues(new Uint8Array(8)));
      for (const storage of [localStorage, sessionStorage]) {
        storage.setItem(probe, "1");
        storage.removeItem(probe);
      }
      const registry = readAccounts();
      let session;
      try { session = JSON.parse(sessionStorage.getItem(sessionKey)); } catch (_) { /* Invalid sessions require a fresh login. */ }
      const user = registry.users.find((entry) => entry.id === session?.userId);
      if (user) {
        setBusy(true);
        byId("auth-status").textContent = "Открываем аккаунт…";
        await openAccount(user);
        setBusy(false);
      } else sessionStorage.removeItem(sessionKey);
    } catch (error) {
      fatalError = error.name === "SecurityError" || error.name === "QuotaExceededError"
        ? "Браузер не разрешил локальное хранение. Разрешите данные сайта и обновите страницу для регистрации и входа."
        : error.message;
      setBusy(false);
      byId("auth-status").textContent = "";
      byId("auth-error").textContent = fatalError;
      byId("auth-submit").disabled = true;
    }
  }
  init();
})();
