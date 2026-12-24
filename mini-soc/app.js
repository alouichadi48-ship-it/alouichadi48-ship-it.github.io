const $ = id => document.getElementById(id);
const demo = document.querySelector('meta[name=mode]').content === "demo";
let alertes = [], regles = {}, ouverte = null;

const el = (nom, texte, classe) => {
  const e = document.createElement(nom);
  if (texte != null) e.textContent = texte;
  if (classe) e.className = classe;
  return e;
};
const gravite = n => n >= 10 ? ["Haute", "haute"] : n >= 7 ? ["Moyenne", "moyenne"] : ["Faible", "faible"];
const maintenant = () => demo && alertes.length ? new Date(alertes[0].heure).getTime() + 60000 : Date.now();
const date = h => new Date(h).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const titre = a => regles[a.regle]?.nom ?? a.titre;

function lignes(zone, liste, vide) {
  zone.replaceChildren(...liste.map(a => {
    const li = el("li"), b = el("button"), [g, c] = gravite(a.niveau);
    b.type = "button";
    b.append(el("span", g, c), el("b", titre(a)), el("span", a.incident ? a.statut : "", a.statut), el("span", date(a.heure), "quand"));
    b.onclick = () => ouvrir(a);
    li.append(b);
    return li;
  }));
  if (!liste.length) zone.append(el("li", vide, "vide"));
}

function accueil(serveur) {
  const jour = alertes.filter(a => maintenant() - new Date(a.heure) < 864e5);
  const incidents = alertes.filter(a => a.incident), reste = incidents.filter(a => a.statut !== "résolu");
  $("phrase").textContent = !reste.length ? "Tout est calme." : reste.length === 1 ? "Un incident à traiter." : `${reste.length} incidents à traiter.`;
  $("serveur").textContent = !serveur ? "Non relié" : `${serveur.nom}, ${serveur.actif ? "connecté" : "déconnecté"}`;
  $("voyant").className = serveur?.actif ? "ok" : "non";
  $("lien").textContent = demo ? "Données enregistrées" : serveur?.actif ? "Surveillance active" : "Serveur non relié";
  document.body.classList.toggle("calme", !reste.length);
  $("total").textContent = jour.length;
  $("resolus").textContent = `${incidents.length - reste.length} sur ${incidents.length}`;
  const h = Array.from({ length: 24 }, () => ({ n: 0, fort: false }));
  for (const a of jour) {
    const c = h[23 - Math.min(23, Math.max(0, Math.floor((maintenant() - new Date(a.heure)) / 36e5)))];
    c.n++; c.fort ||= a.niveau >= 10;
  }
  const max = Math.max(1, ...h.map(x => x.n));
  $("barres").replaceChildren(...h.map((x, i) => {
    const b = el("i", null, x.fort ? "fort" : "");
    b.style.height = `${x.n / max * 100}%`;
    b.title = `${x.n} alerte${x.n > 1 ? "s" : ""}, il y a ${23 - i} h`;
    return b;
  }));
  $("barres").setAttribute("aria-label", `${jour.length} alertes en 24 heures, en orange les heures avec une alerte haute`);
  lignes($("a-traiter"), reste, "Aucun incident à traiter.");
}

function filtrer() {
  const q = $("recherche").value.trim().toLowerCase(), t = $("type").value, s = $("statut").value;
  const l = alertes.filter(a => (t === "tout" || a.incident) && (!s || (a.incident && a.statut === s)) &&
    (!q || [titre(a), a.titre, a.source, a.journal, a.regle].join(" ").toLowerCase().includes(q)));
  $("compte").textContent = `${l.length} alerte${l.length > 1 ? "s" : ""}`;
  lignes($("toutes"), l, "Aucune alerte ne correspond.");
}

function ouvrir(a) {
  ouverte = a;
  const r = regles[a.regle];
  $("f-meta").textContent = `${date(a.heure)} · gravité ${gravite(a.niveau)[0].toLowerCase()} · règle ${a.regle}${a.source ? " · depuis " + a.source : ""}`;
  $("f-titre").textContent = titre(a);
  $("f-detail").textContent = r ? r.detecte : "Alerte d'information de Wazuh.";
  for (const id of ["f-risque", "f-actions"]) { $(id).hidden = !r; $(id).previousElementSibling.hidden = !r; }
  $("f-risque").textContent = r?.risque ?? "";
  $("f-actions").replaceChildren(...(r?.actions ?? []).map(x => el("li", x)));
  $("f-journal").textContent = a.journal || a.origine;
  $("suivi").hidden = !a.incident;
  $("f-statut").value = a.statut;
  $("f-note").value = a.note;
  $("f-ok").textContent = "";
  $("fiche").showModal();
}

$("suivi").onsubmit = async e => {
  e.preventDefault();
  const a = ouverte, statut = $("f-statut").value, note = $("f-note").value;
  if (!demo) {
    const r = await fetch("api/suivi", { method: "POST", headers: { "Content-Type": "application/json", "X-Mini-SOC": "1" }, body: JSON.stringify({ id: a.id, statut, note }) }).catch(() => null);
    if (!r?.ok) { $("f-ok").textContent = "Enregistrement impossible, réessaie."; return; }
  }
  Object.assign(a, { statut, note });
  $("f-ok").textContent = demo ? "Enregistré pour cette visite" : "Enregistré";
  accueil(dernier); filtrer();
};

let dernier = null;
async function charger() {
  try {
    const r = await fetch(demo ? "demo.json" : "api/donnees");
    const d = await r.json();
    if (!r.ok) throw new Error(d.erreur);
    alertes = d.alertes; dernier = d.serveur;
    $("erreur").hidden = true;
    accueil(dernier); filtrer();
  } catch (e) {
    $("erreur").textContent = `${e.message || "Connexion impossible"}. Nouvel essai dans 10 secondes.`;
    $("erreur").hidden = false;
    $("voyant").className = "non"; $("lien").textContent = "Connexion perdue";
  }
}

function page() {
  const p = ["accueil", "alertes", "regles"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "accueil";
  for (const s of document.querySelectorAll("main > section")) s.hidden = s.id !== p;
  for (const a of document.querySelectorAll("nav a")) a.toggleAttribute("aria-current", a.hash === "#" + p);
  scrollTo(0, 0);
}

(async () => {
  $("demo").hidden = !demo;
  document.querySelector(".filtres").onsubmit = e => e.preventDefault();
  for (const id of ["recherche", "type", "statut"]) $(id).oninput = filtrer;
  addEventListener("hashchange", page); page();
  regles = await (await fetch("regles.json")).json();
  $("liste-regles").append(...Object.entries(regles).map(([id, r]) => {
    const a = el("article"), g = el("div"), d = el("div"), o = el("ol");
    g.append(el("h2", r.nom), el("p", `Règle ${id}`, "meta"));
    o.append(...r.actions.map(x => el("li", x)));
    d.append(el("p", r.detecte), el("p", r.risque), o);
    a.append(g, d);
    return a;
  }));
  await charger();
  if (!demo) setInterval(() => { if (!$("fiche").open) charger(); }, 10000);
})();
