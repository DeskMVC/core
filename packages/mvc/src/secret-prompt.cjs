const { ipcRenderer } = require("electron");

window.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  const input = document.querySelector("#secret");
  const global = document.querySelector("#global");
  const save = document.querySelector('button[type="submit"]');
  const cancel = document.querySelector('button[type="button"]');
  const error = document.querySelector('[role="alert"]');
  document.querySelector("bdi").textContent = new URLSearchParams(location.search).get("key");

  cancel.addEventListener("click", () => window.close());
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !cancel.disabled) window.close();
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (save.disabled) return;
    error.textContent = "";
    input.disabled = global.disabled = save.disabled = cancel.disabled = true;
    const saved = await ipcRenderer.invoke("desk-mvc:save-secret", input.value, global.checked).catch(() => false);
    if (saved) return;
    error.textContent = "Could not save the secret to the system keychain.";
    input.disabled = global.disabled = save.disabled = cancel.disabled = false;
    input.focus();
  });
});
