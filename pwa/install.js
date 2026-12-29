if ("serviceWorker" in navigator && window.isSecureContext) {
  let promptEvent;
  const standalone = matchMedia("(display-mode: standalone)");
  const install = document.querySelector("#install-app");
  const tips = document.querySelector("#install-help");
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event;
    if (!standalone.matches) install.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    install.hidden = true;
    tips.close();
    promptEvent = null;
  });
  install.onclick = async () => {
    if (!promptEvent) {
      tips.showModal();
      return;
    }
    const next = promptEvent;
    promptEvent = null;
    await next.prompt();
    if ((await next.userChoice).outcome === "accepted") install.hidden = true;
  };
  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      if (!standalone.matches && !navigator.standalone) install.hidden = false;
    })
    .catch((error) => console.warn("Offline play unavailable", error));
}
