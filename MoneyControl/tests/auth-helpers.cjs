"use strict";
const password = "Local-Test-Password-42";
async function register(page, username = "release-user", name = "Тестовый пользователь") {
  await page.locator("#auth-register").click();
  await page.locator("#auth-name").fill(name);
  await page.locator("#auth-username").fill(username);
  await page.locator("#auth-password").fill(password);
  await page.locator("#auth-confirm").fill(password);
  await page.locator("#auth-submit").click();
  await page.locator("#app-shell").waitFor({ state: "visible" });
}
async function login(page, username = "release-user", secret = password) {
  await page.locator("#auth-login").click();
  await page.locator("#auth-username").fill(username);
  await page.locator("#auth-password").fill(secret);
  await page.locator("#auth-submit").click();
  await page.locator("#app-shell").waitFor({ state: "visible" });
}
module.exports = { register, login, password };
