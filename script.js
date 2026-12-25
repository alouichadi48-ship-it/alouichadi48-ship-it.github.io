const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* Compteur : de zéro à la valeur mesurée */
function compter(el) {
  if (!el || calm) return;
  const fin = +el.dataset.compte, debut = performance.now();
  const pas = (t) => {
    const k = Math.min(1, Math.max(0, (t - debut - 250) / 1300));
    el.textContent = Math.round(k * fin);
    if (k < 1) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

/* Apparition des blocs */
const io = new IntersectionObserver((list) => {
  let n = 0;
  for (const e of list) if (e.isIntersecting) {
    e.target.style.setProperty("--d", n++ * 0.08 + "s");
    e.target.classList.add("in");
    compter(e.target.querySelector("[data-compte]"));
    io.unobserve(e.target);
  }
}, { rootMargin: "0px 0px -8% 0px" });
$$(".rv, .play").forEach((el) => io.observe(el));

/* Effets liés au défilement */
const cards = $$(".card"), line = $(".line"), slide = $(".slide p"), top_ = $(".top");
let last = 0, wait = false;
function onScroll() {
  wait = false;
  const y = scrollY, h = innerHeight;
  top_.classList.toggle("solid", y > 40);
  top_.classList.toggle("up", y > last && y > 300);
  last = y;
  if (calm) return;
  const l = line.getBoundingClientRect();
  line.style.setProperty("--p", Math.min(1, Math.max(0, (h * 0.7 - l.top) / l.height)));
  const s = slide.parentElement.getBoundingClientRect();
  const k = Math.min(1, Math.max(0, (h - s.top) / (h + s.height)));
  slide.style.transform = `translateX(${-k * (slide.offsetWidth - innerWidth)}px)`;
  const stacked = getComputedStyle(cards[0]).position === "sticky";
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next || !stacked) { card.style.transform = ""; return; }
    const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
    const covered = Math.min(1, Math.max(0, 1 - gap / card.offsetHeight));
    card.style.transform = `scale(${1 - covered * 0.06})`;
  });
}
const ask = () => { if (!wait) { wait = true; requestAnimationFrame(onScroll); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
onScroll();

/* Inclinaison des certificats sous la souris */
if (!calm && matchMedia("(hover: hover)").matches) {
  $$(".certs a").forEach((a) => {
    const img = a.querySelector("img");
    a.addEventListener("pointermove", (e) => {
      const r = a.getBoundingClientRect();
      img.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 16 + "deg");
      img.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 12 + "deg");
    });
    a.addEventListener("pointerleave", () => {
      img.style.setProperty("--ry", "0deg");
      img.style.setProperty("--rx", "0deg");
    });
  });
}

/* Le nom réagit à la souris : les lettres proches s'affinent */
if (!calm && matchMedia("(hover: hover)").matches) {
  const nom = $("h1"), lettres = $$("h1 i");
  nom.addEventListener("pointermove", (e) => {
    for (const l of lettres) {
      const r = l.getBoundingClientRect();
      const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
      l.style.setProperty("--g", Math.round(800 - 500 * Math.max(0, 1 - d / 190)));
    }
  });
  nom.addEventListener("pointerleave", () => lettres.forEach((l) => l.style.removeProperty("--g")));
}

/* Fiches de projet */
$$("[data-fiche]").forEach((b) => b.addEventListener("click", () => {
  const f = document.getElementById(b.dataset.fiche);
  f.showModal();
  f.scrollTop = 0;
}));
$$(".fiche").forEach((f) => f.addEventListener("click", (e) => {
  if (e.target.closest(".fermer")) return f.close();
  const r = f.getBoundingClientRect();
  if (e.target === f && e.clientX < r.left) f.close();
}));

/* Au clavier, une carte recouverte par la suivante revient à l'écran */
cards.forEach((card, i) => card.addEventListener("focusin", (e) => {
  const next = cards[i + 1];
  if (next && e.target.matches(":focus-visible") && next.getBoundingClientRect().top < e.target.getBoundingClientRect().bottom) {
    scrollTo({ top: $(".stack").getBoundingClientRect().top + scrollY + cards.slice(0, i).reduce((h, c) => h + c.offsetHeight + 34, 0) - 90 });
  }
}));
