/* =========================================================================
   main.js : rendu dynamique et interactions du portfolio (multi-pages)
   Aucune dépendance externe. Compatible avec une CSP stricte (pas d'inline).
   Chaque module ne s'active que si les éléments de sa page sont présents.
   ========================================================================= */
(function () {
  "use strict";

  var D = window.PORTFOLIO;
  if (!D) { return; }

  document.documentElement.classList.remove("no-js");

  /* ---------------------------------------------------------------------
     Utilitaires
     --------------------------------------------------------------------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function computeAge(iso) {
    var b = new Date(iso + "T00:00:00");
    var n = new Date();
    var age = n.getFullYear() - b.getFullYear();
    var m = n.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < b.getDate())) { age--; }
    return age;
  }

  function formatDate(iso) {
    if (!iso) { return ""; }
    return new Date(iso + "T00:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  }

  /* Une page préchargée (prerender) n'est pas encore visible : on attend
     qu'elle le devienne avant de lancer les animations. */
  function whenShown(fn) {
    if (document.prerendering) {
      document.addEventListener("prerenderingchange", fn, { once: true });
    } else {
      fn();
    }
  }

  /* Mise à jour du DOM animée si le navigateur gère les View Transitions */
  function withTransition(update, prepare) {
    if (reduceMotion || typeof document.startViewTransition !== "function") { update(); return; }
    var cleanup = prepare ? prepare() : null;
    var t = document.startViewTransition(update);
    t.finished.then(function () { if (cleanup) { cleanup(); } }, function () { if (cleanup) { cleanup(); } });
  }

  // iOS n'applique :active qu'avec un écouteur tactile : retour visuel dès l'appui
  document.addEventListener("touchstart", function () {}, { passive: true });

  var AGE = computeAge(D.profile.birthDate);
  var E5 = D.projects.filter(function (p) { return p.exam === "e5"; });
  var E6 = D.projects.filter(function (p) { return p.exam === "e6"; });
  var DOC_COUNT = D.projects.reduce(function (n, p) { return n + p.docs.length; }, 0) + 2; // + veille + fiche de situation

  function projectUrl(id) {
    var p = D.projects.filter(function (x) { return x.id === id; })[0];
    return p ? "/" + p.exam + "#proj-" + p.id : null;
  }

  /* Pictogrammes des domaines (trait blanc, 24 × 24) */
  var ICONS = {
    reseau: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-3h14v3"/>',
    securite: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    systeme: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
    supervision: '<path d="M3 12h4l3-7 4 14 3-7h4"/>'
  };
  function icon(cat) {
    return '<svg class="project__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[cat] || ICONS.reseau) + "</svg>";
  }

  /* ---------------------------------------------------------------------
     Documents : lien local si le fichier existe dans /docs, sinon Notion
     --------------------------------------------------------------------- */
  var docCache = {};
  function fileExists(path) {
    if (!docCache[path]) {
      if (location.protocol === "file:") {
        docCache[path] = Promise.resolve(false);
      } else {
        docCache[path] = fetch("/" + path.replace(/^\//, ""), { method: "HEAD", cache: "no-store" })
          .then(function (r) {
            var type = r.headers.get("content-type") || "";
            return r.ok && type.indexOf("text/html") === -1; // une page 404 HTML n'est pas un document
          })
          .catch(function () { return false; });
      }
    }
    return docCache[path];
  }

  function docHTML(doc, fallback) {
    var t = doc.type.toLowerCase();
    return '<a class="doc" href="' + esc(fallback) + '" target="_blank" rel="noopener" ' +
      'data-file="' + esc(doc.file) + '">' +
      '<span class="doc__type doc__type--' + esc(t) + '">' + esc(doc.type) + "</span>" +
      '<span class="doc__label">' + esc(doc.label) + "</span>" +
      '<span class="doc__arrow" aria-hidden="true">↗</span></a>';
  }

  function resolveDocs(root) {
    $$("a.doc[data-file]", root).forEach(function (a) {
      var file = a.getAttribute("data-file");
      a.classList.add("doc--notion");
      a.setAttribute("title", "Document consultable sur la page Notion d'origine");
      fileExists(file).then(function (ok) {
        if (ok) {
          a.href = "/" + file.replace(/^\//, "");
          a.classList.remove("doc--notion");
          a.setAttribute("title", "Ouvrir le document");
        }
      });
    });
  }

  /* ---------------------------------------------------------------------
     Rendu du contenu (selon la page)
     --------------------------------------------------------------------- */
  function renderList(id, list) {
    var el = document.getElementById(id);
    if (el) { el.innerHTML = list.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join(""); }
  }

  function projectHTML(p) {
    var cat = D.categories[p.category];
    var fallback = D.notion[p.exam];
    var situation = "";
    if (p.situation) {
      situation =
        '<div class="situation">' +
          '<div class="situation__block"><p class="situation__label">Contexte</p><p>' + esc(p.situation.contexte) + "</p></div>" +
          '<div class="situation__block"><p class="situation__label">Compétences mobilisées</p><ul>' +
            p.situation.competences.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") +
          "</ul></div>" +
          '<div class="situation__block"><p class="situation__label">Résultats obtenus</p><p>' + esc(p.situation.resultats) + "</p></div>" +
        "</div>";
    }
    return (
      '<article class="project reveal" id="proj-' + esc(p.id) + '" data-id="' + esc(p.id) + '" data-category="' + esc(p.category) + '">' +
        '<div class="project__visual">' + icon(p.category) + '<span class="project__id">' + esc(p.id) + "</span></div>" +
        '<div class="project__body">' +
          '<div class="project__top">' +
            '<span class="project__cat">' + esc(cat.label) + "</span>" +
            '<button class="check" type="button" aria-pressed="false" data-read="' + esc(p.id) + '" aria-label="Marquer la mission ' + esc(p.id) + ' comme consultée"></button>' +
          "</div>" +
          "<h3>" + esc(p.title) + "</h3>" +
          '<p class="project__summary">' + esc(p.summary) + "</p>" +
          situation +
          '<ul class="tags">' + p.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
          '<div class="project__docs">' + p.docs.map(function (d) { return docHTML(d, fallback); }).join("") + "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function renderCerts() {
    var wrap = document.getElementById("certs");
    if (!wrap) { return; }
    wrap.innerHTML = D.certifications.map(function (c, i) {
      var date = c.date ? "Obtenue le " + formatDate(c.date) : "Certificat de réussite";
      return (
        '<button class="cert reveal" type="button" data-index="' + i + '" data-group="' + esc(c.group) + '" aria-label="Afficher le certificat ' + esc(c.title) + '">' +
          '<span class="cert__thumb"><img src="/' + esc(c.img) + '" alt="" loading="lazy" decoding="async" width="400" height="300"></span>' +
          '<span class="cert__body">' +
            '<span class="cert__issuer">' + esc(c.issuer) + "</span>" +
            '<span class="cert__title">' + esc(c.title) + "</span>" +
            '<span class="cert__date">' + esc(date) + "</span>" +
          "</span>" +
        "</button>"
      );
    }).join("");
    ["all", "reseau", "ia"].forEach(function (g) {
      var el = $('[data-cert-count="' + g + '"]');
      if (!el) { return; }
      el.textContent = g === "all" ? D.certifications.length : D.certifications.filter(function (c) { return c.group === g; }).length;
    });
  }

  function renderCommon() {
    $$("[data-age]").forEach(function (el) { el.textContent = AGE; });
    var y = document.getElementById("year");
    if (y) { y.textContent = new Date().getFullYear(); }

    var counts = { e5: E5.length, e6: E6.length, certs: D.certifications.length };
    $$("[data-tile-count]").forEach(function (el) { el.textContent = counts[el.getAttribute("data-tile-count")]; });

    var vt = document.getElementById("veilleTitle");
    if (vt) { vt.textContent = D.veille.title; }

    $$("[data-doc]").forEach(function (row) {
      var key = row.getAttribute("data-doc");
      if (key === "veille") { row.innerHTML = docHTML(D.veille.doc, D.notion.veille); }
      if (key === "ficheSituation") { row.innerHTML = docHTML(D.ficheSituation, D.notion.home); }
    });

    // Preuves des compétences : liens vers la mission, sur sa page
    $$(".proofs[data-proofs]").forEach(function (el) {
      el.innerHTML = el.getAttribute("data-proofs").split(",").map(function (id) {
        id = id.trim();
        if (id === "CERT") { return '<a class="proof" href="/certifications">Certif.</a>'; }
        var url = projectUrl(id);
        return url ? '<a class="proof" href="' + url + '">' + esc(id) + "</a>" : "";
      }).join("");
    });

    // Contact (pied de page) : n'apparaît que si au moins un lien est configuré
    var links = document.getElementById("contactLinks");
    var c = D.contact || {};
    var html = "";
    if (c.email) { html += '<a class="btn btn--primary btn--sm" href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>"; }
    if (c.linkedin) { html += '<a class="btn btn--light btn--sm" href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">LinkedIn ↗</a>'; }
    if (c.github) { html += '<a class="btn btn--light btn--sm" href="' + esc(c.github) + '" target="_blank" rel="noopener">GitHub ↗</a>'; }
    if (links && html) { links.innerHTML = html; links.hidden = false; }
  }

  renderList("e5Skills", D.e5Skills);
  renderList("e6Skills", D.e6Skills);
  var e5El = document.getElementById("e5Projects");
  var e6El = document.getElementById("e6Projects");
  if (e5El) { e5El.innerHTML = E5.map(projectHTML).join(""); }
  if (e6El) { e6El.innerHTML = E6.map(projectHTML).join(""); }
  renderCerts();
  renderCommon();
  resolveDocs(document);

  /* ---------------------------------------------------------------------
     Progression de lecture des missions (mémorisée sur l'appareil)
     --------------------------------------------------------------------- */
  var READ_KEY = "portfolio:missions-lues";
  function loadRead() {
    try { return JSON.parse(localStorage.getItem(READ_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveRead(list) {
    try { localStorage.setItem(READ_KEY, JSON.stringify(list)); } catch (e) { /* navigation privée */ }
  }
  var readList = loadRead();

  function updateReadUI() {
    $$(".check[data-read]").forEach(function (b) {
      b.setAttribute("aria-pressed", readList.indexOf(b.getAttribute("data-read")) !== -1 ? "true" : "false");
    });
    $$("[data-readbar]").forEach(function (bar) {
      var exam = bar.getAttribute("data-readbar");
      var ids = (exam === "e6" ? E6 : E5).map(function (p) { return p.id; });
      var done = ids.filter(function (id) { return readList.indexOf(id) !== -1; }).length;
      var pct = ids.length ? Math.round(done / ids.length * 100) : 0;
      $(".readbar__pct", bar).textContent = pct + "%";
      $(".readbar__fill", bar).style.transform = "scaleX(" + (pct / 100) + ")";
      $(".readbar__count", bar).textContent = done + " / " + ids.length + (done > 1 ? " consultées" : " consultée");
      bar.classList.toggle("is-done", done === ids.length && ids.length > 0);
    });
  }
  function setRead(id, on) {
    var i = readList.indexOf(id);
    if (on && i === -1) { readList.push(id); }
    if (!on && i !== -1) { readList.splice(i, 1); }
    saveRead(readList);
    updateReadUI();
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".check[data-read]");
    if (btn) { setRead(btn.getAttribute("data-read"), btn.getAttribute("aria-pressed") !== "true"); return; }
    // ouvrir un document d'une mission la compte comme consultée
    var doc = e.target.closest(".project .doc");
    if (doc) { setRead(doc.closest(".project").getAttribute("data-id"), true); }
  });
  window.addEventListener("storage", function (e) { if (e.key === READ_KEY) { readList = loadRead(); updateReadUI(); } });
  updateReadUI();

  /* ---------------------------------------------------------------------
     Arrivée sur une mission précise (#proj-E5-03) : défilement + halo
     --------------------------------------------------------------------- */
  function flashProject(el) {
    el.classList.remove("is-flash");
    void el.offsetWidth; // relance l'animation
    el.classList.add("is-flash");
  }
  function focusHashProject() {
    var m = /^#proj-(E\d-\d{2})$/.exec(location.hash);
    if (!m) { return; }
    var el = document.getElementById("proj-" + m[1]);
    if (!el) { return; }
    el.classList.add("is-visible");
    el.scrollIntoView({ behavior: "auto", block: "center" });
    whenShown(function () { setTimeout(function () { flashProject(el); }, 250); });
  }
  focusHashProject();
  window.addEventListener("hashchange", focusHashProject);

  /* ---------------------------------------------------------------------
     Filtres (contrôle segmenté) : les cartes glissent jusqu'à leur place
     --------------------------------------------------------------------- */
  $$(".seg").forEach(function (group) {
    $$(".seg__btn", group).forEach(function (b) { b.setAttribute("aria-pressed", b.classList.contains("is-active") ? "true" : "false"); });
    group.addEventListener("click", function (e) {
      var btn = e.target.closest(".seg__btn");
      if (!btn || btn.classList.contains("is-active")) { return; }

      var isCert = btn.hasAttribute("data-cert-filter");
      var value = btn.getAttribute(isCert ? "data-cert-filter" : "data-filter");
      var items = isCert ? $$("#certs .cert") : $$("#e5Projects .project");
      var attr = isCert ? "data-group" : "data-category";

      withTransition(function () {
        $$(".seg__btn", group).forEach(function (b) { b.classList.remove("is-active"); b.setAttribute("aria-pressed", "false"); });
        btn.classList.add("is-active");
        btn.setAttribute("aria-pressed", "true");
        items.forEach(function (it) {
          it.classList.toggle("is-hidden", value !== "all" && it.getAttribute(attr) !== value);
          it.classList.add("is-visible");
        });
      }, function () {
        // un nom unique par carte, le temps de la transition seulement
        items.forEach(function (it, i) {
          it.style.viewTransitionName = "item-" + i;
          it.style.viewTransitionClass = "card-move";
        });
        return function () { items.forEach(function (it) { it.style.viewTransitionName = ""; it.style.viewTransitionClass = ""; }); };
      });
    });
  });

  /* ---------------------------------------------------------------------
     Visionneuse : se matérialise depuis la carte touchée et y retourne
     --------------------------------------------------------------------- */
  var lb = document.getElementById("lightbox");
  var certsEl = document.getElementById("certs");
  if (lb && certsEl) {
    var lbIndex = 0;
    var originCard = null;
    var closeTimer = 0;

    var visibleIdx = function () {
      return $$("#certs .cert:not(.is-hidden)").map(function (c) { return +c.getAttribute("data-index"); });
    };
    var fill = function (i) {
      var c = D.certifications[i];
      if (!c) { return; }
      lbIndex = i;
      $("#lbTitle").textContent = c.title;
      $("#lbIssuer").textContent = c.issuer + (c.date ? " · " + formatDate(c.date) : "");
      var img = $("#lbImg");
      img.src = "/" + c.img;
      img.alt = "Certificat : " + c.title;
      $("#lbDetails").innerHTML = (c.details || []).map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("");
      var list = visibleIdx();
      $("#lbPos").textContent = (list.indexOf(i) + 1) + " / " + list.length;
    };
    var step = function (dir) {
      var list = visibleIdx();
      var pos = list.indexOf(lbIndex);
      var next = list[(pos + dir + list.length) % list.length];
      fill(next);
      originCard = $('#certs .cert[data-index="' + next + '"]');
    };
    // origine de l'animation = centre de la carte, exprimé dans le repère de la visionneuse
    var setOrigin = function () {
      if (!originCard) { lb.style.transformOrigin = ""; return; }
      var prev = lb.style.transition;
      lb.style.transition = "none";
      lb.classList.add("is-open");
      var d = lb.getBoundingClientRect();
      lb.classList.remove("is-open");
      var c = originCard.getBoundingClientRect();
      lb.style.transformOrigin = (c.left + c.width / 2 - d.left) + "px " + (c.top + c.height / 2 - d.top) + "px";
      void lb.offsetWidth;
      lb.style.transition = prev;
    };
    var open = function (card) {
      clearTimeout(closeTimer);
      lb.classList.remove("is-closing");
      originCard = card;
      fill(+card.getAttribute("data-index"));
      if (!lb.open) {
        if (typeof lb.showModal === "function") { lb.showModal(); } else { window.open("/" + D.certifications[lbIndex].img, "_blank", "noopener"); return; }
        setOrigin();
      }
      requestAnimationFrame(function () { lb.classList.add("is-open"); });
    };
    var close = function () {
      if (!lb.open) { return; }
      setOrigin();
      lb.classList.add("is-closing");
      lb.classList.remove("is-open");
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        lb.classList.remove("is-closing");
        lb.close();
        if (originCard) { originCard.focus({ preventScroll: true }); }
      }, reduceMotion ? 160 : 280);
    };

    certsEl.addEventListener("click", function (e) {
      var card = e.target.closest(".cert");
      if (card) { open(card); }
    });
    $("#lbClose").addEventListener("click", close);
    $("#lbPrev").addEventListener("click", function () { step(-1); });
    $("#lbNext").addEventListener("click", function () { step(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) { close(); } });
    lb.addEventListener("cancel", function (e) { e.preventDefault(); close(); }); // Échap : même chemin de sortie
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { step(1); }
      if (e.key === "ArrowLeft") { step(-1); }
    });
  }

  /* ---------------------------------------------------------------------
     Navigation : état au défilement, barre de progression, menu mobile
     --------------------------------------------------------------------- */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("progress");
  var toggle = document.getElementById("navToggle");
  var navLinks = document.getElementById("navLinks");
  var darkHero = $(".hero, .lost");
  var ticking = false;

  function onScroll() {
    if (ticking) { return; }
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      nav.classList.toggle("is-scrolled", y > 8);
      // la barre devient claire dès que le hero sombre est passé dessous
      if (darkHero) { nav.classList.toggle("is-past", darkHero.getBoundingClientRect().bottom <= nav.offsetHeight); }
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    navLinks.classList.toggle("is-open", open);
  }
  toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
  navLinks.addEventListener("click", function (e) { if (e.target.closest("a")) { setMenu(false); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setMenu(false); } });
  document.addEventListener("click", function (e) {
    if (toggle.getAttribute("aria-expanded") === "true" && !e.target.closest("#nav")) { setMenu(false); }
  });

  /* Apparition au défilement */
  if ("IntersectionObserver" in window && !reduceMotion) {
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); rev.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    var groups = {};
    $$(".reveal").forEach(function (el) {
      // léger décalage entre éléments voisins d'un même conteneur (50 ms, plafonné)
      var key = el.parentElement ? (el.parentElement.id || el.parentElement.className) : "";
      groups[key] = (groups[key] || 0) + 1;
      el.style.transitionDelay = Math.min((groups[key] - 1) * 50, 250) + "ms";
      rev.observe(el);
    });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------------------------------------------------------------------
     Accueil : compteurs et constellation réseau
     --------------------------------------------------------------------- */
  function runCounters() {
    var counts = { projects: D.projects.length, certs: D.certifications.length, docs: DOC_COUNT, domains: Object.keys(D.categories).length };
    var els = $$("[data-count]");
    if (!els.length) { return; }
    els.forEach(function (el) { el.textContent = counts[el.getAttribute("data-count")] || 0; });
    if (reduceMotion || !("IntersectionObserver" in window)) { return; }
    // le décompte démarre quand les chiffres entrent à l'écran
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) { return; }
      io.disconnect();
      els.forEach(function (el) {
        var target = counts[el.getAttribute("data-count")] || 0;
        var start = null;
        var dur = 1200;
        function tick(ts) {
          if (!start) { start = ts; }
          var p = Math.min(1, (ts - start) / dur);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) { requestAnimationFrame(tick); }
        }
        el.textContent = "0";
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    io.observe(els[0].closest("ul") || els[0]);
  }

  function startNetwork() {
    var canvas = document.getElementById("netCanvas");
    if (!canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0;
    var nodes = [], packets = [];
    var mouse = { x: -9999, y: -9999 };
    var running = true, visible = true, raf = 0, lastSpawn = 0;
    var LINK = 160;
    // couleurs lues depuis le thème CSS (triplets "r,g,b")
    var cs = getComputedStyle(document.documentElement);
    var cv = function (name, fallback) { return (cs.getPropertyValue(name) || "").trim() || fallback; };
    var NA = cv("--net-a", "41,151,255"), NB = cv("--net-b", "120,140,255"), NC = cv("--net-c", "176,92,242");
    var NH = cv("--net-host", "150,165,190");
    var NLINE = parseFloat(cv("--net-line-alpha", "0.18"));
    var COLORS = [NA, NB, NC];

    function resize() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(22, Math.min(70, Math.round((W * H) / 19000)));
      LINK = W < 640 ? 120 : 160;
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18,
          big: Math.random() < 0.16
        });
      }
      packets = [];
    }

    function spawnPacket() {
      if (packets.length > 22 || nodes.length < 2) { return; }
      var a = nodes[(Math.random() * nodes.length) | 0];
      var best = null, bd = Infinity;
      for (var i = 0; i < nodes.length; i++) {
        var b = nodes[i];
        if (b === a) { continue; }
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK && d < bd && Math.random() > 0.3) { bd = d; best = b; }
      }
      if (best) { packets.push({ a: a, b: best, t: 0, v: 0.005 + Math.random() * 0.008, c: COLORS[(Math.random() * 3) | 0] }); }
    }

    function draw(animate) {
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, d;
      if (animate) {
        for (i = 0; i < nodes.length; i++) {
          a = nodes[i];
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > W) { a.vx *= -1; }
          if (a.y < 0 || a.y > H) { a.vy *= -1; }
        }
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = "rgba(" + NB + "," + ((1 - d / LINK) * NLINE).toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (d < 180) {
          ctx.strokeStyle = "rgba(" + NA + "," + ((1 - d / 180) * 0.45).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
      for (i = packets.length - 1; i >= 0; i--) {
        var p = packets[i];
        if (animate) { p.t += p.v; }
        if (p.t >= 1) { packets.splice(i, 1); continue; }
        ctx.fillStyle = "rgba(" + p.c + ",0.95)";
        ctx.shadowColor = "rgba(" + p.c + ",0.9)";
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(p.a.x + (p.b.x - p.a.x) * p.t, p.a.y + (p.b.y - p.a.y) * p.t, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (a.big) {
          ctx.fillStyle = "rgba(" + NA + ",0.12)";
          ctx.beginPath(); ctx.arc(a.x, a.y, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(" + NA + ",0.75)";
          ctx.beginPath(); ctx.arc(a.x, a.y, 2.6, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "rgba(" + NH + ",0.4)";
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    function loop(ts) {
      if (!running || !visible) { raf = 0; return; }
      if (ts - lastSpawn > 260) { spawnPacket(); lastSpawn = ts; }
      draw(true);
      raf = requestAnimationFrame(loop);
    }
    function play() { if (!raf && running && visible && !reduceMotion) { raf = requestAnimationFrame(loop); } }

    resize();
    if (reduceMotion) { for (var s = 0; s < 8; s++) { spawnPacket(); } draw(false); } else { play(); }

    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { resize(); if (reduceMotion) { draw(false); } }, 150);
    });
    var hero = canvas.parentElement;
    hero.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
    document.addEventListener("visibilitychange", function () { running = !document.hidden; play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; play(); }).observe(canvas);
    }
  }

  /* ---------------------------------------------------------------------
     Démarrage
     --------------------------------------------------------------------- */
  whenShown(function () {
    startNetwork();
    runCounters();
  });
})();
