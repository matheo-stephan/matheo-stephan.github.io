"use strict";

/* =====================================================================
   1. Moteur de recherche : TF-IDF et similarité cosinus, sans dépendance
   ===================================================================== */
const Moteur = (() => {
  const VIDES = new Set(("a ai aie as au aux avec avez avoir c ce ces cet cette ci comme comment d dans de des deja dis donc du elle en encore es est et etait etais ete etes etre eu fait fais faire " +
    "il ils j je l la le les leur lors lui m ma mais me meme mes moi mon n ne nos notre nous on ou par parce pas plus peux peut pour pourquoi pourrais qu quand que quel quelle quelles quels qui quoi " +
    "s sa sais se ses si son sont sur t ta te tes toi ton tous tout tres tu un une vers votre vous vos y parle parler parlez raconte explique donne montre quelque chose connais connaissez connaitre utilise utilises temps bien aussi point points stp svp plait " +
    "about an and any are can could did do does for from have how i in is it me my of or please tell that the this to was were what when where which who why will with would you your").split(" "));

  const normaliser = (s) => s.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`]/g, " ");

  /* Racine légère : pluriels, puis terminaisons courantes. */
  const racine = (m) => {
    if (m.length <= 3) return m;
    if (/eaux$/.test(m)) m = m.slice(0, -1);
    else if (/aux$/.test(m)) m = m.slice(0, -3) + "al";
    else m = m.replace(/[sx]$/, "");
    if (m.length > 5) m = m.replace(/(er|ez)$/, "");
    return m.length > 4 ? m.replace(/e+$/, "") : m;
  };
  const mots = (s) => normaliser(s).match(/c\+\+|c#|[a-z0-9]+/g) || [];

  /* Concepts : synonymes et anglais. Format "mot mot mot|expression exacte|..." */
  const parMot = new Map(), expressions = [];
  for (const [nom, def] of Object.entries(DATA.chat.concepts)) {
    const [seuls, ...groupes] = def.split("|");
    for (const m of mots(seuls)) { const r = racine(m); if (!parMot.has(r)) parMot.set(r, new Set()); parMot.get(r).add("~" + nom); }
    for (const g of groupes) expressions.push([mots(g).map(racine), "~" + nom]);
  }

  /* Texte -> Map(terme -> fréquence). Un mot relié à un concept compte à moitié, le concept compte plein. */
  function termes(texte) {
    const tf = new Map(), aj = (t, p) => tf.set(t, (tf.get(t) || 0) + p);
    const bruts = mots(texte), rac = bruts.map(racine), pris = new Set();
    for (const [suite, concept] of expressions)
      for (let i = 0; i + suite.length <= rac.length; i++)
        if (suite.every((x, k) => rac[i + k] === x)) { aj(concept, 1); suite.forEach((_, k) => pris.add(i + k)); }
    rac.forEach((r, i) => {
      if (/^parle[sz]?$/.test(bruts[i]) && /^(moi|nous)$/.test(bruts[i + 1])) return; // « parle-moi de » n'est pas une question de langue
      const c = parMot.get(r);
      if (pris.has(i)) { if (!VIDES.has(bruts[i])) aj(r, 0.4); return; }
      if (VIDES.has(bruts[i])) return;
      if (c) { c.forEach((n) => aj(n, 1)); aj(r, 0.5); } else aj(r, 1);
    });
    return tf;
  }

  /* Distance d'édition <= 1, pour rattraper une faute de frappe. */
  function presque(a, b) {
    if (a.slice(0, 2) !== b.slice(0, 2) || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return Math.max(a.length, b.length) - i - j <= 1;
  }

  /* docs : [{ id, textes: [..] }]. Chaque texte a son vecteur, le score d'un document est son meilleur texte. */
  function indexer(docs) {
    const df = new Map(), prep = docs.map((d) => ({ id: d.id, tfs: d.textes.map(termes) }));
    for (const d of prep) for (const t of new Set(d.tfs.flatMap((m) => [...m.keys()]))) df.set(t, (df.get(t) || 0) + 1);
    const N = docs.length, idf = (t) => Math.log((N + 1) / ((df.get(t) || 0) + 1)) + 1;
    const vecteur = (tf) => {
      const v = new Map(); let n = 0;
      for (const [t, f] of tf) { const w = (f < 1 ? f : 1 + Math.log(f)) * idf(t); v.set(t, w); n += w * w; }
      n = Math.sqrt(n) || 1; for (const [t, w] of v) v.set(t, w / n);
      return v;
    };
    const vocab = [...df.keys()].filter((t) => t[0] !== "~" && t.length >= 5);
    const index = prep.map((d) => ({ id: d.id, vecteurs: d.tfs.map(vecteur) }));
    const connu = (t) => df.has(t);
    /* Un mot inconnu garde son poids : il baisse le score, ce qui écarte les questions hors sujet. */
    const requete = (texte) => {
      const tf = termes(texte), out = new Map();
      for (const [t, f] of tf) {
        let u = t;
        if (!connu(t) && t[0] !== "~" && t.length >= 6 && !parMot.has(t)) u = vocab.find((v) => presque(v, t)) || t;
        if (!connu(u) && parMot.has(u)) continue; // déjà représenté par son concept
        out.set(u, (out.get(u) || 0) + f);
      }
      return vecteur(out);
    };
    const chercher = (q) => index.map((d) => ({ id: d.id, score: Math.max(...d.vecteurs.map((v) => cosinus(q, v))) })).sort((a, b) => b.score - a.score);
    return { index, vecteur, requete, chercher, connu };
  }
  function cosinus(a, b) { let s = 0; if (a.size > b.size) [a, b] = [b, a]; for (const [t, w] of a) s += w * (b.get(t) || 0); return s; }
  /* Poids de chaque mot de la question, pour montrer ce que le moteur a lu. */
  function analyser(question, index) {
    const v = index.requete(question), bruts = mots(question), rac = bruts.map(racine), vus = new Set();
    const originaux = question.match(/[cC]\+\+|[cC]#|[\p{L}\p{N}]+/gu) || [];
    return bruts.map((b, i) => {
      if (VIDES.has(b) || vus.has(rac[i])) return null; vus.add(rac[i]);
      const cles = [rac[i], ...(parMot.get(rac[i]) || [])];
      for (const [suite, c] of expressions) for (let k = 0; k + suite.length <= rac.length; k++) if (i >= k && i < k + suite.length && suite.every((x, j) => rac[k + j] === x)) cles.push(c);
      const poids = Math.sqrt(cles.reduce((s, c) => s + (v.get(c) || 0) ** 2, 0));
      return { mot: originaux.length === bruts.length ? originaux[i] : b, poids, connu: cles.some((c) => index.connu(c)) };
    }).filter(Boolean);
  }
  /* Nom lisible d'un terme de l'index : concept, ou premier mot des textes ayant cette racine. */
  const noms = new Map();
  for (const [c, def] of Object.entries(DATA.chat.concepts)) { const n = (def.split("|")[0].trim() ? def.split("|")[0].split(" ")[0] : def.split("|")[1]); noms.set("~" + c, n.length < 4 ? n.toUpperCase() : n); }
  const apprendre = (texte) => (texte.match(/[cC]\+\+|[cC]#|[\p{L}\p{N}]+/gu) || []).forEach((m) => { const r = racine(normaliser(m)); if (!noms.has(r)) noms.set(r, m); });
  const nommer = (t) => noms.get(t) || t;
  return { indexer, cosinus, termes, analyser, apprendre, nommer };
})();

const ELEMENTS = [...DATA.projets.map((p) => ({ ...p, type: "projet", ancre: "#projet-" + p.id, textes: [`${p.nom} ${p.texte} ${p.mots}`] })),
  ...DATA.parcours.filter((e) => e.type === "experience").map((e) => ({ ...e, ancre: "#parcours-" + e.id, textes: [`${e.titre} ${e.lieu} ${e.texte} ${e.mots}`] }))];
const parId = (liste, id) => liste.find((x) => x.id === id);

const indexReponses = Moteur.indexer(DATA.chat.reponses.map((r) => ({ id: r.id, textes: r.questions })));
const indexCarte = Moteur.indexer(ELEMENTS);
ELEMENTS.forEach((e) => e.textes.forEach(Moteur.apprendre));

/* Question -> réponse + 3 éléments les plus proches.
   Pour la carte, le vecteur de la question est complété par celui de la réponse trouvée
   (expansion de requête) : même « Es-tu disponible ? » a ainsi des voisins pertinents. */
function interroger(question) {
  const [top] = indexReponses.chercher(indexReponses.requete(question));
  if (!top || top.score < DATA.chat.seuil) return { reponse: null, score: top ? top.score : 0, voisins: [], vecteur: new Map() };
  const reponse = parId(DATA.chat.reponses, top.id);
  const q = new Map(indexCarte.requete(question));
  const r = indexCarte.requete([reponse.texte, ...(reponse.liste || [])].join(" "));
  for (const [t, w] of r) q.set(t, (q.get(t) || 0) + 0.5 * w);
  let n = 0; for (const w of q.values()) n += w * w;
  n = Math.sqrt(n) || 1; for (const [t, w] of q) q.set(t, w / n);
  return { reponse, score: top.score, voisins: indexCarte.chercher(q).slice(0, 3).filter((v) => v.score >= 0.02), vecteur: q };
}
/* ---------- Comparaison avec une offre d'emploi ----------
   On repère des termes dans le texte collé, puis on dit ce qui figure sur ce site et ce qui n'y figure pas. */
const Offre = (() => {
  const plat = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ");
  const trouve = (texte, motif) => new RegExp(`(^|[^a-z0-9])(${motif})(?![a-z0-9+#])`).test(texte);
  function comparer(brut) {
    const t = plat(brut), oui = DATA.offre.present.filter(([, m]) => trouve(t, m)), non = DATA.offre.absent.filter(([, m]) => trouve(t, m)).map(([n]) => n);
    const a = /(\d+)\s*(?:a\s*\d+\s*)?(?:\+\s*)?ans?\s+(?:minimum\s+)?(?:d\s*)?experience/.exec(t); if (a) non.push(`${a[1]} an${a[1] > 1 ? "s" : ""} d’expérience`);
    return { oui, non };
  }
  return { comparer };
})();
const pourcent = (s) => s.toFixed(2).replace(".", ",");

/* =====================================================================
   2. Interface
   ===================================================================== */
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const el = (balise, attrs = {}, ...enfants) => {
    const e = document.createElement(balise);
    for (const [k, v] of Object.entries(attrs)) k === "html" ? (e.innerHTML = v) : e.setAttribute(k, v);
    e.append(...enfants); return e;
  };
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const I = DATA.identite, mailto = "mailto:" + I.email;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let fige = false;
  const statique = () => fige || calme.matches;

  /* ---------- Contenu des vues ---------- */
  document.querySelectorAll("[data-t]").forEach((n) => { n.textContent = I[n.dataset.t]; });
  $("note").textContent = DATA.chat.note;

  for (const p of DATA.projets) {
    const art = el("article", { class: "projet", id: "fiche-" + p.id, hidden: "" });
    const texte = el("div", { class: "texte" }, el("h3", {}, p.nom.replace("multi-agent", "multi-\u2060agent")), el("div", {}, el("p", {}, p.texte), el("p", { class: "petit avertir" }, p.demo)));
    art.append(el("div", { class: "demo", id: "demo-" + p.id }), p.vedette
      ? el("div", { class: "dessin duo" }, ...p.vedette.map((v) => el("figure", {}, el("figcaption", {}, v.titre), el("div", { html: v.schema }))))
      : el("div", { class: "dessin", html: p.schema }), texte);
    $("liste-projets").append(art);
    $("choix-projets").append(el("a", { href: "#projet-" + p.id }, el("i", { class: "perle", "data-goutte": DATA.projets.indexOf(p) }), p.court));
  }

  const T0 = 2018, T1 = 2027;
  const pos = (am, fin) => { const [a, m] = am.split("-").map(Number); return ((a + (m - (fin ? 0 : 1)) / 12 - T0) / (T1 - T0)) * 100; };
  const cdi = DATA.parcours.find((e) => e.parallele), frise = $("frise");
  frise.style.setProperty("--d", pos(cdi.debut) + "%"); frise.style.setProperty("--f", pos(cdi.fin, true) + "%");
  const axe = el("div", { class: "piste" });
  for (let a = T0; a < T1; a++) axe.append(el("span", { style: `left:${pos(a + "-01")}%` }, String(a)));
  frise.append(el("div", { class: "axe", "aria-hidden": "true" }, el("span"), axe));
  for (const e of DATA.parcours) {
    const g = pos(e.debut);
    frise.append(el("a", { class: "ligne", href: "#parcours-" + e.id }, el("span", { class: "nom" }, e.titre, el("span", { class: "cache" }, ", " + e.dates)),
      el("span", { class: "piste" }, el("i", { class: `barre ${e.type} ${e.parallele ? "parallele" : ""}`, style: `left:${g}%;width:${pos(e.fin, true) - g}%` }))));
  }

  const groupe = (nom, contenu) => el("div", { class: "groupe" }, el("i", { class: "atome", "aria-hidden": "true", ...($("liste-competences").childElementCount ? { "data-goutte": $("liste-competences").childElementCount } : { "data-orbe": "" }) }), el("div", {}, el("h3", {}, nom), contenu));
  for (const c of DATA.competences) $("liste-competences").append(groupe(c.nom, el("ul", {}, ...c.liste.map((x) => {
    const b = el("button", { type: "button" }, x); b.addEventListener("click", () => poser(`Connais-tu ${x} ?`, { rester: true })); return el("li", {}, b);
  }))));
  $("liste-competences").append(groupe("Langues", el("ul", { class: "langues" }, ...DATA.langues.map((l) => el("li", {}, el("strong", {}, l.nom), " " + l.niveau)))));

  /* L'offre collée allume les compétences qu'elle demande. */
  function comparer(texte) {
    const { oui, non } = Offre.comparer(texte), r = $("bilan-offre"), actif = new Set(oui.map((o) => o[2]));
    document.querySelectorAll("#liste-competences .groupe").forEach((g) => { g.classList.toggle("voulu", actif.has(g.querySelector("h3").textContent)); g.classList.toggle("ignore", !!oui.length && !g.classList.contains("voulu")); });
    document.querySelectorAll("#liste-competences button").forEach((b) => b.classList.toggle("voulu", oui.some((o) => o[3] === b.textContent)));
    r.replaceChildren();
    if (!oui.length && !non.length) r.append(el("p", {}, "Je ne reconnais aucun terme technique dans ce texte. Collez l’offre complète, avec les compétences demandées."));
    if (oui.length) r.append(el("h3", {}, `Présent dans mon profil (${oui.length})`), el("ul", { class: "termes" }, ...oui.map((o) => el("li", {}, o[0]))));
    if (non.length) r.append(el("h3", {}, `Demandé, mais absent de ce site (${non.length})`), el("ul", { class: "termes manque" }, ...non.map((n) => el("li", {}, n))), el("p", {}, "Posez-moi la question directement, je vous dirai où j’en suis."));
    if (oui.length || non.length) r.append(el("p", { class: "liens" }, el("a", { href: mailto + "?subject=" + encodeURIComponent("Votre profil pour un poste") }, "M’écrire à propos de ce poste")));
    r.hidden = false; relancer();
  }
  $("offre").addEventListener("submit", (e) => { e.preventDefault(); comparer($("texte-offre").value); });
  $("exemple-offre").addEventListener("click", () => { $("texte-offre").value = DATA.offre.exemple; comparer(DATA.offre.exemple); });

  for (const t of DATA.apropos) $("bio").append(el("p", {}, t));
  $("interets").textContent = DATA.interets.map((x, i) => (i ? x.toLowerCase() : x)).join(", ") + ".";
  $("email").textContent = I.email; $("email").href = mailto; $("linkedin").href = I.linkedin;
  $("pied").textContent = `${I.lieu}, ${I.permis.replace("Permis", "permis")}`;
  if (I.cv) { $("cv").href = I.cv; $("cv").hidden = false; }

  $("copier").addEventListener("click", async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(I.email); ok = true; } catch {
      const z = el("textarea", { class: "cache" }); z.value = I.email; document.body.append(z); z.select();
      try { ok = document.execCommand("copy"); } catch { /* repli ci-dessous */ }
      z.remove(); $("copier").focus();
    }
    $("copie").textContent = ok ? "Adresse copiée." : "La copie n’a pas fonctionné. Sélectionnez l’adresse ci-dessus.";
  });

  /* ---------- Démos ----------
     Une démo jouable par projet. Chaque fonction remplit sa boîte et peut rendre { pas(dt), dessiner() }. */
  const ENCRE = "#0d1413", FEU = "#ff7a45", LIGNE = "#aab6b2", GRIS = "#47524f";
  const alea = (a = 0, b = 1) => a + Math.random() * (b - a);
  const bouton = (t, f, attrs = {}) => { const b = el("button", { type: "button", ...attrs }, t); b.addEventListener("click", () => f(b)); return b; };
  const presser = (l, b) => l.forEach((x) => x.setAttribute("aria-pressed", x === b));
  const Demos = (() => {
    const prets = {}; let courant = null, id = 0, avant = 0;
    function toile(parent, nom) {
      const c = el("canvas", { role: "img", "aria-label": nom }), t = { c, x: c.getContext("2d"), W: 0, H: 0 }; parent.append(c);
      new ResizeObserver(() => { const d = Math.min(devicePixelRatio || 1, 2); t.W = c.clientWidth; t.H = c.clientHeight; if (!t.W) return; c.width = t.W * d; c.height = t.H * d; t.x.setTransform(d, 0, 0, d, 0, 0); if (t.taille) t.taille(); demander(1); }).observe(c);
      return t;
    }
    function image(t) {
      id = 0; if (!courant || !courant.dessiner || statique()) return; let dt = borne((t - avant) / 1000, 0.001, 1.2); avant = t;
      /* Par tranches courtes : la démo garde sa vitesse réelle même si les images arrivent lentement. */
      for (; courant.pas && dt > 0; dt -= 0.05) courant.pas(Math.min(dt, 0.05)); courant.dessiner(); if (!document.hidden) id = requestAnimationFrame(image);
    }
    /* Sans animation, on calcule directement l'état final au lieu de le montrer. */
    function demander(n = 200) {
      if (!courant || !courant.dessiner) return;
      if (statique()) { for (let i = 0; i < n && courant.pas; i++) courant.pas(1 / 60); courant.dessiner(); } else if (!id) id = requestAnimationFrame(image);
    }
    document.addEventListener("visibilitychange", () => demander());

    const FAIRE = {
      /* Trois agents notent quatre types, négocient, puis votent. */
      "multi-agent"(boite) {
        const T = ["Feu", "Eau", "Plante", "Électrik"], ADV = ["Feu", "Eau", "Plante", "Roche", "Vol"];
        const ATT = [[0.5, 0.5, 2, 0.5, 1], [2, 0.5, 0.5, 2, 1], [0.5, 2, 0.5, 2, 0.5], [1, 2, 0.5, 1, 2]]; // [mon type][adversaire]
        const SUBI = [[0.5, 2, 0.5, 2, 1], [0.5, 0.5, 2, 1, 1], [2, 0.5, 0.5, 1, 2], [1, 1, 1, 1, 0.5]];
        const AGENTS = ["Attaque", "Défense", "Énergie"], base = [0.8, 0.7, 0.9, 0.6], energie = [...base]; let adv = 0, jeton = 0;
        const choix = ADV.map((a, i) => bouton(a, () => { adv = i; lancer(); }));
        const table = el("div", { class: "votes" }, el("span", {}, "Équipe"), ...AGENTS.map((a) => el("span", {}, "Agent " + a)));
        const lignes = T.map((t, i) => {
          const b = bouton("", () => { energie[i] = energie[i] === base[i] ? 0.1 : base[i]; lancer(); }), barres = AGENTS.map(() => el("span", { class: "jauge" }, el("i")));
          table.append(b, ...barres); return { b, barres };
        });
        const journal = el("ol", { class: "journal", "aria-live": "polite" });
        boite.append(el("div", { class: "boutons" }, el("span", {}, "Adversaire de type"), ...choix), table, journal);
        const max = (p) => p.indexOf(Math.max(...p)), pause = (ms) => new Promise((r) => setTimeout(r, statique() ? 0 : ms));
        async function lancer() {
          const moi = ++jeton; presser(choix, choix[adv]); journal.replaceChildren();
          lignes.forEach((l, i) => { l.b.textContent = `${T[i]}, énergie ${Math.round(energie[i] * 100)} %`; l.b.classList.remove("elu"); l.b.setAttribute("aria-label", l.b.textContent + ". Fatiguer ou reposer."); });
          const avis = [(i) => ATT[i][adv], (i) => 2 - SUBI[i][adv], (i) => 2 * energie[i]].map((u) => { const e = T.map((_, i) => Math.exp(2.2 * u(i))), s = e.reduce((a, b) => a + b); return e.map((x) => x / s); });
          for (let tour = 1; tour <= 6; tour++) {
            lignes.forEach((l, i) => l.barres.forEach((b, a) => { b.firstChild.style.width = avis[a][i] * 100 + "%"; b.classList.toggle("tete", max(avis[a]) === i); }));
            const v = avis.map(max), accord = v.every((x) => x === v[0]), voix = T.map((_, i) => v.filter((x) => x === i).length);
            await pause(500); if (moi !== jeton) return;
            journal.append(el("li", {}, `Tour ${tour} : ` + AGENTS.map((a, k) => `${a} vote ${T[v[k]]}`).join(", ") + "."));
            if (accord || tour === 6) { const g = accord ? v[0] : voix.indexOf(Math.max(...voix)); lignes[g].b.classList.add("elu"); journal.append(el("li", { class: "fin" }, accord ? `Consensus : ${T[g]}.` : `Pas de consensus, ${T[g]} passe à la majorité.`)); break; }
            await pause(700); if (moi !== jeton) return;
            const moy = T.map((_, i) => avis.reduce((s, p) => s + p[i], 0) / 3); avis.forEach((p) => p.forEach((x, i) => { p[i] = 0.72 * x + 0.28 * moy[i]; }));
          }
          while (journal.children.length > 4) journal.firstChild.remove();
        }
        lancer();
      },

      /* Huit caméras dessinées, retrouvées par une phrase. */
      video(boite) {
        const homme = (x, X, Y, h, t, pas = 1) => { const m = pas ? Math.sin(t * 7) * 0.16 * h * pas : 0.1 * h; x.beginPath(); x.moveTo(X - m, Y); x.lineTo(X, Y - h * 0.42); x.lineTo(X + m, Y); x.moveTo(X, Y - h * 0.42); x.lineTo(X, Y - h * 0.8); x.moveTo(X - m * 0.8, Y - h * 0.45); x.lineTo(X, Y - h * 0.74); x.lineTo(X + m * 0.8, Y - h * 0.45); x.stroke(); x.beginPath(); x.arc(X, Y - h * 0.9, h * 0.1, 0, 7); x.fill(); };
        const roue = (x, X, Y, r) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.stroke(); };
        const auto = (x, X, Y, w) => { x.fillRect(X, Y - w * 0.24, w, w * 0.17); x.beginPath(); x.moveTo(X + w * 0.18, Y - w * 0.23); x.lineTo(X + w * 0.32, Y - w * 0.4); x.lineTo(X + w * 0.68, Y - w * 0.4); x.lineTo(X + w * 0.84, Y - w * 0.23); x.fill(); x.fillStyle = ENCRE; for (const k of [0.22, 0.78]) { x.beginPath(); x.arc(X + w * k, Y - w * 0.06, w * 0.085, 0, 7); x.fill(); } };
        const SCENES = [
          ["Une voiture orange passe dans la rue", "voiture auto automobile véhicule orange rue route conduire car", (x, t) => { x.fillStyle = FEU; auto(x, ((t * 45) % 220) - 60, 78, 58); }],
          ["Un cycliste roule vers la gauche", "vélo cycliste bicyclette bike pédaler roule", (x, t) => { const X = 180 - ((t * 38) % 220); roue(x, X, 68, 10); roue(x, X + 28, 68, 10); x.beginPath(); x.moveTo(X, 68); x.lineTo(X + 8, 50); x.lineTo(X + 22, 50); x.lineTo(X + 28, 68); x.moveTo(X + 22, 50); x.lineTo(X + 13, 30); x.lineTo(X + 7, 46); x.moveTo(X + 22, 50); x.lineTo(X + 14 + Math.sin(t * 8) * 4, 66); x.stroke(); x.beginPath(); x.arc(X + 11, 24, 5, 0, 7); x.fill(); }],
          ["Une personne marche sous la pluie avec un parapluie", "pluie parapluie pleut mouillé météo umbrella rain piéton homme femme marche", (x, t) => { x.strokeStyle = LIGNE; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < 26; i++) { const X = (i * 37) % 160, Y = (i * 23 + t * 130) % 90; x.moveTo(X, Y); x.lineTo(X - 2, Y + 8); } x.stroke(); x.strokeStyle = ENCRE; x.lineWidth = 2.5; const X = ((t * 16) % 190) - 15; homme(x, X, 78, 42, t); x.beginPath(); x.moveTo(X + 4, 55); x.lineTo(X + 4, 26); x.stroke(); x.fillStyle = FEU; x.beginPath(); x.arc(X + 4, 30, 17, Math.PI, 0); x.fill(); }],
          ["Un colis attend devant une porte fermée", "colis paquet carton livraison porte entrée maison abandonné package box", (x, t) => { x.strokeRect(62, 18, 34, 60); x.beginPath(); x.arc(89, 50, 1.8, 0, 7); x.fill(); x.fillStyle = FEU; x.fillRect(104, 62, 20, 16); x.fillStyle = ENCRE; x.fillRect(112, 62, 4, 16); }],
          ["Un chien court dans le parc", "chien animal court courir parc jardin arbre dog", (x, t) => { x.beginPath(); x.moveTo(124, 78); x.lineTo(124, 44); x.stroke(); x.fillStyle = LIGNE; x.beginPath(); x.arc(124, 34, 17, 0, 7); x.fill(); x.fillStyle = ENCRE; const X = ((t * 60) % 230) - 40, b = Math.abs(Math.sin(t * 9)) * 4, m = Math.sin(t * 9) * 7; x.fillRect(X, 58 - b, 26, 9); x.fillRect(X + 23, 51 - b, 11, 9); x.beginPath(); x.moveTo(X + 3, 66 - b); x.lineTo(X + 3 - m, 78); x.moveTo(X + 23, 66 - b); x.lineTo(X + 23 + m, 78); x.moveTo(X, 60 - b); x.lineTo(X - 8, 52 - b); x.stroke(); }],
          ["Deux personnes se croisent dans un couloir", "deux gens groupe personnes piétons croisent marchent couloir plusieurs people two", (x, t) => { const u = (t * 22) % 190; homme(x, u - 15, 78, 44, t); homme(x, 175 - u, 78, 38, t + 1); }],
          ["Une personne tombe et reste au sol", "chute tombe tombé accident sol malaise blessé fall personne", (x, t) => { const u = borne(((t % 4.5) - 1.2) * 1.8, 0, 1); x.save(); x.translate(76, 78); x.rotate(u * u * 1.5); homme(x, 0, 0, 44, t, u ? 0.5 : 0); x.restore(); }],
          ["Un parking vide, la nuit", "parking vide nuit désert personne sombre lune night empty", (x, t) => { x.fillStyle = ENCRE; x.fillRect(0, 0, 160, 90); x.strokeStyle = LIGNE; x.beginPath(); for (let i = 0; i < 6; i++) { x.moveTo(20 + i * 26, 80); x.lineTo(30 + i * 20, 52); } x.stroke(); x.fillStyle = "#fff"; x.beginPath(); x.arc(132, 20, 7, 0, 7); x.fill(); }]
        ];
        const index = Moteur.indexer(SCENES.map(([d, m], i) => ({ id: i, textes: [d, d + " " + m] }))), mur = el("div", { class: "mur" }), info = el("p", { class: "info", "aria-live": "polite" }); let temps = 0;
        const champ = el("input", { type: "search", "aria-label": "Décrire la scène à retrouver", placeholder: "Décrivez la scène à retrouver" });
        const vues = SCENES.map(([d]) => { const f = el("figure", {}), t = toile(f, d), b = el("b"); f.append(el("figcaption", {}, b)); mur.append(f); return { f, t, b }; });
        function chercher(q) {
          champ.value = q; const r = q.trim() ? index.chercher(index.requete(q)).filter((x) => x.score > 0.1) : [];
          vues.forEach((v, i) => { const k = r.findIndex((x) => x.id === i); v.f.className = !q.trim() ? "" : k < 0 ? "loin" : k ? "proche" : "trouve"; v.b.textContent = k < 0 ? "" : pourcent(r[k].score); });
          info.textContent = !q.trim() ? "Huit caméras, aucune étiquette à l’écran. Décrivez ce que vous cherchez." : r.length ? `Meilleure scène : ${SCENES[r[0].id][0].toLowerCase()}, similarité ${pourcent(r[0].score)}.` : "Aucune scène ne ressemble à cette description.";
        }
        const f = el("form", { class: "ligne-champ" }, champ, el("button", { type: "submit" }, "Chercher")); f.addEventListener("submit", (e) => { e.preventDefault(); chercher(champ.value); });
        boite.append(f, el("div", { class: "boutons" }, ...["quelqu’un est tombé", "un vélo", "paquet devant la maison", "il pleut"].map((q) => bouton(q, () => chercher(q)))), mur, info); chercher("");
        return { pas(dt) { temps += dt; }, dessiner() { for (const [i, { t }] of vues.entries()) { const x = t.x; if (!t.W) continue; x.save(); x.clearRect(0, 0, t.W, t.H); x.scale(t.W / 160, t.H / 90); x.strokeStyle = x.fillStyle = ENCRE; x.lineWidth = 2.5; x.lineCap = x.lineJoin = "round"; if (i < 7) { x.beginPath(); x.moveTo(0, 79); x.lineTo(160, 79); x.stroke(); } SCENES[i][2](x, temps + i * 1.3); x.restore(); } } };
      },

      /* Un pantin physique, et un classifieur qui lit sa posture à chaque image. */
      chutes(boite) {
        const REPOS = { tete: [0, 0.6], cou: [0, 0.5], hanche: [0, 0.3], genouG: [-0.05, 0.15], genouD: [0.05, 0.15], piedG: [-0.07, 0], piedD: [0.07, 0], coudeG: [-0.07, 0.4], coudeD: [0.07, 0.4], mainG: [-0.09, 0.29], mainD: [0.09, 0.29] };
        const OS = "tete-cou cou-hanche hanche-genouG genouG-piedG hanche-genouD genouD-piedD cou-coudeG coudeG-mainG cou-coudeD coudeD-mainD".split(" ").map((s) => s.split("-")), LIENS_ = [...OS, ["tete", "hanche"]];
        const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), P = {}; for (const k in REPOS) P[k] = { x: REPOS[k][0], y: REPOS[k][1], ox: REPOS[k][0], oy: REPOS[k][1] };
        const t = toile(boite, "Personnage articulé que l’on peut faire tomber"), etat = el("p", { class: "verdict", "aria-live": "polite" }), mesures = el("p", { class: "info" });
        let tonus = 1, x0 = 0, tenu = null, but = { x: 0, y: 0 }, ph = 0, reste = 0, large = 1, verdict = "", vmax = 0; const courbe = [];
        const relever = () => { x0 = borne(P.hanche.x, -large + 0.2, large - 0.2); tonus = 0.05; vmax = 0; demander(); };
        const pousser = () => { const s = P.hanche.x > 0 ? -1 : 1; if (!tonus) return relever(); tonus = 0; for (const [k, v] of [["tete", 0.02], ["cou", 0.017], ["hanche", 0.006]]) P[k].ox -= s * v; demander(); };
        boite.append(el("div", { class: "boutons" }, bouton("Pousser", pousser), bouton("Relever", relever), el("span", {}, "ou attrapez le personnage")), el("div", { class: "resultat" }, etat, mesures));
        const ici = (e) => { const r = t.c.getBoundingClientRect(), k = t.H * 0.98; return { x: (e.clientX - r.left - t.W / 2) / k, y: (t.H * 0.86 - (e.clientY - r.top)) / k }; };
        t.c.addEventListener("pointerdown", (e) => { but = ici(e); let m = 0.16; for (const k in P) { const d = Math.hypot(P[k].x - but.x, P[k].y - but.y); if (d < m) { m = d; tenu = k; } } if (tenu) { t.c.setPointerCapture(e.pointerId); e.preventDefault(); } });
        t.c.addEventListener("pointermove", (e) => { if (tenu) { but = ici(e); if (statique()) demander(3); } });
        for (const n of ["pointerup", "pointercancel"]) t.c.addEventListener(n, () => { tenu = null; if (statique()) demander(); });
        function sous(h) {
          ph += h; large = t.H ? t.W / t.H / 1.96 : 1;
          const inclin = Math.atan2(Math.abs(P.cou.x - P.hanche.x), P.cou.y - P.hanche.y) * 57.3, ecart = Math.abs(P.hanche.x - x0);
          if (tonus >= 0.9 && (inclin > 42 || ecart > 0.17 || P.hanche.y > 0.42)) tonus = 0; else if (tonus > 0 && tonus < 1) tonus = Math.min(1, tonus + h * 0.8);
          for (const k in P) {
            const p = P[k], r = REPOS[k]; let vx = (p.x - p.ox) * 0.995, vy = (p.y - p.oy) * 0.995, ax = 0, ay = -1.9 * (1 - tonus);
            if (tonus) { const bal = Math.sin(ph * 1.6) * 0.012 * r[1]; ax += (x0 + r[0] + bal - p.x) * 90 * tonus; ay += (r[1] - p.y) * 90 * tonus; vx *= 1 - 0.09 * tonus; vy *= 1 - 0.09 * tonus; }
            p.ox = p.x; p.oy = p.y; p.x += vx + ax * h * h; p.y += vy + ay * h * h;
            if (k === tenu) { p.x += (but.x - p.x) * 0.25; p.y += (Math.max(0, but.y) - p.y) * 0.25; }
          }
          for (let n = 0; n < 6; n++) {
            for (const [a, b] of LIENS_) { const A = P[a], B = P[b], l = loin(REPOS[a], REPOS[b]), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6, c = ((d - l) / d) * 0.5; A.x += dx * c; A.y += dy * c; B.x -= dx * c; B.y -= dy * c; }
            for (const k in P) { const p = P[k], s = k === "tete" ? 0.04 : 0; if (p.y < s) { p.y = s; p.ox = p.x - (p.x - p.ox) * 0.55; } p.x = borne(p.x, -large + 0.06, large - 0.06); }
          }
          vmax = Math.max(vmax * (1 - h * 0.35), Math.hypot(P.cou.x - P.cou.ox, P.cou.y - P.cou.oy) / h);
        }
        return {
          pas(dt) {
            reste += dt; while (reste > 0) { sous(1 / 120); reste -= 1 / 120; }
            const a = Math.atan2(Math.abs(P.cou.x - P.hanche.x), P.cou.y - P.hanche.y) * 57.3, h = P.hanche.y / 0.3; courbe.push(a); if (courbe.length > 260) courbe.shift();
            const v = a > 58 && h < 0.55 ? (vmax > 0.45 || verdict === "Chute détectée" ? "Chute détectée" : "Personne allongée") : a > 20 || h < 0.8 ? "Déséquilibre" : "Debout";
            if (v !== verdict) { verdict = v; etat.textContent = v; etat.classList.toggle("alerte", v === "Chute détectée"); }
            mesures.textContent = `Inclinaison du buste ${Math.round(a)}°, hauteur du bassin ${Math.round(h * 100)} %, vitesse ${vmax.toFixed(1).replace(".", ",")}`;
          },
          dessiner() {
            const x = t.x, k = t.H * 0.98, X = (p) => t.W / 2 + p.x * k, Y = (p) => t.H * 0.86 - p.y * k; x.clearRect(0, 0, t.W, t.H); x.lineCap = x.lineJoin = "round";
            x.strokeStyle = LIGNE; x.lineWidth = 1.5; x.beginPath(); courbe.forEach((a, i) => { const cx = (i / 259) * t.W, cy = t.H * 0.98 - (Math.min(a, 120) / 120) * t.H * 0.1; i ? x.lineTo(cx, cy) : x.moveTo(cx, cy); }); x.stroke();
            x.strokeStyle = ENCRE; x.lineWidth = 2; x.beginPath(); x.moveTo(0, t.H * 0.875); x.lineTo(t.W, t.H * 0.875); x.stroke();
            x.lineWidth = Math.max(7, k * 0.032); x.beginPath(); for (const [a, b] of OS) { x.moveTo(X(P[a]), Y(P[a])); x.lineTo(X(P[b]), Y(P[b])); } x.stroke();
            x.fillStyle = ENCRE; x.beginPath(); x.arc(X(P.tete), Y(P.tete), k * 0.047, 0, 7); x.fill();
            x.fillStyle = FEU; for (const n in P) { x.beginPath(); x.arc(X(P[n]), Y(P[n]), Math.max(3, k * 0.011), 0, 7); x.fill(); }
            if (verdict === "Chute détectée") { const l = Object.values(P), a = Math.max(3, Math.min(...l.map(X)) - 24), b = Math.min(t.W - 3, Math.max(...l.map(X)) + 24), c = Math.min(...l.map(Y)) - 26; x.strokeStyle = FEU; x.lineWidth = 4; x.strokeRect(a, c, b - a, t.H * 0.875 - c); }
          }
        };
      },

      /* L'image est repeinte touche par touche, dans le style choisi. */
      art(boite) {
        const src = document.createElement("canvas"); src.width = 480; src.height = 300; const s = src.getContext("2d", { willReadFrequently: true });
        const paysage = () => {
          let g = s.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, "#0e6a72"); g.addColorStop(0.55, "#8fd9c0"); g.addColorStop(1, "#ffe0a0"); s.fillStyle = g; s.fillRect(0, 0, 480, 300);
          s.fillStyle = "#ff7a45"; s.beginPath(); s.arc(330, 132, 44, 0, 7); s.fill();
          for (const [y, a, f, c] of [[170, 46, 0.017, "#2e8a86"], [196, 30, 0.026, "#14565c"]]) { s.fillStyle = c; s.beginPath(); s.moveTo(0, 300); for (let i = 0; i <= 480; i += 4) s.lineTo(i, y - Math.abs(Math.sin(i * f + y)) * a - Math.sin(i * 0.09) * 4); s.lineTo(480, 300); s.fill(); }
          g = s.createLinearGradient(0, 205, 0, 300); g.addColorStop(0, "#ffc27a"); g.addColorStop(0.35, "#c7432c"); g.addColorStop(1, "#4a0f1e"); s.fillStyle = g; s.fillRect(0, 210, 480, 90);
          s.fillStyle = "#ffe9b8"; for (let i = 0; i < 9; i++) s.fillRect(330 - 40 + (i % 3) * 8, 216 + i * 9, 80 - i * 6, 3);
        };
        const t = toile(boite, "Image repeinte dans le style choisi"); let d, fait = 0, total = 1, style = "Peinture", zone = [0, 0, 1, 1], ordre = [];
        const lire = (u, v) => { const i = (Math.floor(borne(v, 0, 0.999) * 300) * 480 + Math.floor(borne(u, 0, 0.999) * 480)) * 4; return [d[i], d[i + 1], d[i + 2]]; }, lum = (c) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
        const rgb = (c, j = 0) => `rgb(${c.map((v) => Math.round(v + alea(-j, j))).join(",")})`;
        const STYLES = {
          Peinture: [7000, (x, u, v, w, k) => { const g = 0.012, a = Math.atan2(lum(lire(u, v + g)) - lum(lire(u, v - g)), lum(lire(u + g, v)) - lum(lire(u - g, v))) + 1.57, r = (0.05 * (1 - k) ** 2 + 0.009) * w; x.strokeStyle = rgb(lire(u, v), 16); x.lineWidth = r * 0.55; x.lineCap = "round"; const X = u * w, Y = v * w * 0.625; x.beginPath(); x.moveTo(X - Math.cos(a) * r, Y - Math.sin(a) * r); x.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); x.stroke(); }],
          Points: [15000, (x, u, v, w) => { const c = lire(u, v); x.fillStyle = rgb(c, 38); x.beginPath(); x.arc(u * w, v * w * 0.625, w * (0.0028 + 0.0035 * (1 - lum(c))), 0, 7); x.fill(); }],
          Hachures: [16000, (x, u, v, w) => { const c = lire(u, v), l = lum(c); if (Math.random() < l * 0.9) return; const q = l < 0.4 && Math.random() < 0.5 ? -1 : 1, r = w * 0.008; x.strokeStyle = rgb(c.map((v) => v * 0.72), 10); x.lineWidth = Math.max(0.7, w * 0.0014); x.beginPath(); x.moveTo(u * w - r, v * w * 0.625 + r * q); x.lineTo(u * w + r, v * w * 0.625 - r * q); x.stroke(); }],
          Mosaïque: [48 * 30, (x, u, v, w, k, i) => { const n = ordre[i], c = n % 48, l = Math.floor(n / 48), e = w / 48; x.save(); x.translate((c + 0.5) * e, (l + 0.5) * e); x.rotate(alea(-0.12, 0.12)); x.fillStyle = rgb(lire((c + 0.5) / 48, (l + 0.5) / 30), 14); x.fillRect(-e * 0.45, -e * 0.45, e * 0.9, e * 0.9); x.restore(); }]
        };
        const recommencer = () => { d = s.getImageData(0, 0, 480, 300).data; fait = 0; total = STYLES[style][0]; ordre = Array.from({ length: 1440 }, (_, i) => i); for (let i = 1439; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; } const w = Math.min(t.W, t.H * 1.6); zone = [(t.W - w) / 2, (t.H - w * 0.625) / 2, w]; t.x.clearRect(0, 0, t.W, t.H); demander(); };
        t.taille = recommencer;
        const choix = Object.keys(STYLES).map((n) => bouton(n, (b) => { style = n; presser(choix, b); recommencer(); })); presser(choix, choix[0]);
        const info = el("span", { "aria-live": "polite" }), fichier = el("input", { type: "file", accept: "image/*", class: "cache" });
        fichier.addEventListener("change", async () => { const f = fichier.files[0]; if (!f) return; try { const b = await createImageBitmap(f), k = Math.max(480 / b.width, 300 / b.height); s.fillStyle = "#fff"; s.fillRect(0, 0, 480, 300); s.drawImage(b, 240 - (b.width * k) / 2, 150 - (b.height * k) / 2, b.width * k, b.height * k); info.textContent = "Votre image n’est envoyée nulle part."; recommencer(); } catch { info.textContent = "Cette image ne s’ouvre pas. Essayez un fichier JPG ou PNG."; } });
        boite.append(el("div", { class: "boutons" }, ...choix, el("label", { class: "fichier" }, "Mettre votre image", fichier), info)); paysage(); recommencer();
        return { dessiner() { const x = t.x, w = zone[2]; if (fait >= total || !(w > 0)) return; x.save(); x.translate(zone[0], zone[1]); x.beginPath(); x.rect(0, 0, w, w * 0.625); if (!fait) { x.fillStyle = style === "Mosaïque" ? ENCRE : "#fff"; x.fill(); } x.clip(); const n = statique() ? total : Math.min(total, fait + Math.ceil(total / 170)); for (; fait < n; fait++) STYLES[style][1](x, Math.random(), Math.random(), w, fait / total, fait); x.restore(); } };
      },

      /* Une petite API REST, qui répond avec les vraies données de ce site. */
      api(boite) {
        const simple = (p) => ({ id: p.id, nom: p.nom });
        const normal = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        function repondre(chemin) {
          let u; try { u = new URL(chemin, "http://api"); decodeURIComponent(u.pathname); } catch { return [400, { detail: "Chemin illisible" }]; }
          const [a, b, c] = u.pathname.split("/").filter(Boolean), q = u.searchParams.get("q");
          if (!a) return [200, { message: "API du portfolio", routes: ["/projets", "/projets/{id}", "/competences", "/langues", "/recherche?q="] }];
          if (c) return [404, { detail: "Route inconnue" }];
          if (a === "projets") { if (!b) return [200, DATA.projets.map(simple)]; const p = parId(DATA.projets, b); return p ? [200, { ...simple(p), description: p.texte }] : [404, { detail: `Aucun projet « ${decodeURIComponent(b)} »` }]; }
          if (a === "competences") { const l = DATA.competences.filter((x) => !b || normal(x.nom).includes(normal(decodeURIComponent(b)))); return l.length ? [200, Object.fromEntries(l.map((x) => [x.nom, x.liste]))] : [404, { detail: "Aucune compétence à ce nom" }]; }
          if (a === "langues") return [200, Object.fromEntries(DATA.langues.map((l) => [l.nom, l.niveau]))];
          if (a === "recherche") return q ? [200, indexCarte.chercher(indexCarte.requete(q)).filter((r) => r.score > 0.02).slice(0, 3).map((r) => ({ id: r.id, score: +r.score.toFixed(2) }))] : [422, { detail: "Le paramètre q est obligatoire" }];
          return [404, { detail: "Route inconnue" }];
        }
        const NOMS = { 200: "OK", 400: "Bad Request", 404: "Not Found", 422: "Unprocessable Entity" }, champ = el("input", { type: "text", spellcheck: "false", "aria-label": "Chemin de la requête GET", value: "/projets" });
        const code = el("p", { class: "verdict", "aria-live": "polite" }), corps = el("pre", { tabindex: "0", "aria-label": "Réponse JSON" });
        function envoyer(c) { if (c[0] !== "/") c = "/" + c; champ.value = c; const t0 = performance.now(), [n, r] = repondre(c), ms = performance.now() - t0; code.textContent = `${n} ${NOMS[n]}, ${ms.toFixed(1).replace(".", ",")} ms`; code.classList.toggle("alerte", n !== 200); corps.textContent = JSON.stringify(r, null, 2); if (!statique() && corps.animate) corps.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], { duration: 350, easing: "ease-out" }); }
        const f = el("form", { class: "ligne-champ" }, el("strong", {}, "GET"), champ, el("button", { type: "submit" }, "Appeler")); f.addEventListener("submit", (e) => { e.preventDefault(); envoyer(champ.value.trim()); });
        boite.append(f, el("div", { class: "boutons" }, ...["/projets", "/projets/yes", "/competences/vision", "/recherche?q=santé", "/salaire"].map((c) => bouton(c, () => envoyer(c)))), code, corps); envoyer("/projets");
      },

      /* Le même bilan, brut puis lisible. */
      yes(boite) {
        const M = [["Glycémie à jeun", "GLY-J", "g/L", 0.5, 1.6, 0.7, 1.1, 1.24, 2], ["Hémoglobine", "HGB", "g/dL", 9, 20, 13, 17, 14.6, 1], ["Cholestérol total", "CHOL-T", "g/L", 1, 3, 1.2, 2, 2.31, 2]];
        const brut = el("pre", { tabindex: "0", "aria-label": "Bilan brut" }), clair = el("div", { class: "bilan" }), nb = (v, d) => v.toFixed(d).replace(".", ",");
        const ecrire = () => { brut.textContent = ["CODE     VAL     U      REF", ...vals.map((r, i) => `${M[i][1].padEnd(8)} ${nb(+r.value, M[i][8]).padEnd(7)} ${M[i][2].padEnd(6)} ${nb(M[i][5], M[i][8])}-${nb(M[i][6], M[i][8])}`)].join("\n"); };
        const vals = M.map(([nom, , u, a, b, r0, r1, v, d]) => {
          const p = (x) => ((x - a) / (b - a)) * 100, phrase = el("p"), val = el("strong"), r = el("input", { type: "range", min: a, max: b, step: 10 ** -d, value: v, "aria-label": nom, style: `--a:${p(r0)}%;--b:${p(r1)}%` });
          const maj = () => { const x = +r.value, z = x < r0 ? "sous" : x > r1 ? "au-dessus de" : ""; val.textContent = `${nb(x, d)} ${u}`; phrase.textContent = z ? `La valeur est ${z} la zone de référence. À voir avec un médecin.` : "La valeur est dans la zone de référence."; r.classList.toggle("hors", !!z); r.setAttribute("aria-valuetext", `${val.textContent}, ${phrase.textContent}`); };
          r.addEventListener("input", () => { maj(); ecrire(); }); maj(); clair.append(el("div", {}, el("p", { class: "titre-bilan" }, nom, " ", val), r, phrase)); return r;
        });
        const vue = [bouton("Bilan brut", (b) => montrer(b)), bouton("Bilan lisible", (b) => montrer(b))], montrer = (b) => { presser(vue, b); brut.hidden = b !== vue[0]; clair.hidden = b === vue[0]; };
        boite.append(el("div", { class: "boutons" }, ...vue, el("span", {}, "Puis déplacez les curseurs.")), brut, clair); ecrire(); montrer(vue[0]);
      },

      /* Une serre qui s'arrose seule d'après son capteur. */
      pepiniere(boite) {
        const t = toile(boite, "Serre avec cinq plantes et la courbe d’humidité"), info = el("p", { class: "info" }), soleil = el("input", { type: "range", min: 0, max: 100, value: 55, id: "soleil" }), auto = el("input", { type: "checkbox", checked: "" });
        let h = 0.62, pompe = 0, sante = 1, croissance = 0.25, temps = 0, envoi = 9; const courbe = [], tailles = [0.8, 1, 0.72, 0.94, 0.85];
        boite.append(el("div", { class: "boutons" }, el("label", {}, "Soleil ", soleil), el("label", {}, auto, " Arrosage automatique"), bouton("Arroser", () => { pompe = 0.8; demander(60); }), bouton("Replanter", () => { h = 0.62; sante = 1; croissance = 0.1; demander(60); })), info);
        soleil.addEventListener("input", () => demander(90)); auto.addEventListener("change", () => demander());
        return {
          pas(dt) {
            const s = soleil.value / 100; temps += dt; envoi += dt; h = borne(h - (0.015 + 0.09 * s) * dt + (pompe > 0 ? 0.5 * dt : 0), 0, 1); pompe -= dt;
            if (auto.checked && h < 0.35 && pompe <= 0) pompe = 0.9;
            const bien = h > 0.2 && h < 0.92 && s > 0.1; sante = borne(sante + (bien ? 0.25 : -0.12) * dt, 0, 1); croissance = Math.min(1, croissance + sante * s * 0.05 * dt);
            if (envoi > 1.6) { envoi = 0; courbe.push(h); if (courbe.length > 24) courbe.shift(); info.textContent = `Humidité du sol ${Math.round(h * 100)} %, ${pompe > 0 ? "pompe en marche" : auto.checked ? "arrosage prévu sous 35 %" : "arrosage manuel"}${sante < 0.4 ? ", plantes en souffrance" : ""}.`; }
          },
          dessiner() {
            const x = t.x, W = t.W, H = t.H, sol = H * 0.8, s = soleil.value / 100; x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = "round";
            x.fillStyle = `rgba(255,190,90,${0.15 + s * 0.85})`; x.beginPath(); x.arc(W * 0.12, H * 0.2, H * (0.05 + s * 0.07), 0, 7); x.fill();
            x.fillStyle = `rgb(${150 - h * 90},${120 - h * 70},${95 - h * 55})`; x.fillRect(0, sol, W, H - sol);
            const w = Math.min(W, H * 2.4), g = (W - w) / 2;
            tailles.forEach((k, i) => {
              const X = g + w * (0.14 + i * 0.14), l = H * 0.55 * k * (0.15 + 0.85 * croissance), p = (1 - sante) * 1.3 + Math.sin(temps * 1.2 + i) * 0.04, v = `rgb(${Math.round(190 - sante * 170)},${Math.round(130 - sante * 25)},${Math.round(60 + sante * 40)})`;
              x.strokeStyle = x.fillStyle = v; x.lineWidth = Math.max(3, H * 0.012); const bx = X + Math.sin(p) * l, by = sol - Math.cos(p) * l, cy = sol - l * 0.7; x.beginPath(); x.moveTo(X, sol); x.quadraticCurveTo(X, cy, bx, by); x.stroke();
              for (let j = 1; j < 6; j++) { const u = j / 5.5; if (u > 0.25 + croissance) break; const px = X * (1 - u) ** 2 + 2 * X * u * (1 - u) + bx * u * u, py = sol * (1 - u) ** 2 + 2 * cy * u * (1 - u) + by * u * u, c = j % 2 ? 1 : -1, r = l * 0.2 * (1.2 - u * 0.6); x.save(); x.translate(px, py); x.rotate(c * (0.5 + (1 - sante) * 1.1)); x.beginPath(); x.ellipse(c * r, 0, r, r * 0.38, 0, 0, 7); x.fill(); x.restore(); }
              if (pompe > 0) { x.fillStyle = "#0e6a72"; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(X + Math.sin(j * 9 + i) * 14, H * 0.12 + ((temps * 1.6 + j * 0.21 + i * 0.13) % 1) * (sol - H * 0.12), 2.6, 0, 7); x.fill(); } }
            });
            /* Capteur, trame radio et courbe reçue. */
            const cx = g + w * 0.8, bx = g + w * 0.8, bw = w * 0.18, by = H * 0.14, bh = H * 0.3; x.fillStyle = ENCRE; x.fillRect(cx - 5, sol - 16, 10, 30);
            x.strokeStyle = LIGNE; x.lineWidth = 1.5; x.strokeRect(bx, by, bw, bh); x.setLineDash([3, 4]); x.beginPath(); x.moveTo(bx, by + bh * 0.65); x.lineTo(bx + bw, by + bh * 0.65); x.stroke(); x.setLineDash([]);
            x.strokeStyle = FEU; x.lineWidth = 2.5; x.beginPath(); courbe.forEach((v, i) => { const X = bx + (i / 23) * bw, Y = by + (1 - v) * bh; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke();
            if (envoi < 0.7) { const u = envoi / 0.7; x.fillStyle = FEU; x.beginPath(); x.arc(cx + (bx + bw / 2 - cx) * u, sol - 16 + (by + bh - sol + 16) * u, 5, 0, 7); x.fill(); }
            x.fillStyle = GRIS; x.font = "600 13px Figtree, sans-serif"; x.textAlign = "center"; x.fillText("Humidité", bx + bw / 2, by - 7);
          }
        };
      }
    };
    return {
      demander,
      montrer(nom) {
        if (!nom) { courant = null; return; }
        const boite = $("demo-" + nom); if (!prets[nom]) { prets[nom] = {}; courant = prets[nom]; prets[nom] = FAIRE[nom](boite) || {}; }
        courant = prets[nom]; demander();
      }
    };
  })();

  /* ---------- Réseau ----------
     Projets à droite, expériences à gauche. La taille des gouttes suit les vrais scores du moteur. */
  const Reseau = (() => {
    const boite = $("reseau"), coeur = $("coeur"), vecs = indexCarte.index.map((d) => d.vecteurs[0]);
    const cotes = [ELEMENTS.filter((e) => e.type !== "projet"), ELEMENTS.filter((e) => e.type === "projet")];
    const noeuds = ELEMENTS.map((e) => {
      const b = el("button", { type: "button", class: "noeud " + (e.type === "projet" ? "droite" : "gauche") }, el("span", {}, e.court), el("b", {}));
      b.addEventListener("click", () => poser(e.question)); boite.append(b);
      return { e, b, x: 0, y: 0, score: 0 };
    });
    const titres = ["Expériences", "Projets"].map((t) => { const s = el("span", { class: "couche", "aria-hidden": "true" }, t); boite.append(s); return s; });
    let passe = null;
    function mesurer() {
      const W = boite.clientWidth, H = boite.clientHeight; if (!W) return;
      const large = W > 500, R = large ? Math.min(W * 0.21, H * 0.36) : Math.min(W * 0.17, H * 0.36), cx = W * (large ? 0.45 : 0.42), cy = H * (large ? 0.52 : 0.5);
      Object.assign(coeur.style, { left: cx - R + "px", top: cy - R + "px", width: 2 * R + "px", height: 2 * R + "px" });
      for (const o of noeuds) {
        const d = o.e.type === "projet" ? 1 : 0, l = cotes[d], k = l.indexOf(o.e), u = (k / (l.length - 1)) * 2 - 1, w = o.b.offsetWidth, r = large ? 24 : 13;
        const dx = R * (large ? 1.75 : 1.45) * Math.sqrt(1 - (u * 0.8) ** 2);
        o.y = cy + u * (large ? H * 0.41 : H / 2 - 18);
        o.x = d ? Math.min(cx + dx, W - w - r) : Math.max(cx - dx, w + r);
        o.b.style.transform = `translate(${d ? o.x + r : o.x - r - w}px,${o.y - o.b.offsetHeight / 2}px)`;
        if (!k) { titres[d].hidden = !large; titres[d].style.transform = `translate(${d ? o.x + r + 12 : o.x - r - 12 - titres[d].offsetWidth}px,${o.y - 42}px)`; }
      }
      Scene.reveiller();
    }
    return {
      noeuds, mesurer, passe: () => passe,
      propager(voisins, q) {
        const somme = new Map(); passe = { t: performance.now() };
        for (const o of noeuds) { const v = voisins.find((x) => x.id === o.e.id); o.score = v ? v.score : 0; o.b.classList.toggle("proche", !!v); o.b.lastChild.textContent = v ? pourcent(v.score) : ""; }
        for (const v of voisins) for (const [t, w] of vecs[ELEMENTS.findIndex((e) => e.id === v.id)]) { const c = (q.get(t) || 0) * w; if (c > 0.004) somme.set(t, (somme.get(t) || 0) + c); }
        mesurer();
        return [...new Set([...somme].sort((a, b) => b[1] - a[1]).map(([t]) => Moteur.nommer(t)))];
      }
    };
  })();

  /* ---------- Métal liquide ----------
     Une sphère et des gouttes, en WebGL. Chacune rejoint l'élément de la page qui lui sert d'ancre :
     [data-orbe] pour la sphère, [data-goutte] pour les gouttes. */
  const Scene = (() => {
    const toile = $("liquide"), gl = toile.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    const rien = { reveiller() {}, onde() {}, lancer() {}, ouverture() {} };
    if (!gl) return rien;
    const programme = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
      gl.bindAttribLocation(p, 0, "n0"); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    const metal = programme(`
      attribute vec3 n0; uniform vec2 ecran, centre, souris, etire; uniform float R, T, amp, onde, graine; varying vec3 vN, vP;
      vec4 perm(vec4 x){ x = mod(x, 289.); return mod((x*34.+1.)*x, 289.); }
      float bruit(vec3 v){ const vec2 C = vec2(1./6., 1./3.); vec3 i = floor(v+dot(v,C.yyy)), x0 = v-i+dot(i,C.xxx), g = step(x0.yzx,x0.xyz), l = 1.-g, i1 = min(g.xyz,l.zxy), i2 = max(g.xyz,l.zxy);
        vec3 x1 = x0-i1+C.xxx, x2 = x0-i2+2.*C.xxx, x3 = x0-1.+3.*C.xxx; i = mod(i,289.);
        vec4 p = perm(perm(perm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.)), j = p-49.*floor(p/49.), a = floor(j/7.), b = floor(j-7.*a);
        vec4 x = a*(2./7.)+.5/7.-1., y = b*(2./7.)+.5/7.-1., h = 1.-abs(x)-abs(y), b0 = vec4(x.xy,y.xy), b1 = vec4(x.zw,y.zw), s0 = floor(b0)*2.+1., s1 = floor(b1)*2.+1., sh = -step(h,vec4(0.)), a0 = b0.xzyw+s0.xzyw*sh.xxyy, a1 = b1.xzyw+s1.xzyw*sh.zzww;
        vec3 p0 = vec3(a0.xy,h.x), p1 = vec3(a0.zw,h.y), p2 = vec3(a1.xy,h.z), p3 = vec3(a1.zw,h.w); vec4 n = 1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)); p0*=n.x; p1*=n.y; p2*=n.z; p3*=n.w;
        vec4 m = max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m*=m; return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3))); }
      vec3 forme(vec3 p){
        float d = amp*(bruit(p*.72+graine+vec3(0.,T*.2,T*.12))+bruit(p*1.25-graine-vec3(T*.16,0.,T*.12))*.32);
        float l = length(p.xy-vec2(.2,-.6)); d += .16*onde*sin(l*9.-(1.-onde)*22.)*exp(-l*.9);
        vec2 s = p.xy-souris; d += .16*exp(-dot(s,s)*3.5)*smoothstep(-.1,.5,p.z);
        vec3 q = p*(1.+d); q.xy += etire*dot(p.xy,etire); return q; }
      void main(){ vec3 n = normalize(n0), a = normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))), b = cross(n,a), q = forme(n);
        vN = normalize(cross(forme(normalize(n+a*.03))-q, forme(normalize(n+b*.03))-q)); if(dot(vN,n)<0.) vN = -vN; vP = q;
        vec2 e = vec2(centre.x+q.x*R, centre.y-q.y*R)/ecran; gl_Position = vec4(e.x*2.-1., 1.-e.y*2., -q.z*R*.0002, 1.); }`, `
      precision highp float; varying vec3 vN, vP; uniform float T, vif, graine;
      /* Reflets irisés : lagon, menthe, paille, orange, carmin, en aller-retour. */
      vec3 film(float t){ t = abs(fract(t*.5)*2.-1.)*4.;
        vec3 c = mix(vec3(0.,.36,.4), vec3(.36,.86,.74), smoothstep(0.,1.,t)); c = mix(c, vec3(1.,.88,.5), smoothstep(1.,2.,t)); c = mix(c, vec3(1.,.42,.16), smoothstep(2.,3.,t)); return mix(c, vec3(.78,.06,.2), smoothstep(3.,4.,t)); }
      void main(){ vec3 n = normalize(vN), r = reflect(vec3(0.,0.,-1.), n); float nv = max(n.z,0.), f = pow(1.-nv,3.);
        float ciel = smoothstep(-.75,.75, r.y+.22*sin(r.x*3.2+.6)), sol = exp(-pow((r.y+.12+.12*sin(r.x*4.))*4.5,2.));
        float l = mix(.16,1.,ciel)*(1.-.72*sol);
        float boite = smoothstep(.05,.0,abs(r.x+.45)-.17)*smoothstep(.06,.0,abs(r.y-.62)-.2), bande = smoothstep(.05,.0,abs(r.x-.72+.2*r.y)-.05);
        vec3 c = film(.55*r.y+.42*r.x+.9*nv+graine*.13+T*.035);
        c = mix(vec3(l)*vec3(.96,1.,.99), c*(.66+.5*l), vif*(.94-.35*f));
        c += vec3(1.)*(boite*.8+bande*.4)+f*.28; gl_FragColor = vec4(c,1.); }`);
    const ombre = programme("attribute vec3 n0; uniform vec2 ecran, centre, taille; varying vec2 v; void main(){ v = n0.xy; vec2 e = (centre+n0.xy*taille)/ecran; gl_Position = vec4(e.x*2.-1.,1.-e.y*2.,.9,1.); }",
      "precision mediump float; varying vec2 v; uniform vec4 teinte; void main(){ float a = max(0.,1.-length(v)); a = a*a*(3.-2.*a)*teinte.a; gl_FragColor = vec4(teinte.rgb*a,a); }");
    if (!metal || !ombre) return rien;
    document.body.classList.add("gl");

    const sphere = (m, n) => {
      const v = [], t = [];
      for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const a = (i / m) * 6.283185, b = (j / n) * 3.141593; v.push(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); }
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; t.push(a, b, a + 1, b, b + 1, a + 1); }
      const V = gl.createBuffer(), I = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, V); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), gl.STATIC_DRAW); return { V, I, n: t.length };
    };
    /* Quatre niveaux de finesse, du plus beau au plus léger : [sphère, gouttes, définition, gouttes par filet]. */
    const NIVEAUX = [[sphere(180, 120), sphere(40, 26), 1, 13], [sphere(110, 72), sphere(26, 17), 0.8, 10], [sphere(72, 48), sphere(18, 12), 0.6, 7], [sphere(56, 38), sphere(14, 10), 0.45, 5]];
    let endormi = false; const calme = () => endormi || statique();
    let niveau = 0, [fine, moyenne, qualite, filet] = NIVEAUX[0];
    const carre = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, carre); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const corps = (g) => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, vif: 0, g });
    const orbe = corps(0), gouttes = ELEMENTS.map((_, i) => corps(i * 1.7 + 3));
    let W = 0, H = 0, dpr = 1, id = 0, avant = 0, temps = 0, debut = 0, vues = 0, mauvais = 0, naissance = -1, tOnde = -9, agite = 0, tir = null, sx = -9, sy = -9, mx = -9, my = -9;

    /* Ressort : léger dépassement, comme une matière molle. */
    function ressort(o, x, y, r, dt, k = 90, c = 13) {
      if (calme()) { o.x = x; o.y = y; o.r = r; o.vx = o.vy = o.vr = 0; return; }
      const pas = Math.max(4, Math.ceil(dt / 0.0125)); for (let i = 0; i < pas; i++) { const h = dt / pas; o.vx += ((x - o.x) * k - o.vx * c) * h; o.vy += ((y - o.y) * k - o.vy * c) * h; o.vr += ((r - o.r) * k - o.vr * c) * h; o.x += o.vx * h; o.y += o.vy * h; o.r = Math.max(0, o.r + o.vr * h); }
    }
    const boule = (m, x, y, r, amp, vif, g, ex = 0, ey = 0, principal = false) => {
      if (r < 0.6) return; const u = metal.u;
      gl.uniform2f(u.centre, x, y); gl.uniform1f(u.R, r); gl.uniform1f(u.amp, amp); gl.uniform1f(u.vif, vif); gl.uniform1f(u.graine, g); gl.uniform2f(u.etire, ex, ey);
      gl.uniform2f(u.souris, principal ? sx : -9, principal ? sy : -9); gl.uniform1f(u.onde, principal && !calme() ? Math.max(0, 1 - (temps - tOnde) / 1.5) ** 1.5 : 0);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };
    const maille = (m) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.V); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.I); };
    const halo = (x, y, rx, ry, t) => { gl.uniform2f(ombre.u.centre, x, y); gl.uniform2f(ombre.u.taille, rx, ry); gl.uniform4f(ombre.u.teinte, ...t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

    function image(t) {
      id = 0; const ecart = t - avant, dt = borne(ecart / 1000, 0.001, 0.3), doux = Math.min(dt, 0.1), fixe = calme(); avant = t; if (!fixe) temps += dt;
      const vue = document.querySelector(".vue:not([hidden])"), nt = performance.now(), age = naissance < 0 ? 99 : Math.max(0, (nt - naissance) / 1000), reseau = vue.id === "vue-reseau", p = Reseau.passe(), depuis = p ? (nt - p.t) / 1000 : 0;
      const ancre = [...vue.querySelectorAll("[data-orbe]")].find((n) => n.offsetParent), b = ancre && ancre.getBoundingClientRect();
      /* Ouverture : la matière envahit l'écran, puis se rétracte. */
      if (age < 1.25 && !fixe) { const u = age / 1.25, e = u < 0.5 ? 16 * u ** 5 : 1 - (2 - 2 * u) ** 5 / 2; orbe.x = W / 2; orbe.y = H / 2; orbe.r = 6 + Math.hypot(W, H) * 0.66 * e; }
      else if (b) ressort(orbe, b.left + b.width / 2, b.top + b.height / 2, b.width / 2, dt, age < 3 ? 42 : 80, age < 3 ? 10 : 13);
      agite += ((tir ? 0.3 : 0) - agite) * doux * 5;

      const places = new Map(), noeudsDe = new Map(); vue.querySelectorAll("[data-goutte]").forEach((n) => { if (!n.hasAttribute("data-orbe")) { places.set(+n.dataset.goutte, n.getBoundingClientRect()); noeudsDe.set(+n.dataset.goutte, n); } });
      const boite = reseau && $("reseau").getBoundingClientRect(), petit = W < 760;
      gouttes.forEach((g, i) => {
        let x = orbe.x, y = orbe.y, r = 0, vif = 0;
        if (reseau && age > 1.5 + i * 0.05) {
          const o = Reseau.noeuds[i], actif = o.score > 0 && (fixe || depuis > 1), base = petit ? 6 : 11;
          x = boite.left + o.x; y = boite.top + o.y + (fixe ? 0 : Math.sin(temps * 0.9 + i * 1.9) * 3); r = actif ? base + (petit ? 5 : 10) * Math.min(1, 0.35 + o.score) : base * 0.8; vif = actif ? 1 : 0.06;
        } else if (places.has(i)) { const q = places.get(i); x = q.left + q.width / 2; y = q.top + q.height / 2; r = q.width / 2; const j = noeudsDe.get(i); vif = vue.id === "vue-competences" && !j.closest(".ignore") ? 1 : 0.06; r *= j.closest(".ignore") ? 0.6 : 1; }
        ressort(g, x, y, r, dt, 75 + (i % 5) * 9, 12); g.vif += (vif - g.vif) * (fixe ? 1 : Math.min(1, dt * 6));
      });
      /* La sphère suit le pointeur et se déforme vers lui. */
      const kx = fixe ? -9 : (mx - orbe.x) / Math.max(orbe.r, 1), ky = fixe ? -9 : (orbe.y - my) / Math.max(orbe.r, 1), loin = Math.hypot(kx, ky), kk = loin > 1 ? 1 / loin : 1;
      if (loin > 2.2 || age < 2) { sx += (-9 - sx) * doux * 2; sy += (-9 - sy) * doux * 2; } else { if (sx < -2) { sx = kx * kk; sy = ky * kk; } sx += (kx * kk - sx) * doux * 7; sy += (ky * kk - sy) * doux * 7; }

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(ombre.p); gl.uniform2f(ombre.u.ecran, W, H); gl.bindBuffer(gl.ARRAY_BUFFER, carre); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.depthMask(false);
      if (orbe.r < W) { if (orbe.r > 70) { halo(orbe.x - orbe.r * 0.5, orbe.y + orbe.r * 0.5, orbe.r * 1.9, orbe.r * 1.5, [0.2, 0.75, 0.68, 0.3]); halo(orbe.x + orbe.r * 0.6, orbe.y + orbe.r * 0.6, orbe.r * 1.8, orbe.r * 1.4, [1, 0.5, 0.2, 0.32]); } halo(orbe.x, orbe.y + orbe.r * 1.18, orbe.r * 1.05, orbe.r * 0.2, [0.05, 0.08, 0.07, 0.35]); }
      gl.disable(gl.BLEND); gl.depthMask(true);
      gl.useProgram(metal.p); gl.uniform2f(metal.u.ecran, W, H); gl.uniform1f(metal.u.T, temps);
      maille(fine); const ex = borne(orbe.vx / 5200, -0.4, 0.4), ey = borne(-orbe.vy / 5200, -0.4, 0.4);
      boule(fine, orbe.x, orbe.y, orbe.r, (orbe.r > 70 ? 0.21 : 0.1) + agite, 1, 0, ex, ey, true);
      maille(moyenne);
      gouttes.forEach((g) => boule(moyenne, g.x, g.y, g.r, 0.09, g.vif, g.g, borne(g.vx / 2200, -0.7, 0.7), borne(-g.vy / 2200, -0.7, 0.7)));
      /* Le métal coule de la sphère vers les éléments activés ; débit et taille selon le score. */
      if (reseau && p && (fixe || depuis > 0.75)) Reseau.noeuds.forEach((o, i) => {
        if (!o.score) return; const g = gouttes[i], n = filet, m = { x: (orbe.x + g.x) / 2, y: g.y };
        for (let k = 0; k < n; k++) {
          const u = fixe ? (k + 0.5) / n : ((k + temps * 1.1) % n) / n; if (!fixe && u > (depuis - 0.75) * 1.8) continue; const w = 1 - u;
          boule(moyenne, orbe.x * w * w + 2 * m.x * w * u + g.x * u * u, orbe.y * w * w + 2 * m.y * w * u + g.y * u * u, (petit ? 1.8 : 3.4) + o.score * (petit ? 4 : 9) * (0.6 + 0.4 * Math.cos(u * 6.28)), 0.05, 1, i + u * 2);
        }
      });
      /* La question : une goutte lancée du champ de saisie, absorbée par la sphère. */
      if (tir) {
        const u = (nt - tir.t) / 650;
        if (u >= 1) { tir = null; tOnde = temps; } else { const e = u * u * (3 - 2 * u), hx = tir.x + (orbe.x - tir.x) * 0.3, hy = Math.min(tir.y, orbe.y) - 60, w = 1 - e; boule(moyenne, tir.x * w * w + 2 * hx * w * e + orbe.x * e * e, tir.y * w * w + 2 * hy * w * e + orbe.y * e * e, (petit ? 11 : 19) * Math.min(1, u * 6), 0.2, 1, 5, 0.3, 0.1); }
      }
      /* Machine lente ou déjà occupée : on allège le métal plutôt que la fluidité. Au dernier niveau, il se redessine moins souvent. */
      if (fixe || age < 0.4 || !debut) { debut = t + 800; vues = 0; }
      else if (t > debut && ++vues && t - debut > 700) {
        const ips = vues * 1000 / (t - debut); debut = t; vues = 0;
        if (niveau < 3) { if (ips < 26) { niveau = ips < 12 ? 3 : niveau + 1; [fine, moyenne, qualite, filet] = NIVEAUX[niveau]; tailler(); } }
        /* Carte graphique saturée : le métal se fige, net, et ne se redessine que sur action. Le reste de la page demeure fluide. */
        else { mauvais = Math.max(0, mauvais + (ips < 7 ? 1 : -0.2)); if (mauvais >= 3) { endormi = true; tir = null; [fine, moyenne, qualite, filet] = NIVEAUX[1]; tailler(); return; } }
      }
      if (!fixe && !document.hidden) { if (niveau < 3) reveiller(); else setTimeout(reveiller, 30); }
    }
    const reveiller = () => { if (!id) id = requestAnimationFrame(image); };
    function tailler() { W = toile.clientWidth; H = toile.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2) * qualite; toile.width = W * dpr; toile.height = H * dpr; gl.viewport(0, 0, toile.width, toile.height); reveiller(); }
    new ResizeObserver(tailler).observe(toile); tailler();
    document.querySelectorAll(".vue").forEach((v) => v.addEventListener("scroll", reveiller, { passive: true }));
    addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; } }, { passive: true });
    addEventListener("pointerdown", (e) => { if (Math.hypot(e.clientX - orbe.x, e.clientY - orbe.y) < orbe.r) tOnde = temps; }, { passive: true });
    document.addEventListener("visibilitychange", () => { debut = 0; reveiller(); });
    return {
      reveiller,
      lancer() { if (calme()) return; const r = $("formulaire").lastElementChild.getBoundingClientRect(); tir = { t: performance.now(), x: r.left + r.width / 2, y: r.top }; },
      ouverture(attente) { naissance = performance.now() + (attente ? 1e6 : 0); }
    };
  })();
  new ResizeObserver(Reseau.mesurer).observe($("reseau"));
  document.fonts && document.fonts.ready.then(Reseau.mesurer);

  /* Ouverture : le nom occupe l'écran, puis rejoint sa place. Un clic ou une touche l'abrège. */
  if (!statique() && document.body.classList.contains("gl") && (!location.hash || location.hash === "#reseau")) {
    document.body.classList.add("ouverture");
    const h = $("nom"), jouer = () => {
      const r = h.getBoundingClientRect(), l = h.scrollWidth, k = (innerWidth * 0.9) / l;
      return h.animate([{ transform: `translate(${innerWidth * 0.05 - r.left}px,${innerHeight / 2 - r.top - (r.height * k) / 2}px) scale(${k})`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: `translate(${innerWidth * 0.05 - r.left}px,${innerHeight / 2 - r.top - (r.height * k) / 2}px) scale(${k})`, offset: 0.52, easing: "cubic-bezier(.7,0,.15,1)" }, { transform: "none", opacity: 1 }], { duration: 2500, fill: "backwards" });
    };
    let a = null;
    const finir = () => { document.body.classList.remove("ouverture"); }, abreger = () => { a && a.finish(); finir(); };
    Scene.ouverture(true);
    /* La police doit être là pour mesurer le nom, mais on n'attend pas plus d'une seconde. */
    Promise.race([document.fonts.load("400 40px Unbounded"), new Promise((r) => setTimeout(r, 1000))]).catch(() => {}).then(() => {
      Scene.ouverture(); if (document.body.classList.contains("ouverture")) { document.body.classList.add("joue"); a = jouer(); } setTimeout(finir, 1800);
    });
    for (const e of ["pointerdown", "keydown"]) addEventListener(e, abreger, { once: true });
  }
  /* Mobile : « Réseau » dans la navigation, ou un appui sur la sphère, déplie la vue. */
  const deplier = () => document.body.classList.remove("compact");
  $("coeur").addEventListener("click", deplier);
  $("nav").querySelector("a").addEventListener("click", deplier);
  const relancer = () => { Scene.reveiller(); Demos.demander(1); };
  $("pause").addEventListener("click", () => { fige = !fige; $("pause").setAttribute("aria-pressed", fige); relancer(); });
  const majPause = () => { $("pause").hidden = calme.matches; relancer(); };
  calme.addEventListener("change", majPause); majPause();

  /* ---------- Vues : une adresse par vue, sans défilement ---------- */
  const VUES = ["reseau", "projets", "parcours", "competences", "apropos", "contact"];
  function montrerEtape(id) {
    const e = parId(DATA.parcours, id), ensemble = !e.parallele && e.debut <= cdi.fin && e.fin >= cdi.debut;
    $("etape").replaceChildren(el("p", { class: "date" }, e.dates), el("h3", {}, e.titre), el("p", {}, e.lieu), ...(e.texte ? [el("p", {}, e.texte)] : []), ...(ensemble ? [el("p", { class: "ensemble" }, "En parallèle : CDI étudiant chez CERP Rouen")] : []));
    $("annee").replaceChildren("2", el("i", { "data-orbe": "" }), e.debut.slice(2, 4));
  }
  const marquer = (liens, h) => liens.forEach((a) => (a.getAttribute("href") === h ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  let projet = DATA.projets[0].id, etape = "chu";
  function ouvrir(hash, viser) {
    const m = /^#(?:(projet|parcours)-(.+)|(.+))$/.exec(hash) || [];
    let vue = m[1] === "projet" ? "projets" : m[1] || m[3];
    if (m[1] === "projet" && parId(DATA.projets, m[2])) projet = m[2];
    if (m[1] === "parcours" && parId(DATA.parcours, m[2])) etape = m[2];
    if (!VUES.includes(vue)) { if (hash && hash !== "#") return; vue = "reseau"; }
    document.body.dataset.vue = vue;
    for (const v of VUES) $("vue-" + v).hidden = v !== vue;
    marquer($("nav").querySelectorAll("a"), "#" + vue);
    for (const p of DATA.projets) $("fiche-" + p.id).hidden = p.id !== projet;
    marquer($("choix-projets").querySelectorAll("a"), "#projet-" + projet);
    /* La sphère se pose sur le projet choisi. */
    $("choix-projets").querySelectorAll("a").forEach((x) => x.firstChild.toggleAttribute("data-orbe", x.hasAttribute("aria-current")));
    marquer(frise.querySelectorAll("a"), "#parcours-" + etape); montrerEtape(etape);
    montrerDemo();
    if (viser) $("t-" + vue).focus({ preventScroll: true });
    relancer();
  }
  /* Projets : la démo, ou le schéma d'architecture. */
  let essai = true;
  const montrerDemo = () => { document.body.classList.toggle("schemas", !essai); Demos.montrer(document.body.dataset.vue === "projets" && essai ? projet : null); };
  const modes = [bouton("Essayer", () => basculer(true)), bouton("Voir le schéma", () => basculer(false))];
  const basculer = (v) => { essai = v; presser(modes, modes[v ? 0 : 1]); montrerDemo(); };
  $("modes").append(...modes); presser(modes, modes[0]);
  let depuisChat = false;
  const naviguer = (h) => { if (location.hash === h) ouvrir(h, true); else { depuisChat = true; location.hash = h; } };
  addEventListener("popstate", () => { ouvrir(location.hash, depuisChat); depuisChat = false; });
  /* Flèches du clavier dans les listes de projets et d'étapes. */
  for (const z of [$("choix-projets"), frise]) z.addEventListener("keydown", (e) => {
    const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!s) return;
    const l = [...z.querySelectorAll("a")], a = l[(l.indexOf(document.activeElement) + s + l.length) % l.length]; e.preventDefault(); a.focus(); location.hash = a.getAttribute("href");
  });

  /* ---------- Chat ---------- */
  const fil = $("fil");
  const LIENS = { mail: ["M’écrire", mailto], linkedin: ["LinkedIn", I.linkedin], "#projets": ["Essayer les projets"], "#parcours": ["Ouvrir le parcours"], "#competences": ["Comparer avec votre offre"], "#apropos": ["Ouvrir à propos"], "#contact": ["Ouvrir le contact"] };
  function lien(l) {
    const p = parId(DATA.projets, l.replace("#projet-", "")), [t, h] = LIENS[l] || [p && l.startsWith("#projet-") ? "Essayer : " + p.court : "Ouvrir dans le parcours"];
    const a = el("a", { href: h || l }, t); if (l[0] === "#") a.addEventListener("click", (e) => { e.preventDefault(); naviguer(l); }); return a;
  }
  /* Les mots apparaissent un à un. Le texte complet est dans la page dès le départ. */
  function dicter(noeud) {
    if (statique()) return;
    const textes = [], w = document.createTreeWalker(noeud, NodeFilter.SHOW_TEXT); let k = 0;
    while (w.nextNode()) textes.push(w.currentNode);
    for (const t of textes) t.replaceWith(...t.data.split(/(?<= )/).map((m) => el("span", { class: "mot", style: `animation-delay:${Math.min(k++ * 16, 1300)}ms` }, m)));
  }
  function dire(r, voisins) {
    const m = el("div", { class: "lui" });
    m.append(el("p", {}, r.id === "cv" && I.cv ? r.texteAvecCv : r.texte));
    if (r.liste) m.append(el("ul", {}, ...r.liste.map((x) => el("li", {}, x))));
    if (r.suite) m.append(el("p", {}, r.suite));
    if (r.liens) m.append(el("p", { class: "liens" }, ...r.liens.map(lien)));
    if (voisins && voisins.length) {
      const p = el("p", { class: "proches" }, "Les plus proches : ");
      voisins.forEach((v, i) => { const e = parId(ELEMENTS, v.id), a = el("a", { href: e.ancre }, e.court); a.addEventListener("click", (x) => { x.preventDefault(); naviguer(e.ancre); }); p.append(i ? ", " : "", a, " ", el("b", {}, pourcent(v.score))); });
      m.append(p);
    }
    dicter(m); fil.append(m);
  }
  let attente = 0;
  function poser(question, { defiler = true, rester = false } = {}) {
    question = question.trim(); if (!question) return;
    clearTimeout(attente);
    if (innerWidth <= 900) rester = false; // le chat n'est visible que dans la vue Réseau
    const t0 = performance.now(), { reponse, voisins, vecteur } = interroger(question), ms = performance.now() - t0;
    const moi = el("p", { class: "moi" }, question), lus = Moteur.analyser(question, indexReponses); fil.append(moi);
    if (lus.length) fil.append(el("p", { class: "lecture" }, el("span", {}, "Mots lus"), ...lus.map((m) => el("span", { class: m.connu ? "jeton" : "jeton inconnu", style: `--p:${Math.min(1, m.poids).toFixed(2)}` }, m.mot + " ", el("b", {}, m.connu ? pourcent(m.poids) : "inconnu")))));
    dire(reponse || { texte: DATA.chat.inconnu, liens: ["mail", "linkedin"] }, voisins);
    if (defiler) document.body.classList.add("compact");
    if (defiler && document.body.dataset.vue !== "reseau" && !rester) { history.pushState(null, "", "#reseau"); ouvrir("#reseau"); }
    if (defiler) fil.scrollTo({ top: moi.offsetTop - 14, behavior: statique() ? "auto" : "smooth" });
    if (defiler) Scene.lancer();
    const actifs = Reseau.propager(voisins, vecteur);
    $("etat").textContent = voisins.length
      ? `Rapproché par : ${actifs.slice(0, 4).join(", ")}. Le métal coule vers les éléments les plus proches de la question et de sa réponse, score de 0 à 1. Calculé en ${ms.toFixed(1).replace(".", ",")} ms.`
      : "Aucun projet ni expérience n’est activé par cette question.";
    if (defiler && !rester) {
      /* « Ouvre… », « montre… » : l'agent ouvre lui-même la vue. */
      const l = reponse && /^\s*(ouvre|affiche|montre|va |open|show|go )/i.test(question) && (reponse.liens || []).find((x) => x[0] === "#");
      if (l) attente = setTimeout(() => naviguer(l), statique() ? 0 : 1900);
    }
    relancer();
  }
  dire({ texte: DATA.chat.accueil });
  { const b = el("button", { type: "button", class: "vedette" }, "Comparer avec votre offre"); b.addEventListener("click", () => naviguer("#competences")); $("suggestions").append(b); }
  for (const s of DATA.chat.suggestions) { const b = el("button", { type: "button" }, s); b.addEventListener("click", () => poser(s)); $("suggestions").append(b); }
  ouvrir(location.hash, false);
  poser(DATA.chat.exemple, { defiler: false }); // l'interface s'ouvre sur une première réponse
  document.querySelector(".evite").addEventListener("click", (e) => { e.preventDefault(); $("question").focus(); });
  $("formulaire").addEventListener("submit", (e) => { e.preventDefault(); poser($("question").value); $("question").value = ""; });
}
