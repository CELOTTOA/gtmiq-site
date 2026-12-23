// Il segno dell'evidenziatore e la salita si disegnano quando entrano nello schermo.
// Senza JavaScript, o con le animazioni ridotte, la pagina mostra subito lo stato finale.
(() => {
  const root = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const marks = document.querySelectorAll("[data-ink], .path__line, .tally");
  root.classList.add("motion");
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      seen.unobserve(entry.target);
    }
  }, { threshold: 0.35 });
  marks.forEach((mark) => seen.observe(mark));
})();
// Il menu compatto si chiude dopo la scelta.
document.querySelectorAll(".menu nav a").forEach((link) => {
  link.addEventListener("click", () => link.closest("details").removeAttribute("open"));
});
