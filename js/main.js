/* =========================================================================
   main.js : rendu dynamique et interactions du portfolio
   Aucune dépendance externe. Compatible avec une CSP stricte (pas d'inline).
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
    var d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
  }

  var AGE = computeAge(D.profile.birthDate);
  var E5 = D.projects.filter(function (p) { return p.exam === "e5"; });
  var E6 = D.projects.filter(function (p) { return p.exam === "e6"; });
  var DOC_COUNT = D.projects.reduce(function (n, p) { return n + p.docs.length; }, 0) + 2; // + veille + fiche de situation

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
            // une page HTML (ex. 404 personnalisée) n'est pas un document
            return r.ok && type.indexOf("text/html") === -1;
          })
          .catch(function () { return false; });
      }
    }
    return docCache[path];
  }

  function docHTML(doc, fallback) {
    var t = doc.type.toLowerCase();
    return '<a class="doc" href="' + esc(fallback) + '" target="_blank" rel="noopener" ' +
      'data-file="' + esc(doc.file) + '" data-fallback="' + esc(fallback) + '">' +
      '<span class="doc__type doc__type--' + esc(t) + '">' + esc(doc.type) + "</span>" +
      '<span class="doc__label">' + esc(doc.label) + "</span>" +
      '<span class="doc__arrow" aria-hidden="true">↗</span></a>';
  }

  function resolveDocs(root) {
    $$("a.doc[data-file]", root).forEach(function (a) {
      var file = a.getAttribute("data-file");
      // État par défaut (avant vérification) : Notion, marqué comme tel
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
     Rendu du contenu
     --------------------------------------------------------------------- */
  function renderChips(id, list) {
    var ul = document.getElementById(id);
    if (!ul) { return; }
    ul.innerHTML = list.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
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
      '<article class="project reveal" id="proj-' + esc(p.id) + '" data-category="' + esc(p.category) + '" data-color="' + esc(cat.color) + '">' +
        '<div class="project__top"><span class="project__id">' + esc(p.id) + '</span><span class="project__cat">' + esc(cat.label) + "</span></div>" +
        "<h3>" + esc(p.title) + "</h3>" +
        '<p class="project__summary">' + esc(p.summary) + "</p>" +
        situation +
        '<ul class="tags">' + p.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
        '<div class="doc-row">' + p.docs.map(function (d) { return docHTML(d, fallback); }).join("") + "</div>" +
      "</article>"
    );
  }

  function renderProjects() {
    var e5 = document.getElementById("e5Projects");
    var e6 = document.getElementById("e6Projects");
    if (e5) { e5.innerHTML = E5.map(projectHTML).join(""); }
    if (e6) { e6.innerHTML = E6.map(projectHTML).join(""); }
  }

  function renderCerts() {
    var wrap = document.getElementById("certs");
    if (!wrap) { return; }
    wrap.innerHTML = D.certifications.map(function (c, i) {
      var date = c.date
        ? '<span class="cert__date">Obtenue le ' + esc(formatDate(c.date)) + "</span>"
        : '<span class="cert__date cert__date--none">Certificat de réussite</span>';
      return (
        '<button class="cert reveal" type="button" data-index="' + i + '" data-group="' + esc(c.group) + '" aria-label="Afficher le certificat ' + esc(c.title) + '">' +
          '<span class="cert__thumb"><img src="' + esc(c.img) + '" alt="" loading="lazy" decoding="async" width="400" height="300"></span>' +
          '<span class="cert__body">' +
            '<span class="cert__issuer">' + esc(c.issuer) + "</span>" +
            '<span class="cert__title">' + esc(c.title) + "</span>" +
            date +
          "</span>" +
        "</button>"
      );
    }).join("");

    ["all", "reseau", "ia"].forEach(function (g) {
      var el = $('[data-cert-count="' + g + '"]');
      if (!el) { return; }
      var n = g === "all" ? D.certifications.length : D.certifications.filter(function (c) { return c.group === g; }).length;
      el.textContent = "(" + n + ")";
    });
  }

  function renderStatics() {
    var vt = document.getElementById("veilleTitle");
    if (vt) { vt.textContent = D.veille.title; }

    $$("[data-doc]").forEach(function (row) {
      var key = row.getAttribute("data-doc");
      if (key === "veille") { row.innerHTML = docHTML(D.veille.doc, D.notion.veille); }
      if (key === "ficheSituation") { row.innerHTML = docHTML(D.ficheSituation, D.notion.home); }
    });

    $$("[data-age]").forEach(function (el) { el.textContent = AGE; });
    var y = document.getElementById("year");
    if (y) { y.textContent = new Date().getFullYear(); }

    // Preuves des compétences
    $$(".proofs[data-proofs]").forEach(function (el) {
      var ids = el.getAttribute("data-proofs").split(",");
      el.innerHTML = ids.map(function (id) {
        id = id.trim();
        if (id === "CERT") { return '<a class="proof" href="#certifications">certif.</a>'; }
        return '<a class="proof" href="#proj-' + esc(id) + '" data-goto="' + esc(id) + '">' + esc(id) + "</a>";
      }).join("");
    });

    // Contact
    var links = document.getElementById("contactLinks");
    var c = D.contact || {};
    var html = "";
    if (c.email) { html += '<a class="btn btn--primary" href="mailto:' + esc(c.email) + '">✉ ' + esc(c.email) + "</a>"; }
    if (c.linkedin) { html += '<a class="btn btn--ghost" href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">LinkedIn ↗</a>'; }
    if (c.github) { html += '<a class="btn btn--ghost" href="' + esc(c.github) + '" target="_blank" rel="noopener">GitHub ↗</a>'; }
    if (links) {
      if (html) { links.innerHTML = html; }
      else { var sec = document.getElementById("contact"); if (sec) { sec.hidden = true; } }
    }
  }

  renderChips("e5Skills", D.e5Skills);
  renderChips("e6Skills", D.e6Skills);
  renderProjects();
  renderCerts();
  renderStatics();
  resolveDocs(document);

  /* ---------------------------------------------------------------------
     Aller à une mission (preuves, console) avec mise en évidence
     --------------------------------------------------------------------- */
  function gotoProject(id) {
    var el = document.getElementById("proj-" + id);
    if (!el) { return false; }
    var section = el.closest("section");
    // si le filtre masque la carte, on réinitialise le filtre
    if (el.classList.contains("is-hidden") && section) {
      var all = $('[data-filter="all"]', section);
      if (all) { all.click(); }
    }
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    el.classList.remove("is-flash");
    void el.offsetWidth; // relance l'animation
    el.classList.add("is-flash");
    return true;
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-goto]");
    if (!a) { return; }
    e.preventDefault();
    gotoProject(a.getAttribute("data-goto"));
  });

  /* ---------------------------------------------------------------------
     Filtres
     --------------------------------------------------------------------- */
  $$(".filters").forEach(function (group) {
    group.addEventListener("click", function (e) {
      var btn = e.target.closest(".filter");
      if (!btn) { return; }
      $$(".filter", group).forEach(function (b) { b.classList.remove("is-active"); b.setAttribute("aria-pressed", "false"); });
      btn.classList.add("is-active");
      btn.setAttribute("aria-pressed", "true");

      if (btn.hasAttribute("data-filter")) {
        var f = btn.getAttribute("data-filter");
        $$("#e5Projects .project").forEach(function (p) {
          p.classList.toggle("is-hidden", f !== "all" && p.getAttribute("data-category") !== f);
        });
      } else if (btn.hasAttribute("data-cert-filter")) {
        var g = btn.getAttribute("data-cert-filter");
        $$("#certs .cert").forEach(function (c) {
          c.classList.toggle("is-hidden", g !== "all" && c.getAttribute("data-group") !== g);
        });
      }
    });
    $$(".filter", group).forEach(function (b) { b.setAttribute("aria-pressed", b.classList.contains("is-active") ? "true" : "false"); });
  });

  /* ---------------------------------------------------------------------
     Visionneuse de certificats
     --------------------------------------------------------------------- */
  var lb = document.getElementById("lightbox");
  var lbIndex = 0;
  function visibleCertIndexes() {
    return $$("#certs .cert:not(.is-hidden)").map(function (c) { return +c.getAttribute("data-index"); });
  }
  function showCert(i) {
    var c = D.certifications[i];
    if (!c) { return; }
    lbIndex = i;
    $("#lbTitle").textContent = c.title;
    $("#lbIssuer").textContent = c.issuer + (c.date ? " · " + formatDate(c.date) : "");
    var img = $("#lbImg");
    img.src = c.img;
    img.alt = "Certificat : " + c.title;
    $("#lbDetails").innerHTML = (c.details || []).map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("");
    var list = visibleCertIndexes();
    var pos = list.indexOf(i);
    $("#lbPos").textContent = (pos + 1) + " / " + list.length;
  }
  function stepCert(dir) {
    var list = visibleCertIndexes();
    var pos = list.indexOf(lbIndex);
    showCert(list[(pos + dir + list.length) % list.length]);
  }
  if (lb && typeof lb.showModal === "function") {
    $("#certs").addEventListener("click", function (e) {
      var card = e.target.closest(".cert");
      if (!card) { return; }
      showCert(+card.getAttribute("data-index"));
      lb.showModal();
    });
    $("#lbClose").addEventListener("click", function () { lb.close(); });
    $("#lbPrev").addEventListener("click", function () { stepCert(-1); });
    $("#lbNext").addEventListener("click", function () { stepCert(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) { lb.close(); } });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { stepCert(1); }
      if (e.key === "ArrowLeft") { stepCert(-1); }
    });
  } else {
    // Navigateur sans <dialog> : ouverture de l'image dans un nouvel onglet
    $("#certs").addEventListener("click", function (e) {
      var card = e.target.closest(".cert");
      if (card) { window.open(D.certifications[+card.getAttribute("data-index")].img, "_blank", "noopener"); }
    });
  }

  /* ---------------------------------------------------------------------
     Navigation : état, lien actif, menu mobile, barre de progression
     --------------------------------------------------------------------- */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("progress");
  var toggle = document.getElementById("navToggle");
  var navLinks = document.getElementById("navLinks");

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 10);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    toggle.setAttribute("aria-expanded", "false");
    navLinks.classList.remove("is-open");
  }
  toggle.addEventListener("click", function () {
    var open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    navLinks.classList.toggle("is-open", !open);
  });
  navLinks.addEventListener("click", function (e) { if (e.target.closest("a")) { closeMenu(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeMenu(); } });

  if ("IntersectionObserver" in window) {
    var linkMap = {};
    $$("#navLinks a").forEach(function (a) { linkMap[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && linkMap[en.target.id]) {
          $$("#navLinks a").forEach(function (a) { a.classList.remove("is-active"); });
          linkMap[en.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("main section[id]").forEach(function (s) { spy.observe(s); });

    /* Apparition au défilement */
    var rev = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); rev.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    $$(".reveal").forEach(function (el, i) {
      el.style.transitionDelay = (reduceMotion ? 0 : (i % 3) * 70) + "ms";
      rev.observe(el);
    });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Halo qui suit la souris sur les cartes de mission */
  document.addEventListener("pointermove", function (e) {
    var card = e.target.closest && e.target.closest(".project");
    if (!card) { return; }
    var r = card.getBoundingClientRect();
    card.style.setProperty("--mx", (e.clientX - r.left) + "px");
    card.style.setProperty("--my", (e.clientY - r.top) + "px");
  });

  /* ---------------------------------------------------------------------
     Compteurs animés
     --------------------------------------------------------------------- */
  var counts = { projects: D.projects.length, certs: D.certifications.length, docs: DOC_COUNT, age: AGE };
  function runCounters() {
    $$("[data-count]").forEach(function (el) {
      var target = counts[el.getAttribute("data-count")] || 0;
      if (reduceMotion) { el.textContent = target; return; }
      var start = null;
      var dur = 1200;
      function step(ts) {
        if (!start) { start = ts; }
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) { requestAnimationFrame(step); }
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------------------------------------------------------------------
     Terminal d'accueil (animation de frappe)
     --------------------------------------------------------------------- */
  var heroScript = [
    { cmd: "whoami" },
    { out: '<span class="c-cyan">bilal.berdjeghloul</span> <span class="c-dim">·</span> étudiant BTS SIO SISR <span class="c-dim">·</span> INSTA Paris' },
    { cmd: "show ip interface brief" },
    { out:
      '<span class="c-muted">Interface      Section    Status  Protocol</span>\n' +
      'Vlan10         PROFIL     <span class="c-up">up</span>      <span class="c-up">up</span>\n' +
      'Vlan20         E5         <span class="c-up">up</span>      <span class="c-up">up</span>   <span class="c-dim">(' + E5.length + ' missions)</span>\n' +
      'Vlan30         E6         <span class="c-up">up</span>      <span class="c-up">up</span>   <span class="c-dim">(' + E6.length + ' missions)</span>\n' +
      'Vlan40         VEILLE     <span class="c-up">up</span>      <span class="c-up">up</span>\n' +
      'Vlan50         CERTIFS    <span class="c-up">up</span>      <span class="c-up">up</span>   <span class="c-dim">(' + D.certifications.length + ')</span>' },
    { cmd: "ping -c 2 avenir.pro" },
    { out:
      '64 bytes from avenir.pro: icmp_seq=1 ttl=64 time=<span class="c-amber">0.4 ms</span>\n' +
      '64 bytes from avenir.pro: icmp_seq=2 ttl=64 time=<span class="c-amber">0.3 ms</span>\n' +
      '<span class="c-up">--- 2 paquets transmis, 0 % de perte ---</span>' }
  ];
  var PROMPT = '<span class="c-prompt">bilal@sisr:~$</span> ';

  function runHeroTerminal() {
    var term = document.getElementById("heroTerm");
    if (!term) { return; }
    if (reduceMotion) {
      term.innerHTML = heroScript.map(function (s) { return s.cmd ? PROMPT + s.cmd : s.out; }).join("\n") +
        "\n" + PROMPT + '<span class="cursor-block"></span>';
      return;
    }
    var html = "";
    var i = 0;
    function next() {
      if (i >= heroScript.length) {
        term.innerHTML = html + PROMPT + '<span class="cursor-block"></span>';
        return;
      }
      var s = heroScript[i++];
      if (s.out) {
        html += s.out + "\n";
        term.innerHTML = html + '<span class="cursor-block"></span>';
        setTimeout(next, 350);
        return;
      }
      var k = 0;
      (function type() {
        term.innerHTML = html + PROMPT + esc(s.cmd.slice(0, k)) + '<span class="cursor-block"></span>';
        if (k++ < s.cmd.length) { setTimeout(type, 38 + Math.random() * 45); }
        else { html += PROMPT + esc(s.cmd) + "\n"; setTimeout(next, 260); }
      })();
    }
    setTimeout(next, 300);
  }

  /* ---------------------------------------------------------------------
     Topologie réseau animée (canvas)
     --------------------------------------------------------------------- */
  function startNetwork() {
    var canvas = document.getElementById("netCanvas");
    if (!canvas || !canvas.getContext) { return; }
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, dpr = 1;
    var nodes = [], packets = [];
    var mouse = { x: -9999, y: -9999 };
    var running = true, visible = true, raf = 0;
    var LINK = 150;
    var COLORS = ["62,230,163", "76,201,255", "167,139,250"];

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(18, Math.min(64, Math.round((W * H) / 21000)));
      LINK = W < 640 ? 120 : 150;
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          kind: Math.random() < 0.14 ? "router" : (Math.random() < 0.5 ? "switch" : "host")
        });
      }
      packets = [];
    }

    function spawnPacket() {
      if (packets.length > 26 || nodes.length < 2) { return; }
      var a = nodes[(Math.random() * nodes.length) | 0];
      var best = null, bd = Infinity;
      for (var i = 0; i < nodes.length; i++) {
        var b = nodes[i];
        if (b === a) { continue; }
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK && d < bd && Math.random() > 0.3) { bd = d; best = b; }
      }
      if (best) { packets.push({ a: a, b: best, t: 0, v: 0.006 + Math.random() * 0.01, c: COLORS[(Math.random() * 3) | 0] }); }
    }

    function draw(animate) {
      ctx.clearRect(0, 0, W, H);
      var i, j, a, b, d, al;

      if (animate) {
        for (i = 0; i < nodes.length; i++) {
          a = nodes[i];
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > W) { a.vx *= -1; }
          if (a.y < 0 || a.y > H) { a.vy *= -1; }
        }
      }

      // liens
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j];
          d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            al = (1 - d / LINK) * 0.22;
            ctx.strokeStyle = "rgba(76,201,255," + al.toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        // liens vers la souris
        d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (d < 180) {
          ctx.strokeStyle = "rgba(62,230,163," + ((1 - d / 180) * 0.5).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }

      // paquets
      for (i = packets.length - 1; i >= 0; i--) {
        var p = packets[i];
        if (animate) { p.t += p.v; }
        if (p.t >= 1) { packets.splice(i, 1); continue; }
        var x = p.a.x + (p.b.x - p.a.x) * p.t;
        var y = p.a.y + (p.b.y - p.a.y) * p.t;
        ctx.fillStyle = "rgba(" + p.c + ",0.95)";
        ctx.shadowColor = "rgba(" + p.c + ",0.9)";
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }

      // équipements
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        if (a.kind === "router") {
          ctx.strokeStyle = "rgba(62,230,163,0.55)";
          ctx.fillStyle = "rgba(7,11,16,1)";
          ctx.beginPath(); ctx.arc(a.x, a.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgba(62,230,163,0.8)";
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, Math.PI * 2); ctx.fill();
        } else if (a.kind === "switch") {
          ctx.fillStyle = "rgba(76,201,255,0.45)";
          ctx.fillRect(a.x - 2.5, a.y - 2.5, 5, 5);
        } else {
          ctx.fillStyle = "rgba(129,147,163,0.45)";
          ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    var lastSpawn = 0;
    function loop(ts) {
      if (!running || !visible) { raf = 0; return; }
      if (ts - lastSpawn > 220) { spawnPacket(); lastSpawn = ts; }
      draw(true);
      raf = requestAnimationFrame(loop);
    }
    function play() { if (!raf && running && visible && !reduceMotion) { raf = requestAnimationFrame(loop); } }

    resize();
    if (reduceMotion) { for (var s = 0; s < 8; s++) { spawnPacket(); } draw(false); }
    else { play(); }

    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { resize(); if (reduceMotion) { draw(false); } }, 150);
    });
    var hero = canvas.parentElement;
    hero.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
    document.addEventListener("visibilitychange", function () { running = !document.hidden; play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; play(); }).observe(canvas);
    }
  }

  /* ---------------------------------------------------------------------
     Séquence de démarrage (une fois par session)
     --------------------------------------------------------------------- */
  function boot(done) {
    var el = document.getElementById("boot");
    var seen = false;
    try { seen = sessionStorage.getItem("booted") === "1"; } catch (e) { seen = true; }
    if (!el || seen || reduceMotion) { done(); return; }
    try { sessionStorage.setItem("booted", "1"); } catch (e) { /* navigation privée */ }

    var log = document.getElementById("bootLog");
    var pad = function (s, n) { while (s.length < n) { s += "."; } return s; };
    var lines = [
      '<span class="hi">Bilal-OS Bootstrap, Version ' + new Date().getFullYear() + ' (BTS SIO · option SISR)</span>',
      "Copyright (c) Bilal Berdjeghloul. Tous droits réservés.",
      "",
      pad("Initialisation de la mémoire ", 40) + ' <span class="ok">[ OK ]</span>',
      pad("Chargement de profil.cfg ", 40) + ' <span class="ok">[ OK ]</span>',
      pad("Montage de /missions/E5 (" + E5.length + ") ", 40) + ' <span class="ok">[ OK ]</span>',
      pad("Montage de /missions/E6 (" + E6.length + ") ", 40) + ' <span class="ok">[ OK ]</span>',
      pad("Vérification des certificats (" + D.certifications.length + ") ", 40) + ' <span class="ok">[ OK ]</span>',
      "",
      '%LINK-3-UPDOWN: Interface Vlan10 (PROFIL), changed state to <span class="ok">up</span>',
      '%LINK-3-UPDOWN: Interface Vlan20 (E5), changed state to <span class="ok">up</span>',
      '%LINK-3-UPDOWN: Interface Vlan30 (E6), changed state to <span class="ok">up</span>',
      '%LINK-3-UPDOWN: Interface Vlan40 (VEILLE), changed state to <span class="ok">up</span>',
      '%LINK-3-UPDOWN: Interface Vlan50 (CERTIFS), changed state to <span class="ok">up</span>',
      '<span class="warn">%SYS-5-RESTART: System restarted. Bienvenue.</span>'
    ];
    el.classList.add("is-on");
    document.body.style.overflow = "hidden";

    var i = 0, finished = false, timer;
    function finish() {
      if (finished) { return; }
      finished = true;
      clearTimeout(timer);
      el.classList.add("is-done");
      document.body.style.overflow = "";
      setTimeout(function () { el.classList.remove("is-on"); }, 550);
      done();
    }
    function step() {
      if (i < lines.length) {
        log.innerHTML += lines[i++] + "\n";
        timer = setTimeout(step, i < 3 ? 140 : 85);
      } else {
        timer = setTimeout(finish, 420);
      }
    }
    document.getElementById("bootSkip").addEventListener("click", finish);
    document.addEventListener("keydown", function onKey(e) {
      if (e.key === "Escape" || e.key === "Enter") { document.removeEventListener("keydown", onKey); finish(); }
    });
    step();
  }

  /* ---------------------------------------------------------------------
     Console interactive
     --------------------------------------------------------------------- */
  function startCLI() {
    var out = document.getElementById("cliOut");
    var form = document.getElementById("cliForm");
    var input = document.getElementById("cliInput");
    var sugg = document.getElementById("cliSuggest");
    if (!out || !form || !input) { return; }

    var history = [];
    var hIndex = 0;
    var bootTime = Date.now();

    function print(html, cls) {
      var line = document.createElement("span");
      line.className = "line" + (cls ? " " + cls : "");
      line.innerHTML = html;
      out.appendChild(line);
      out.scrollTop = out.scrollHeight;
    }
    function echo(cmd) {
      print('<span class="c-prompt">visiteur@bilal:~$</span> ' + esc(cmd));
    }
    function scrollToId(id, delay) {
      setTimeout(function () {
        var el = document.getElementById(id);
        if (el) { el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }
      }, delay || 450);
    }
    function projectLines(list) {
      return list.map(function (p) {
        return '  <span class="c-cyan">' + esc(p.id) + "</span>  " + esc(p.title) +
          ' <span class="c-dim">[' + esc(D.categories[p.category].label) + "]</span>";
      }).join("\n");
    }

    var SECTIONS = { profil: "profil", competences: "competences", "compétences": "competences", e5: "e5", e6: "e6", veille: "veille", certifs: "certifications", certifications: "certifications", contact: "contact", accueil: "accueil" };

    var commands = {
      help: {
        desc: "affiche cette aide",
        run: function () {
          var rows = Object.keys(commands).filter(function (k) { return !commands[k].hidden; }).map(function (k) {
            var name = k + (commands[k].args ? " " + commands[k].args : "");
            while (name.length < 22) { name += " "; }
            return "  <span class=\"c-up\">" + esc(name) + "</span><span class=\"c-muted\">" + esc(commands[k].desc) + "</span>";
          });
          print("Commandes disponibles :\n" + rows.join("\n"));
        }
      },
      whoami: {
        desc: "qui suis-je ?",
        run: function () {
          var p = D.profile;
          print('<span class="c-cyan">' + esc(p.firstName + " " + p.lastName) + "</span>, " + AGE + " ans\n" +
            esc(p.diploma) + " · " + esc(p.year) + "\n" +
            esc(p.school) + " · " + esc(p.schoolCity) + "\n" +
            '<span class="c-muted">Bac : ' + esc(p.bac) + " · " + esc(p.bacSchool) + "</span>");
        }
      },
      ls: {
        args: "[e5|e6]",
        desc: "liste les missions",
        run: function (a) {
          var arg = (a[0] || "").toLowerCase();
          if (arg === "e5") { print(projectLines(E5)); return; }
          if (arg === "e6") { print(projectLines(E6)); return; }
          print('<span class="c-amber">E5 · Support et mise à disposition de services informatiques</span>\n' + projectLines(E5) +
            '\n<span class="c-amber">E6 · Administration des systèmes et des réseaux</span>\n' + projectLines(E6) +
            '\n<span class="c-muted">Astuce : open E5-03 pour afficher une mission.</span>');
        }
      },
      open: {
        args: "<ID>",
        desc: "ouvre une mission (ex. open E5-03)",
        run: function (a) {
          var id = (a[0] || "").toUpperCase();
          var p = D.projects.filter(function (x) { return x.id === id; })[0];
          if (!p) { print('<span class="c-red">% Mission introuvable.</span> Utilisez <span class="c-up">ls</span> pour voir les identifiants.'); return; }
          print("Ouverture de <span class=\"c-cyan\">" + esc(p.id) + "</span> : " + esc(p.title) + " ...");
          setTimeout(function () { gotoProject(id); }, 400);
        }
      },
      show: {
        args: "<objet>",
        desc: "version · vlan · ip int brief · run · certs",
        run: function (a) {
          var what = a.join(" ").toLowerCase();
          if (/^ver/.test(what)) {
            var up = Math.round((Date.now() - bootTime) / 1000);
            print("Bilal-OS Software, Version BTS-SIO-SISR\n" +
              "Uptime de cette session : " + up + " s\n" +
              "Processeur : curiosité x64, mémoire : illimitée\n" +
              D.projects.length + " missions, " + D.certifications.length + " certifications, " + DOC_COUNT + " documents");
          } else if (/^vlan/.test(what)) {
            print('<span class="c-muted">VLAN  Nom        Statut   Ports</span>\n' +
              '10    PROFIL     <span class="c-up">active</span>   about, parcours, objectifs\n' +
              "20    E5         <span class=\"c-up\">active</span>   " + E5.map(function (p) { return p.id; }).join(", ") + "\n" +
              "30    E6         <span class=\"c-up\">active</span>   " + E6.map(function (p) { return p.id; }).join(", ") + "\n" +
              '40    VEILLE     <span class="c-up">active</span>   fibre-optique\n' +
              "50    CERTIFS    <span class=\"c-up\">active</span>   " + D.certifications.length + " certificats");
          } else if (/^ip\s*int/.test(what)) {
            commands.ip.run(["int", "brief"]);
          } else if (/^run/.test(what)) {
            print("Building configuration...\n!\nhostname bilal-sisr\n!\n" +
              $$(".skill-group").map(function (g) {
                var title = $("h3", g).textContent.replace(/^[^\wÀ-ÿ]+/, "").trim();
                var items = $$("li > span:first-child", g).map(function (s) { return " skill " + s.textContent; });
                return 'interface <span class="c-cyan">' + esc(title) + "</span>\n" + esc(items.join("\n")) + "\n no shutdown\n!";
              }).join("\n") + "\nend");
          } else if (/^cert/.test(what)) {
            commands.certs.run([]);
          } else {
            print('<span class="c-red">% Incomplete command.</span> Essayez : show version | show vlan | show ip int brief | show run | show certs');
          }
        }
      },
      ip: {
        hidden: true,
        run: function () {
          print('<span class="c-muted">Interface   Section    IP-Address      Status  Protocol</span>\n' +
            "Vlan10      PROFIL     10.0.10.1       <span class=\"c-up\">up</span>      <span class=\"c-up\">up</span>\n" +
            "Vlan20      E5         10.0.20.1       <span class=\"c-up\">up</span>      <span class=\"c-up\">up</span>\n" +
            "Vlan30      E6         10.0.30.1       <span class=\"c-up\">up</span>      <span class=\"c-up\">up</span>\n" +
            "Vlan40      VEILLE     10.0.40.1       <span class=\"c-up\">up</span>      <span class=\"c-up\">up</span>\n" +
            "Vlan50      CERTIFS    10.0.50.1       <span class=\"c-up\">up</span>      <span class=\"c-up\">up</span>");
        }
      },
      certs: {
        desc: "liste des certifications",
        run: function () {
          print(D.certifications.map(function (c) {
            return '  <span class="c-up">✔</span> ' + esc(c.title) + ' <span class="c-dim">· ' + esc(c.issuer) + (c.date ? " · " + esc(formatDate(c.date)) : "") + "</span>";
          }).join("\n"));
        }
      },
      veille: {
        desc: "sujet de veille technologique",
        run: function () {
          print('<span class="c-cyan">' + esc(D.veille.title) + "</span>\n" +
            "  01 Déploiement · 02 Fin du cuivre · 03 Nouvelles générations\n" +
            '<span class="c-muted">→ goto veille pour lire la section.</span>');
        }
      },
      goto: {
        args: "<section>",
        desc: "profil · competences · e5 · e6 · veille · certifs",
        run: function (a) {
          var key = (a[0] || "").toLowerCase();
          var id = SECTIONS[key];
          if (!id || !document.getElementById(id) || document.getElementById(id).hidden) {
            print('<span class="c-red">% Section inconnue.</span> Sections : profil, competences, e5, e6, veille, certifs');
            return;
          }
          print("Routage vers <span class=\"c-cyan\">#" + esc(id) + "</span> ...");
          scrollToId(id);
        }
      },
      ping: {
        args: "[hôte]",
        desc: "teste la connectivité",
        run: function (a) {
          var host = esc(a[0] || "bilal");
          var t1 = (Math.random() * 0.5 + 0.2).toFixed(1), t2 = (Math.random() * 0.5 + 0.2).toFixed(1), t3 = (Math.random() * 0.5 + 0.2).toFixed(1);
          print("PING " + host + " (10.0.10.1) 56(84) bytes of data.\n" +
            "64 bytes from " + host + ": icmp_seq=1 ttl=64 time=" + t1 + " ms\n" +
            "64 bytes from " + host + ": icmp_seq=2 ttl=64 time=" + t2 + " ms\n" +
            "64 bytes from " + host + ": icmp_seq=3 ttl=64 time=" + t3 + " ms\n" +
            '<span class="c-up">--- 3 paquets transmis, 3 reçus, 0 % de perte ---</span>');
        }
      },
      traceroute: {
        args: "[hôte]",
        desc: "le chemin jusqu'à moi",
        run: function () {
          print("traceroute vers bilal (10.0.10.1), 30 sauts max\n" +
            " 1  lycee-romain-rolland.gw   <span class=\"c-dim\">Baccalauréat général · Goussainville</span>\n" +
            " 2  insta-paris.core          <span class=\"c-dim\">BTS SIO option SISR · Paris 5e</span>\n" +
            ' 3  <span class="c-up">bilal.sisr</span>                <span class="c-up">destination atteinte · 2ème année</span>');
        }
      },
      contact: {
        desc: "me contacter",
        run: function () {
          var c = D.contact || {};
          var rows = [];
          if (c.email) { rows.push('  email     <a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a>"); }
          if (c.linkedin) { rows.push('  linkedin  <a href="' + esc(c.linkedin) + '" target="_blank" rel="noopener">' + esc(c.linkedin) + "</a>"); }
          if (c.github) { rows.push('  github    <a href="' + esc(c.github) + '" target="_blank" rel="noopener">' + esc(c.github) + "</a>"); }
          print(rows.length ? rows.join("\n") : '<span class="c-muted">Aucun moyen de contact public n\'est encore configuré.</span>');
        }
      },
      date: { desc: "date et heure", run: function () { print(new Date().toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "medium" })); } },
      history: {
        desc: "historique des commandes",
        run: function () { print(history.map(function (h, i) { return "  " + (i + 1) + "  " + esc(h); }).join("\n") || '<span class="c-muted">(vide)</span>'); }
      },
      clear: { desc: "efface l'écran", run: function () { out.innerHTML = ""; } },
      sudo: { hidden: true, run: function () { print('<span class="c-red">visiteur n\'est pas dans le fichier sudoers.</span> Cet incident sera signalé à l\'administrateur. 😉'); } },
      rm: { hidden: true, run: function () { print('<span class="c-red">rm: permission refusée.</span> Bien essayé, mais ce portfolio est en lecture seule.'); } },
      exit: { hidden: true, run: function () { print("Connection to bilal-portfolio closed. (Pas si vite : il reste des missions à voir !)"); } },
      enable: { hidden: true, run: function () { print("Password: ********\n<span class=\"c-red\">% Access denied</span>"); } }
    };

    var completions = Object.keys(commands).filter(function (k) { return !commands[k].hidden; })
      .concat(D.projects.map(function (p) { return "open " + p.id; }))
      .concat(["show version", "show vlan", "show ip int brief", "show run", "show certs", "ls e5", "ls e6"])
      .concat(Object.keys(SECTIONS).filter(function (k) { return /^[a-z0-9]+$/.test(k); }).map(function (k) { return "goto " + k; }));

    function exec(raw) {
      var line = raw.trim();
      echo(line);
      if (!line) { return; }
      history.push(line);
      hIndex = history.length;
      var parts = line.split(/\s+/);
      var name = parts[0].toLowerCase();
      var cmd = commands[name];
      if (!cmd) {
        // style Cisco IOS : le marqueur ^ pointe le début de la commande invalide
        var promptLen = "visiteur@bilal:~$ ".length;
        print(new Array(promptLen + 1).join(" ") + '<span class="c-red">^</span>\n<span class="c-red">% Invalid input detected at \'^\' marker.</span> Tapez <span class="c-up">help</span>.');
        return;
      }
      cmd.run(parts.slice(1));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      exec(input.value);
      input.value = "";
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp") {
        if (hIndex > 0) { hIndex--; input.value = history[hIndex]; }
        e.preventDefault();
      } else if (e.key === "ArrowDown") {
        if (hIndex < history.length - 1) { hIndex++; input.value = history[hIndex]; }
        else { hIndex = history.length; input.value = ""; }
        e.preventDefault();
      } else if (e.key === "Tab") {
        var v = input.value.toLowerCase();
        if (!v) { return; } // laisse Tab naviguer au clavier si le champ est vide
        e.preventDefault();
        var matches = completions.filter(function (c) { return c.toLowerCase().indexOf(v) === 0; });
        if (matches.length === 1) { input.value = matches[0] + " "; }
        else if (matches.length > 1) { echo(input.value); print(matches.join("    ")); }
      } else if (e.key === "l" && e.ctrlKey) {
        e.preventDefault(); out.innerHTML = "";
      }
    });

    $("#cli").addEventListener("click", function (e) {
      if (!e.target.closest("a, button") && !window.getSelection().toString()) { input.focus({ preventScroll: true }); }
    });

    ["help", "whoami", "ls", "show vlan", "open E5-03", "certs", "traceroute", "show run"].forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = c;
      b.addEventListener("click", function () { exec(c); input.focus({ preventScroll: true }); });
      sugg.appendChild(b);
    });

    print('<span class="c-up">Connecté à bilal-portfolio</span> <span class="c-dim">(SSH-2.0 · chiffrement : AES-256-GCM)</span>\n' +
      "Dernière connexion : " + new Date().toLocaleString("fr-FR") + "\n" +
      'Tapez <span class="c-up">help</span> pour afficher les commandes disponibles.\n ');
  }

  /* ---------------------------------------------------------------------
     Démarrage
     --------------------------------------------------------------------- */
  startNetwork();
  startCLI();
  boot(function () {
    runHeroTerminal();
    runCounters();
  });
})();
