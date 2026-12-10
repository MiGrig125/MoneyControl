"use strict";
(() => {
  const key = MCAuth.storageKey("moneycontrol.profile.v1");
  const defaults = { name: MCAuth.userName, motto: "", color: "sage", motion: true, avatar: "" };
  const validAvatar = (s) => typeof s === "string" && s.length <= 180000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s);
  let profile = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && typeof saved === "object")
      profile = {
        name: typeof saved.name === "string" ? saved.name.slice(0, 50) : "",
        motto: typeof saved.motto === "string" ? saved.motto.slice(0, 100) : "",
        color: ["sage", "sand", "slate"].includes(saved.color)
          ? saved.color
          : "sage",
        motion: saved.motion !== false,
        avatar: validAvatar(saved.avatar) ? saved.avatar : "",
      };
  } catch (e) {}
  const form = document.getElementById("profile-form");
  const status = document.getElementById("profile-status");
  const input = document.getElementById("avatar-file");
  const upload = document.getElementById("upload-avatar");
  const remove = document.getElementById("remove-avatar");
  const avatarStatus = document.getElementById("avatar-status");
  let pendingAvatar = profile.avatar;
  let generation = 0;
  const preview = () => {
    const image = document.getElementById("avatar-preview-image");
    image.hidden = !pendingAvatar;
    if (pendingAvatar) image.src = pendingAvatar;
    else image.removeAttribute("src");
    document.querySelector("[data-avatar-placeholder]").hidden = !!pendingAvatar;
    remove.disabled = !pendingAvatar;
    upload.querySelector("span").nextSibling.textContent = pendingAvatar ? " Заменить фото" : " Добавить фото";
  };
  const apply = () => {
    document
      .querySelectorAll("[data-profile-name]")
      .forEach((el) => (el.textContent = profile.name || "Мой профиль"));
    const initials =
      profile.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => Array.from(s)[0] || "")
        .join("")
        .toLocaleUpperCase("ru") || "Я";
    document
      .querySelectorAll("[data-profile-initial]")
      .forEach((el) => {
        el.replaceChildren();
        if (profile.avatar) {
          const image = document.createElement("img");
          image.src = profile.avatar;
          image.alt = "";
          el.append(image);
        } else el.textContent = initials;
      });
    document.getElementById("profile-caption").textContent =
      profile.motto || "Личный финансовый маршрут";
    document.body.dataset.avatar = profile.color;
    document.body.classList.toggle("motion-off", !profile.motion);
    document.getElementById("account-transactions").textContent =
      MC.state.transactions.length;
    document.getElementById("account-goals").textContent = (
      MC.state.goals || []
    ).length;
  };
  document.getElementById("profile-name").value = profile.name;
  document.getElementById("profile-motto").value = profile.motto;
  form.querySelector('[value="' + profile.color + '"]').checked = true;
  document.getElementById("profile-motion").checked = profile.motion;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("profile-name").value.trim();
    if (!name) {
      document.getElementById("profile-name").setCustomValidity("Введите имя");
      document.getElementById("profile-name").reportValidity();
      return;
    }
    profile = {
      name,
      motto: document.getElementById("profile-motto").value.trim(),
      color: form.querySelector('[name="avatar-color"]:checked').value,
      motion: document.getElementById("profile-motion").checked,
      avatar: pendingAvatar,
    };
    apply();
    try {
      if (profileConflict) throw Error("conflict");
      localStorage.setItem(key, JSON.stringify(profile));
      avatarStatus.textContent = "";
      document.getElementById("profile-status").textContent =
        "Изменения сохранены";
      MC.toast("Профиль обновлён");
    } catch (e) {
      document.getElementById("profile-status").textContent =
        profileConflict ? "Профиль изменён в другой вкладке. Обновите страницу перед сохранением." : "Не удалось сохранить. Изменения действуют до закрытия страницы.";
    }
  });
  let profileConflict = false;
  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) {
      profileConflict = true;
      status.textContent = "Профиль изменён в другой вкладке. Обновите страницу перед сохранением.";
    }
  });
  upload.addEventListener("click", () => input.click());
  remove.addEventListener("click", () => {
    generation++;
    form.querySelector('[type="submit"]').disabled = false;
    pendingAvatar = "";
    input.value = "";
    preview();
    avatarStatus.textContent = "Фото будет удалено после сохранения профиля.";
  });
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    const request = ++generation;
    let image;
    try {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw Error("Выберите фотографию JPG, PNG или WebP.");
      if (file.size > 5 * 1024 * 1024) throw Error("Файл больше 5 МБ. Выберите фото меньшего размера.");
      avatarStatus.textContent = "Обрабатываем фото…";
      form.querySelector('[type="submit"]').disabled = true;
      image = await createImageBitmap(file);
      if (image.width * image.height > 40000000 || image.width > 12000 || image.height > 12000) throw Error("Изображение слишком большое. Уменьшите его до 40 мегапикселей и 12 000 пикселей по стороне.");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 256, 256);
      const size = Math.min(image.width, image.height);
      ctx.drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 256, 256);
      const data = canvas.toDataURL("image/jpeg", 0.86);
      if (!validAvatar(data)) throw Error("Не удалось подготовить фото. Попробуйте другое изображение.");
      if (request !== generation) return;
      pendingAvatar = data;
      preview();
      avatarStatus.textContent = "Предпросмотр готов. Нажмите «Сохранить профиль», чтобы применить фото.";
    } catch (e) {
      if (request === generation) avatarStatus.textContent = e.message.startsWith("Выберите") || e.message.startsWith("Файл") || e.message.startsWith("Изображение") ? e.message : "Не удалось прочитать изображение. Выберите другое фото JPG, PNG или WebP.";
    } finally {
      image?.close();
      if (request === generation) form.querySelector('[type="submit"]').disabled = false;
    }
  });
  document.getElementById("profile-name").addEventListener("input", (e) => {
    e.target.setCustomValidity("");
    document.getElementById("profile-status").textContent = "";
  });
  window.addEventListener("hashchange", apply);
  const render = MC.render;
  MC.render = function () {
    render.call(this);
    apply();
  };
  apply();
  preview();
})();
