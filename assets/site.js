(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = window.RENOKITO || {};
  // Mémorise l'édition consultée : la page d'accueil du site y ramène à la prochaine visite.
  try { var ed = { 'fr-CH': 'ch', 'fr-FR': 'fr', 'en-US': 'us' }[root.lang]; if (ed && CFG.products) localStorage.setItem('rk-edition', ed); } catch (e) {}
  var cur = CFG.currency || 'CHF';

  /* ---- Bandeau cookies (CH, FR) : affiché jusqu'à ce que le visiteur le ferme ---- */
  var note = document.querySelector('.cookie-note');
  if (note) {
    var seen = false;
    try { seen = localStorage.getItem('rk-cookies-ok') === '1'; } catch (e) {}
    if (!seen) note.hidden = false;
    note.querySelector('[data-cookie-ok]').addEventListener('click', function () {
      note.hidden = true;
      try { localStorage.setItem('rk-cookies-ok', '1'); } catch (e) {}
    });
  }

  function fmt(n, dec) {
    var fixed = Number(n).toFixed(dec === undefined ? 2 : dec);
    var parts = fixed.split('.');
    var sep = CFG.thousands || "'";
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    var out = parts.join(CFG.decimal || '.');
    return out;
  }
  function money(n) {
    var whole = Math.round(n * 100) % 100 === 0;
    var s = whole ? fmt(n, 0) + (CFG.dash === false ? '' : '.–') : fmt(n, 2);
    if (CFG.symbolAfter) return s + '\u00a0' + cur;      // 1 473,40 €
    return cur + (CFG.tight ? '' : ' ') + s;            // CHF 15.– / $17
  }
  function round05(x) { return CFG.round05 === false ? Math.round(x * 100) / 100 : Math.round(x * 20) / 20; }

  /* ---- Menu mobile ---- */
  var header = document.querySelector('.site-header');
  var burger = document.querySelector('.burger');
  if (header && burger) {
    burger.addEventListener('click', function () {
      var open = header.hasAttribute('data-open');
      if (open) header.removeAttribute('data-open'); else header.setAttribute('data-open', '');
      burger.setAttribute('aria-expanded', String(!open));
    });
    header.querySelectorAll('.menu a').forEach(function (a) {
      a.addEventListener('click', function () { header.removeAttribute('data-open'); burger.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* ---- Apparition au défilement (le contenu reste visible sans JS) ---- */
  if ('IntersectionObserver' in window && !reduce) {
    root.classList.add('js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    document.querySelectorAll('.reveal').forEach(function (el, i) {
      el.style.transitionDelay = (Number(el.dataset.delay || 0) * 0.08) + 's';
      io.observe(el);
    });
  }

  /* ---- Inclinaison 3D des couvertures ---- */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.tilt').forEach(function (el) {
      var zone = el.closest('[data-tilt-zone]') || el;
      zone.addEventListener('pointermove', function (ev) {
        var r = zone.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width - 0.5;
        var y = (ev.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'rotateY(' + (x * 18) + 'deg) rotateX(' + (-y * 14) + 'deg) translateZ(0)';
      });
      zone.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---- Démo : le vrai prix ---- */
  var demo = document.querySelector('[data-demo]');
  if (demo) {
    var vat = CFG.vat || 0;
    var firms = JSON.parse(demo.getAttribute('data-demo'));
    var boxes = demo.querySelectorAll('input[type=checkbox]');
    var out = demo.querySelector('.demo-out');
    function update() {
      var totals = {};
      firms.forEach(function (f) { totals[f.id] = { base: f.base, extra: 0 }; });
      boxes.forEach(function (b) { if (b.checked) totals[b.dataset.firm].extra += Number(b.dataset.amount); });
      var ttc = {}; var max = 0;
      firms.forEach(function (f) {
        var t = totals[f.id];
        ttc[f.id] = { paper: round05(t.base * (1 + vat)), real: round05((t.base + t.extra) * (1 + vat)) };
        max = Math.max(max, ttc[f.id].real);
      });
      var cheapest = firms.slice().sort(function (a, b) { return ttc[a.id].real - ttc[b.id].real; })[0].id;
      firms.forEach(function (f) {
        var row = demo.querySelector('[data-row="' + f.id + '"]');
        var fill = row.querySelector('.fill');
        var pct = ttc[f.id].real / max * 100;
        fill.style.width = Math.max(pct, 30) + '%';
        var basePct = ttc[f.id].paper / ttc[f.id].real * 100;
        fill.style.setProperty('--base', basePct + '%');
        fill.classList.toggle('added', totals[f.id].extra > 0);
        fill.querySelector('b').textContent = money(ttc[f.id].real);
        row.querySelector('.badge').hidden = f.id !== cheapest;
      });
      var anyChecked = Array.prototype.some.call(boxes, function (b) { return b.checked; });
      var msgs = CFG.demoText || {};
      if (!anyChecked) {
        out.textContent = (msgs.start || '').replace('{x}', money(ttc.A.paper - ttc.B.paper));
      } else if (cheapest === 'B') {
        out.textContent = (msgs.mid || '').replace('{x}', money(ttc.A.real - ttc.B.real));
      } else {
        var name = firms.filter(function (f) { return f.id === cheapest; })[0].name;
        out.textContent = (msgs.flip || '').replace('{n}', name).replace('{x}', money(ttc.B.real - ttc[cheapest].real));
      }
    }
    boxes.forEach(function (b) { b.addEventListener('change', update); });
    update();
  }

  /* ---- Onglets du kit ---- */
  document.querySelectorAll('[role=tablist]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role=tab]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) { panel.classList.remove('show'); void panel.offsetWidth; panel.classList.add('show'); }
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      });
    });
  });

  /* ---- Filtres des ressources ---- */
  var filters = document.querySelector('.filters');
  if (filters) {
    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn) return;
      filters.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var cat = btn.dataset.cat;
      document.querySelectorAll('.article').forEach(function (a) {
        a.hidden = !(cat === 'all' || a.dataset.cat.split(' ').indexOf(cat) > -1);
      });
    });
  }

  /* ---- Tiroir d'achat avec proposition du pack ---- */
  var P = CFG.products || {};
  var drawer = document.querySelector('.drawer');
  var scrim = document.querySelector('.scrim');
  var state = { item: null, opener: null };
  // Panier : un seul produit à la fois, mémorisé dans le navigateur pour l'édition en cours.
  var cartKey = 'rk-cart-' + root.lang;
  var cartBtn = document.querySelector('[data-cart]');
  function saveCart() {
    try { if (state.item) localStorage.setItem(cartKey, state.item); else localStorage.removeItem(cartKey); } catch (e) {}
    if (cartBtn) cartBtn.querySelector('.cart-count').hidden = !state.item;
  }
  try { var saved = localStorage.getItem(cartKey); if (saved && P[saved]) state.item = saved; } catch (e) {}
  function renderDrawer() {
    var empty = !state.item || !P[state.item];
    drawer.querySelector('.cart-empty').hidden = !empty;
    drawer.querySelector('.cart-full').hidden = empty;
    if (empty) return;
    var p = P[state.item];
    drawer.querySelector('[data-li-cover]').innerHTML = p.cover;
    drawer.querySelector('[data-li-name]').textContent = p.name;
    drawer.querySelector('[data-li-kind]').textContent = p.kind;
    drawer.querySelector('[data-li-price]').textContent = money(p.price);
    drawer.querySelector('[data-total]').textContent = money(p.price);
    drawer.querySelector('.pay-msg').hidden = true;
  }
  function openDrawer(item, opener) {
    if (!drawer) return;
    if (item && P[item]) state.item = item;
    state.opener = opener;
    saveCart();
    renderDrawer();
    scrim.hidden = false; drawer.hidden = false;
    requestAnimationFrame(function () { scrim.classList.add('on'); drawer.classList.add('on'); });
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { drawer.querySelector('.x').focus(); }, 60);
  }
  function closeDrawer() {
    if (!drawer || drawer.hidden) return;
    scrim.classList.remove('on'); drawer.classList.remove('on');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setTimeout(function () { drawer.hidden = true; scrim.hidden = true; }, reduce ? 0 : 420);
    if (state.opener) state.opener.focus();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-buy]');
    if (b) { e.preventDefault(); openDrawer(b.dataset.buy, b); return; }
    var c = e.target.closest('[data-cart]');
    if (c && drawer) { e.preventDefault(); openDrawer(null, c); }
  });
  if (drawer) {
    saveCart();
    drawer.querySelector('.x').addEventListener('click', closeDrawer);
    scrim.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    drawer.querySelector('[data-remove]').addEventListener('click', function () {
      state.item = null; saveCart(); renderDrawer();
      var first = drawer.querySelector('[data-pick]'); if (first) first.focus();
    });
    drawer.querySelectorAll('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () { state.item = b.dataset.pick; saveCart(); renderDrawer(); drawer.querySelector('[data-pay]').focus(); });
    });
    drawer.querySelector('[data-pay]').addEventListener('click', function () {
      var p = P[state.item];
      if (!p) return;
      if (p.checkout) { window.location.href = p.checkout; return; }
      var m = drawer.querySelector('.pay-msg'); m.hidden = false; m.textContent = CFG.payPending || '';
    });
  }

  /* ---- Formulaires ---- */
  function bindForm(form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (f) {
        var err = form.querySelector('[data-err-for="' + f.id + '"]');
        var bad = f.type === 'checkbox' ? !f.checked : (f.type === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()) : f.value.trim().length < 2);
        f.setAttribute('aria-invalid', String(bad));
        if (err) err.textContent = bad ? (f.dataset.msg || '') : '';
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) return;
      var target = form.querySelector('.form-msg') || form;
      if (form.dataset.endpoint) {
        fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
          .then(function (r) { if (!r.ok) throw new Error(); return r.json().catch(function () { return {}; }); })
          .then(function (j) { showDone(form, form.dataset.done, j && j.url); })
          .catch(function () { var m = form.querySelector('.form-msg'); if (m) m.textContent = form.dataset.fail || ''; });
      } else {
        showDone(form, form.dataset.pending);
      }
    });
  }
  function showDone(form, text, link) {
    var box = document.createElement('div');
    box.className = 'done'; box.setAttribute('role', 'status'); box.textContent = text;
    // Guide gratuit : bouton de téléchargement immédiat sous le message.
    if (link) {
      var a = document.createElement('a');
      a.className = 'btn btn-mark'; a.href = link; a.textContent = form.dataset.dl || 'PDF';
      box.appendChild(document.createElement('br')); box.appendChild(a);
    }
    if (form.classList.contains('inline')) { var m = form.querySelector('.form-msg'); m.innerHTML = ''; m.appendChild(box); }
    else { form.replaceWith(box); }
  }
  document.querySelectorAll('form[data-form]').forEach(bindForm);

  /* ---- Copier l'adresse e-mail ---- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy;
      var done = function () { var t = btn.textContent; btn.textContent = CFG.copied || 'OK'; setTimeout(function () { btn.textContent = t; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { selectCode(btn); });
      } else { selectCode(btn); }
    });
  });
  function selectCode(btn) {
    var code = btn.parentElement.querySelector('code'); if (!code) return;
    var r = document.createRange(); r.selectNodeContents(code);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }


  /* ---- Frise des étapes : remplissage au défilement ---- */
  document.querySelectorAll('.timeline').forEach(function (tl) {
    var items = tl.querySelectorAll('li');
    var ticking = false;
    function f() {
      ticking = false;
      var r = tl.getBoundingClientRect(); var mark = window.innerHeight * 0.6;
      var p = Math.min(1, Math.max(0, (mark - r.top) / r.height));
      tl.style.setProperty('--p', p.toFixed(3));
      items.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top < mark); });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(f); } }, { passive: true });
    f();
  });


  /* ---- Aperçu feuilletable : les pages tournent au défilement ---- */
  document.querySelectorAll('[data-flipbook]').forEach(function (fb) {
    var leaves = Array.prototype.slice.call(fb.querySelectorAll('.fb-leaf'));
    var N = leaves.length - 1;
    var hero = fb.closest('.flip-hero');
    var pin = hero && hero.querySelector('.flip-pin');
    var count = fb.querySelector('.fb-count');
    var labels = []; try { labels = JSON.parse(fb.dataset.labels); } catch (e) {}
    var desk = window.matchMedia('(min-width: 981px)');
    var cur = 0, shown = -1;
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    var stage = fb.closest('.visual');
    var HOLD = 0.12; // la couverture reste seule un moment avant que les pages tournent
    function target() {
      var raw;
      if (desk.matches && hero && pin) {
        var r = hero.getBoundingClientRect(), d = hero.offsetHeight - pin.offsetHeight;
        raw = d > 0 ? clamp(-r.top / d, 0, 1) : 0;
      } else {
        // Mobile : le livre reste collé en haut de l'écran pendant qu'il se feuillette.
        var sr = stage.getBoundingClientRect();
        var top = parseFloat(getComputedStyle(fb).top) || 0;
        var dist = stage.offsetHeight - fb.offsetHeight;
        raw = dist > 0 ? clamp((top - sr.top) / dist, 0, 1) : 0;
      }
      return clamp((raw - HOLD) / (1 - HOLD - 0.06), 0, 1);
    }
    function render() {
      var x = cur * N;
      for (var i = 0; i < N; i++) {
        var lf = leaves[i];
        var t = clamp(x - i, 0, 1);
        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var a = -180 * e, abs = -a;
        lf.style.setProperty('--a', a.toFixed(2));
        lf.style.setProperty('--shade', (Math.sin(e * Math.PI) * 0.9).toFixed(3));
        // L'opacité va sur les faces : sur la feuille, elle aplatirait la 3D.
        lf.style.setProperty('--o', abs > 100 ? (1 - clamp((abs - 100) / 60, 0, 1)).toFixed(3) : '1');
        lf.style.visibility = t >= 1 ? 'hidden' : 'visible';
        lf.classList.toggle('turned', abs > 90); // recto caché, verso visible une fois la page passée
      }
      var k = clamp(Math.round(x), 0, N);
      if (k !== shown && count) { shown = k; count.textContent = labels[k] || ''; }
    }
    var running = false;
    function tick() {
      var tg = target();
      var d = tg - cur;
      cur = reduce ? tg : cur + d * 0.16;
      if (Math.abs(d) < 0.0008) cur = tg;
      render();
      if (Math.abs(tg - cur) > 0.0005) requestAnimationFrame(tick); else running = false;
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    render(); kick();
  });


  /* ---- Aperçu du kit : les onglets s'empilent au défilement ---- */
  document.querySelectorAll('[data-stack]').forEach(function (sv) {
    var cards = Array.prototype.slice.call(sv.querySelectorAll('.sv-card'));
    var tabs = Array.prototype.slice.call(sv.querySelectorAll('[data-tab]'));
    var N = cards.length - 1;
    var hero = sv.closest('.flip-hero');
    var pin = hero && hero.querySelector('.flip-pin');
    var stage = sv.closest('.visual');
    var count = sv.querySelector('.fb-count');
    var labels = []; try { labels = JSON.parse(sv.dataset.labels); } catch (e) {}
    var desk = window.matchMedia('(min-width: 981px)');
    var HOLD = 0.12, cur = 0, shown = -1, running = false;
    function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
    function target() {
      var raw;
      if (desk.matches && hero && pin) {
        var r = hero.getBoundingClientRect(), d = hero.offsetHeight - pin.offsetHeight;
        raw = d > 0 ? clamp(-r.top / d, 0, 1) : 0;
      } else {
        var sr = stage.getBoundingClientRect();
        var top = parseFloat(getComputedStyle(sv).top) || 0;
        var dist = stage.offsetHeight - sv.offsetHeight;
        raw = dist > 0 ? clamp((top - sr.top) / dist, 0, 1) : 0;
      }
      return clamp((raw - HOLD) / (1 - HOLD - 0.06), 0, 1);
    }
    function render() {
      var x = cur * N, e = [];
      for (var i = 0; i <= N; i++) {
        var t = i === 0 ? 1 : clamp(x - (i - 1), 0, 1);
        e.push(1 - Math.pow(1 - t, 3));
      }
      for (var k = 0; k <= N; k++) {
        var depth = 0;
        for (var j = k + 1; j <= N; j++) depth += e[j];
        depth = Math.min(depth, 4);
        var c = cards[k], ek = e[k], r = parseFloat(c.style.getPropertyValue('--r')) || 0;
        c.style.setProperty('--ty', ((1 - ek) * 115 - depth * 3.2).toFixed(2));
        c.style.setProperty('--rr', (r * ek + (1 - ek) * 7).toFixed(2));
        c.style.setProperty('--s', (1 - depth * 0.045).toFixed(3));
        c.style.setProperty('--o', clamp(ek * 4, 0, 1).toFixed(3));
        c.style.setProperty('--dim', (Math.min(depth, 3) * 0.13).toFixed(3));
        c.style.visibility = ek > 0.001 && depth < 3.9 ? 'visible' : 'hidden';
      }
      var a = clamp(Math.round(x), 0, N);
      if (a !== shown) {
        shown = a;
        if (count) count.textContent = labels[a] || '';
        tabs.forEach(function (tb) { tb.classList.toggle('on', Number(tb.dataset.tab) === a); });
      }
    }
    function tick() {
      var tg = target(), d = tg - cur;
      cur = reduce ? tg : cur + d * 0.16;
      if (Math.abs(d) < 0.0008) cur = tg;
      render();
      if (Math.abs(tg - cur) > 0.0005) requestAnimationFrame(tick); else running = false;
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    render(); kick();
  });

  /* ---- Galerie : agrandissement ---- */
  var lb = document.querySelector('.lightbox');
  if (lb) {
    var lbOpener = null;
    document.querySelectorAll('.g-open').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lbOpener = btn;
        lb.querySelector('.lb-stage').innerHTML = btn.innerHTML;
        lb.querySelector('.lb-cap').textContent = btn.closest('figure').querySelector('figcaption strong').textContent;
        lb.hidden = false; document.body.style.overflow = 'hidden';
        lb.querySelector('.x').focus();
      });
    });
    function closeLb() { if (lb.hidden) return; lb.hidden = true; document.body.style.overflow = ''; if (lbOpener) lbOpener.focus(); }
    lb.querySelector('.x').addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
  }

  var y = document.querySelector('[data-year]'); if (y) y.textContent = new Date().getFullYear();
})();
