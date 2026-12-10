const L$ = window.L;
// Mon suivi GTA 6 — carte de Leonida
// Progression stockée dans le navigateur (localStorage).
(async function () {
  const CLE = "gta6-suivi-v1";
  const etat = Object.assign(
    { trouves: {}, perso: [], masquees: [], masquerTrouves: false },
    JSON.parse(localStorage.getItem(CLE) || "{}")
  );
  const sauver = () => localStorage.setItem(CLE, JSON.stringify(etat));

  const donnees = await fetch("data/lieux.json").then((r) => r.json());
  const { largeur: L, hauteur: H, image } = donnees.carte;
  const cats = Object.fromEntries(donnees.categories.map((c) => [c.id, c]));

  // Carte : coordonnées (x, y) avec l'origine en haut à gauche de l'image
  const carte = L_init();
  function L_init() {
    const m = L$.map("carte", { crs: L$.CRS.Simple, minZoom: -1, maxZoom: 3, zoomSnap: 0.25, attributionControl: false });
    const bornes = [[0, 0], [H, L]];
    L$.imageOverlay(image, bornes).addTo(m);
    m.fitBounds(bornes);
    m.setMaxBounds([[-H * 0.25, -L * 0.25], [H * 1.25, L * 1.25]]);
    return m;
  }
  const versLatLng = (x, y) => [H - y, x];
  const depuisLatLng = (ll) => ({ x: Math.round(ll.lng), y: Math.round(H - ll.lat) });

  const tousLieux = () => donnees.lieux.concat(etat.perso);
  const marqueurs = new Map();
  const calque = L$.layerGroup().addTo(carte);

  function icone(lieu) {
    const c = cats[lieu.categorie] || { couleur: "#ccc", icone: "?" };
    return L$.divIcon({
      className: "",
      html: `<div class="marqueur${etat.trouves[lieu.id] ? " trouve" : ""}" style="background:${c.couleur};position:relative">${c.icone}</div>`,
      iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -14],
    });
  }

  const echap = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  function contenuPopup(lieu) {
    const c = cats[lieu.categorie];
    const perso = etat.perso.some((p) => p.id === lieu.id);
    const div = document.createElement("div");
    div.className = "popup";
    div.innerHTML = `
      <h4>${echap(lieu.nom)}</h4>
      <div class="cat">${echap(c ? c.nom : lieu.categorie)}${lieu.region ? " · " + echap(lieu.region) : ""}${perso ? " · ajouté par moi" : ""}</div>
      ${lieu.description ? `<p>${echap(lieu.description)}</p>` : ""}
      <label class="ligne"><input type="checkbox" ${etat.trouves[lieu.id] ? "checked" : ""}> Trouvé / terminé</label>
      <div class="ligne">
        <button data-action="copier">Copier en JSON</button>
        ${perso ? '<button data-action="supprimer" class="danger">Supprimer</button>' : ""}
      </div>`;
    div.querySelector("input").addEventListener("change", (e) => basculer(lieu.id, e.target.checked));
    div.querySelector('[data-action="copier"]').addEventListener("click", (e) => {
      navigator.clipboard.writeText(JSON.stringify(lieu));
      e.target.textContent = "Copié !";
    });
    const sup = div.querySelector('[data-action="supprimer"]');
    if (sup) sup.addEventListener("click", () => {
      etat.perso = etat.perso.filter((p) => p.id !== lieu.id);
      delete etat.trouves[lieu.id];
      sauver(); carte.closePopup(); rafraichir();
    });
    return div;
  }

  function basculer(id, valeur) {
    if (valeur) etat.trouves[id] = true; else delete etat.trouves[id];
    sauver();
    const m = marqueurs.get(id);
    if (m) m.setIcon(icone(m.lieu));
    if (m && m.isPopupOpen()) { const cb = m.getPopup().getElement()?.querySelector("input"); if (cb) cb.checked = valeur; }
    rafraichirCompteurs();
    if (etat.masquerTrouves && valeur) { carte.closePopup(); rafraichirMarqueurs(); }
  }

  const recherche = document.getElementById("recherche");
  function visible(lieu) {
    if (etat.masquees.includes(lieu.categorie)) return false;
    if (etat.masquerTrouves && etat.trouves[lieu.id]) return false;
    const q = recherche.value.trim().toLowerCase();
    if (q && !(`${lieu.nom} ${lieu.description || ""}`.toLowerCase().includes(q))) return false;
    return true;
  }

  const aPosition = (l) => Number.isFinite(l.x) && Number.isFinite(l.y);
  function rafraichirMarqueurs() {
    calque.clearLayers();
    marqueurs.clear();
    for (const lieu of tousLieux()) {
      if (!aPosition(lieu) || !visible(lieu)) continue;
      const m = L$.marker(versLatLng(lieu.x, lieu.y), { icon: icone(lieu), title: lieu.nom });
      m.lieu = lieu;
      m.bindPopup(() => contenuPopup(lieu));
      m.addTo(calque);
      marqueurs.set(lieu.id, m);
    }
  }

  const ulCats = document.getElementById("categories");
  const ouvertes = new Set();
  function rafraichirCompteurs() {
    const lieux = tousLieux();
    const total = lieux.length;
    const faits = lieux.filter((l) => etat.trouves[l.id]).length;
    document.getElementById("barre-globale").style.width = total ? `${(100 * faits) / total}%` : "0";
    document.getElementById("texte-global").textContent = `${faits} / ${total} terminés (${total ? Math.round((100 * faits) / total) : 0} %)`;

    ulCats.innerHTML = "";
    const q = recherche.value.trim().toLowerCase();
    for (const c of donnees.categories) {
      const liste = lieux.filter((l) => l.categorie === c.id);
      const n = liste.filter((l) => etat.trouves[l.id]).length;
      const li = document.createElement("li");
      li.className = (etat.masquees.includes(c.id) ? "masquee " : "") + (ouvertes.has(c.id) ? "ouverte" : "");
      li.innerHTML = `
        <span class="pastille" style="background:${c.couleur}" title="Afficher / masquer sur la carte">${c.icone}</span>
        <span class="nom" title="Voir la liste">${echap(c.nom)} <small>${ouvertes.has(c.id) ? "▾" : "▸"}</small></span>
        <span class="compte">${n} / ${liste.length}</span>
        <div class="mini"><div style="width:${liste.length ? (100 * n) / liste.length : 0}%;background:${c.couleur}"></div></div>`;
      li.querySelector(".pastille").addEventListener("click", () => {
        etat.masquees = etat.masquees.includes(c.id) ? etat.masquees.filter((x) => x !== c.id) : [...etat.masquees, c.id];
        sauver(); rafraichir();
      });
      li.querySelector(".nom").addEventListener("click", () => {
        ouvertes.has(c.id) ? ouvertes.delete(c.id) : ouvertes.add(c.id);
        rafraichirCompteurs();
      });
      if (ouvertes.has(c.id)) {
        const sous = document.createElement("ul");
        sous.className = "items";
        const tries = liste
          .filter((l) => !q || `${l.nom} ${l.region || ""} ${l.description || ""}`.toLowerCase().includes(q))
          .sort((a, b) => (a.region || "~").localeCompare(b.region || "~") || a.nom.localeCompare(b.nom));
        if (!tries.length) sous.innerHTML = '<li class="vide">Rien ici pour l\'instant.</li>';
        for (const l of tries) {
          const item = document.createElement("li");
          item.className = etat.trouves[l.id] ? "fait" : "";
          item.innerHTML = `<label><input type="checkbox" ${etat.trouves[l.id] ? "checked" : ""}> <span>${echap(l.nom)}${l.region ? `<em>${echap(l.region)}</em>` : ""}</span></label>${aPosition(l) ? '<button title="Voir sur la carte">📍</button>' : ""}`;
          item.querySelector("input").addEventListener("change", (e) => basculer(l.id, e.target.checked));
          const voir = item.querySelector("button");
          if (voir) voir.addEventListener("click", () => {
            if (etat.masquees.includes(l.categorie)) { etat.masquees = etat.masquees.filter((x) => x !== l.categorie); sauver(); rafraichir(); }
            if (!marqueurs.has(l.id)) { etat.masquerTrouves = false; masquerTrouves.checked = false; sauver(); rafraichirMarqueurs(); }
            carte.flyTo(versLatLng(l.x, l.y), 1.5);
            marqueurs.get(l.id)?.openPopup();
            document.body.classList.remove("panneau-ouvert");
          });
          sous.appendChild(item);
        }
        li.appendChild(sous);
      }
      ulCats.appendChild(li);
    }
  }

  function rafraichir() { rafraichirMarqueurs(); rafraichirCompteurs(); }

  // Contrôles du panneau
  const masquerTrouves = document.getElementById("masquer-trouves");
  masquerTrouves.checked = etat.masquerTrouves;
  masquerTrouves.addEventListener("change", () => { etat.masquerTrouves = masquerTrouves.checked; sauver(); rafraichirMarqueurs(); });
  recherche.addEventListener("input", rafraichir);
  document.getElementById("tout-afficher").onclick = () => { etat.masquees = []; sauver(); rafraichir(); };
  document.getElementById("tout-masquer").onclick = () => { etat.masquees = donnees.categories.map((c) => c.id); sauver(); rafraichir(); };

  document.getElementById("exporter").onclick = () => {
    const blob = new Blob([JSON.stringify(etat, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gta6-progression-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  document.getElementById("importer").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const lu = JSON.parse(await f.text());
      if (typeof lu !== "object" || !lu.trouves) throw new Error();
      Object.assign(etat, { trouves: {}, perso: [], masquees: [], masquerTrouves: false }, lu);
      sauver(); masquerTrouves.checked = etat.masquerTrouves; rafraichir();
    } catch { alert("Ce fichier n'est pas une sauvegarde valide."); }
    e.target.value = "";
  };
  document.getElementById("reinitialiser").onclick = () => {
    if (!confirm("Effacer toute ta progression et tes marqueurs perso ?")) return;
    Object.assign(etat, { trouves: {}, perso: [], masquees: [], masquerTrouves: false });
    sauver(); masquerTrouves.checked = false; rafraichir();
  };

  // Mode ajout de marqueurs perso
  const modeAjout = document.getElementById("mode-ajout");
  modeAjout.addEventListener("change", () => document.body.classList.toggle("mode-ajout", modeAjout.checked));
  const dlg = document.getElementById("dialogue-ajout");
  const sel = dlg.querySelector('select[name="categorie"]');
  sel.innerHTML = donnees.categories.map((c) => `<option value="${c.id}">${echap(c.nom)}</option>`).join("");
  const selRegion = dlg.querySelector('select[name="region"]');
  selRegion.innerHTML = '<option value="">—</option>' + (donnees.regions || []).map((r) => `<option>${echap(r)}</option>`).join("");
  let pointEnCours = null;
  carte.on("click", (e) => {
    if (!modeAjout.checked) return;
    pointEnCours = depuisLatLng(e.latlng);
    dlg.querySelector(".coords").textContent = `Position : x ${pointEnCours.x}, y ${pointEnCours.y}`;
    dlg.querySelector("form").reset();
    dlg.showModal();
  });
  dlg.addEventListener("close", () => {
    if (dlg.returnValue !== "ok" || !pointEnCours) return;
    const f = dlg.querySelector("form");
    etat.perso.push({
      id: "perso-" + Date.now().toString(36),
      categorie: f.categorie.value,
      nom: f.nom.value.trim(),
      description: f.description.value.trim(),
      region: f.region.value || undefined,
      ...pointEnCours,
    });
    sauver(); rafraichir();
  });

  // Panneau sur mobile
  document.getElementById("bascule-panneau").onclick = () => {
    document.body.classList.toggle("panneau-ouvert");
    setTimeout(() => carte.invalidateSize(), 300);
  };

  rafraichir();
})();
