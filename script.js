const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* Apparition des blocs */
const io = new IntersectionObserver((list) => {
  let n = 0;
  for (const e of list) if (e.isIntersecting) {
    e.target.style.setProperty("--d", n++ * 0.08 + "s");
    e.target.classList.add("in");
    io.unobserve(e.target);
  }
}, { rootMargin: "0px 0px -8% 0px" });
$$(".rv").forEach((el) => io.observe(el));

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
