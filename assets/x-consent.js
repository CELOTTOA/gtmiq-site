// Il pixel resta nel template inerte finché la persona non accetta.
(() => {
  const key = "gtmiq.x-consent.v2";
  const template = document.getElementById("x-pixel");
  const options = document.getElementById("x-options");
  const banner = document.getElementById("x-banner");
  const params = new URLSearchParams(location.search);
  const valid = value => typeof value === "string" && /^[A-Za-z0-9._~-]{1,256}$/.test(value);
  const incoming = params.get("twclid");
  const fromX = valid(incoming) || params.get("utm_source") === "x";
  const clickKey = "gtmiq.x-click";
  let active = false;

  function orderLinks(allowed) {
    let click = allowed && valid(incoming) ? incoming : "";
    try {
      if (!allowed) sessionStorage.removeItem(clickKey);
      else if (click) sessionStorage.setItem(clickKey, click);
      else if (fromX || incoming !== null) sessionStorage.removeItem(clickKey);
      else click = sessionStorage.getItem(clickKey);
    } catch {
      // La pagina corrente funziona anche senza memoria persistente.
    }
    for (const link of document.querySelectorAll('a[href^="https://www.laboros.it/gtmiq/abbonamento.php?"]')) {
      // Il frammento non viene trasmesso nella GET né nei log del server.
      link.hash = allowed && valid(click) ? "gtmiq-x=" + click : "";
    }
  }

  function readChoice() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved?.until > Date.now() && typeof saved.allowed === "boolean") {
        return saved.allowed;
      }
    } catch {
      // Archiviazione non disponibile o preferenza non valida.
    }
    return null;
  }

  function enable() {
    if (active) return;
    active = true;
    const script = document.createElement("script");
    script.textContent = template.content.querySelector("script").textContent;
    template.replaceWith(script);
  }

  function choose(allowed) {
    try {
      const until = Date.now() + 180 * 86400000;
      localStorage.setItem(key, JSON.stringify({ allowed, until }));
    } catch {
      // Se il browser blocca la memoria, la scelta vale solo per questa pagina.
    }
    applyChoice(allowed);
  }

  function applyChoice(allowed) {
    orderLinks(allowed);
    if (banner) banner.hidden = !fromX || allowed !== null;
    if (options) {
      document.getElementById("x-on").hidden = !allowed;
      document.getElementById("x-off").hidden = !!allowed;
    }
    if (allowed) enable();
    else if (active) location.reload();
  }

  if (options || banner) {
    document.getElementById("x-accept").addEventListener("click", () => choose(true));
    document.getElementById("x-decline").addEventListener("click", () => choose(false));
    if (options) options.hidden = false;
  }

  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) applyChoice(readChoice());
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) applyChoice(readChoice());
  });
  applyChoice(readChoice());
})();
