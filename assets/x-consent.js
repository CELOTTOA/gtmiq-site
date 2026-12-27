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
      link.hash = !allowed ? "" : valid(click) ? "gtmiq-x=" + click : "gtmiq-consent=1";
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

  // Il documento isolato non conosce sessione Stripe, dati di contatto o codice di licenza.
  function receiveConversion() {
    const source = "https://www.laboros.it";
    if (window.parent === window) return;
    function receive(event) {
      if (event.origin !== source || event.source !== window.parent || active) return;
      const data = event.data;
      if (!data || !/^[a-f0-9]{64}$/.test(data.conversion_id)) return;
      const conversion_id = data.conversion_id;
      const checkout = data.event === "checkout";
      if (!checkout && !(data.event === "purchase" && ["EUR", "USD"].includes(data.currency)
        && Number.isSafeInteger(data.cents) && data.cents > 0
        && ["gtmiq_month", "gtmiq_year"].includes(data.plan))) return;
      window.removeEventListener("message", receive);
      enable();
      if (checkout) {
        twq('event', 'tw-rof6l-rok1n', { conversion_id });
      } else {
        const value = data.cents / 100;
        twq('event', 'tw-rof6l-rok1l', {
          value, currency: data.currency, conversion_id,
          contents: [{
            content_type: "product",
            content_id: data.plan,
            content_name: data.plan === "gtmiq_month" ? "GTM.IQ Monthly" : "GTM.IQ Yearly",
            content_price: value,
            num_items: 1
          }]
        });
      }
      // Lascia al pixel asincrono il tempo di svuotare la coda prima del redirect.
      if (checkout) {
        const loaded = () => window.parent.postMessage("gtmiq-x-processed", source);
        if (typeof twq.exe === "function") loaded();
        else document.querySelector('script[src$="/uwt.js"]')?.addEventListener("load", loaded, { once: true });
      }
    }
    window.addEventListener("message", receive);
  }

  if (document.documentElement.hasAttribute("data-x-events")) {
    receiveConversion();
    return;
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
