/* renokito — comparateur de devis (page) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var form = $('#cp-form'); if (!form) return;
  var input = $('#cp-input'), drop = $('#cp-drop'), list = $('#cp-files'), msg = $('#cp-msg');
  var wait = $('#cp-wait'), start = $('#cp-start'), out = $('#cp-result');
  var CFG = window.RENOKITO || {}; var TH = CFG.thousands || "'", DEC = CFG.decimal || '.', CUR = CFG.currency || 'CHF';
  var LOC = document.documentElement.lang || 'fr-CH', FR = LOC === 'fr-FR';
  var MAX = 8, MAXB = 15 * 1024 * 1024, files = [];

  var ERR = {
    email: 'Entrez une adresse e-mail valide.',
    accord: 'Cochez la case pour que nous puissions lire vos devis.',
    deux: 'Ajoutez au moins 2 devis pour pouvoir les comparer.',
    trop: 'Pas plus de 8 devis à la fois.',
    passinvalide: 'Ce pass a expiré ou a atteint sa limite d’analyses.',
    session: 'Le paiement n’a pas pu être vérifié. Écrivez-nous à contact@renokito.com avec votre reçu.',
    taille: 'Un fichier est trop lourd (15 Mo au plus par fichier, 30 Mo en tout).',
    type: 'Un fichier n’est ni un PDF, ni une image (JPG, PNG), ni un document Word (.docx).',
    doc: 'L’ancien format Word (.doc) ne passe pas : enregistrez le devis en .docx ou en PDF.',
    wordvide: 'Un document Word ne contient presque pas de texte (le devis y est peut-être collé en image). Exportez-le en PDF.',
    heic: 'Les photos HEIC de l’iPhone ne passent pas : exportez-les en JPG, ou faites une capture d’écran.',
    limite: 'Vous avez atteint le nombre d’analyses gratuites pour le moment. Écrivez-nous à contact@renokito.com si vous avez besoin d’une autre comparaison.',
    nokey: 'Le comparateur ouvre très bientôt. Revenez dans quelques jours, ou écrivez-nous à contact@renokito.com.',
    serveur: 'Un problème est survenu de notre côté. Réessayez dans quelques minutes.',
    reseau: 'La connexion a été coupée. Vérifiez votre connexion et réessayez.'
  };
  var RUN_ERR = {
    surcharge: 'Le service d’analyse est surchargé en ce moment. Réessayez dans quelques minutes : vos devis ont été supprimés, il faudra les déposer à nouveau.',
    format: 'L’analyse n’a pas abouti. Réessayez avec des fichiers plus nets (PDF de préférence).',
    bloque: 'L’analyse a été interrompue. Réessayez dans quelques minutes.',
    def: 'L’analyse n’a pas abouti. Réessayez dans quelques minutes, ou écrivez-nous à contact@renokito.com.'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n, cur) {
    if (n == null || isNaN(n)) return '–';
    var neg = n < 0; n = Math.abs(n);
    var p = n.toFixed(2).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, TH);
    var s = p[1] === '00' ? p[0] + (CFG.dash === false ? '' : DEC + '–') : p[0] + DEC + p[1];
    s = (neg ? '−' : '') + s;
    return cur === false ? s : (CFG.symbolAfter ? s + '\u00a0' + CUR : CUR + ' ' + s);
  }
  function kb(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' Mo' : Math.max(1, Math.round(b / 1024)) + ' Ko'; }
  function setErr(id, t) { var e = $('#cp-err-' + id); if (e) e.textContent = t || ''; }

  /* ---------- Choix des fichiers ---------- */
  function addFiles(fl) {
    setErr('files');
    Array.prototype.forEach.call(fl, function (f) {
      if (files.length >= MAX) { setErr('files', ERR.trop); return; }
      if (/\.(heic|heif)$/i.test(f.name) || /heic|heif/i.test(f.type)) { setErr('files', ERR.heic); return; }
      if (/\.doc$/i.test(f.name)) { setErr('files', ERR.doc); return; }
      if (!/pdf|jpe?g|png|webp|\.docx$|wordprocessingml/i.test(f.type + f.name)) { setErr('files', ERR.type); return; }
      if (f.size > MAXB) { setErr('files', ERR.taille); return; }
      if (files.some(function (g) { return g.name === f.name && g.size === f.size; })) return;
      files.push(f);
    });
    render();
  }
  function render() {
    list.innerHTML = files.map(function (f, i) {
      return '<li><span class="nm">' + esc(f.name) + '</span><span class="sz">' + kb(f.size) + '</span><button type="button" data-i="' + i + '" aria-label="Retirer ' + esc(f.name) + '">×</button></li>';
    }).join('');
  }
  list.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (b) { files.splice(+b.dataset.i, 1); render(); } });
  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (t) { drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function () { drop.classList.remove('is-over'); }); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer) addFiles(e.dataTransfer.files); });

  /* ---------- Envoi ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true; msg.textContent = '';
    setErr('files'); setErr('email');
    if (files.length < 2) { setErr('files', ERR.deux); ok = false; }
    var em = form.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { setErr('email', ERR.email); ok = false; }
    if (!ok) return;
    var fd = new FormData();
    fd.append('action', 'envoyer');
    fd.append('email', em);
    fd.append('projet', form.projet.value);
    fd.append('accord', 'oui');
    if (form.conseils.checked) fd.append('conseils', 'oui');
    fd.append('site_web', form.site_web.value);
    if (PASS) fd.append('pass', PASS);
    files.forEach(function (f) { fd.append('devis[]', f, f.name); });
    var btn = $('#cp-go'); btn.disabled = true; msg.textContent = 'Envoi des devis…';
    fetch('comparer.php', { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (j) {
      btn.disabled = false;
      if (!j.ok) { if (j.err === 'pass' || j.err === 'passinvalide') { msg.textContent = ''; if (j.err === 'passinvalide') setPass(null); showOffer(j.detail || j.err, j.lien, j.prix); return; } msg.textContent = ERR[j.err] || ERR.serveur; return; }
      msg.textContent = '';
      location.hash = 'r=' + j.id + '.' + j.t;
      showWait(files.length);
      fetch('comparer.php', { method: 'POST', body: new URLSearchParams({ action: 'analyser', id: j.id, t: j.t }) })
        .then(function (r) { return r.json(); }).then(handle).catch(function () { /* on continue à interroger l'état */ });
      poll(j.id, j.t);
    }).catch(function () { btn.disabled = false; msg.textContent = ERR.reseau; });
  });

  /* ---------- Attente ---------- */
  var timer = null, t0 = 0, done = false;
  function showWait() {
    start.hidden = true; out.hidden = true; wait.hidden = false; t0 = Date.now();
    wait.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var steps = wait.querySelectorAll('li');
    clearInterval(timer);
    timer = setInterval(function () {
      var s = Math.round((Date.now() - t0) / 1000);
      var k = Math.min(steps.length - 1, Math.floor(s / 25));
      steps.forEach(function (li, i) { li.className = i < k ? 'ok' : (i === k ? 'on' : ''); });
      $('#cp-elapsed').textContent = s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + (s % 60) + ' s';
    }, 1000);
  }
  function poll(id, t) {
    var n = 0;
    (function tick() {
      if (done) return;
      fetch('comparer.php?action=etat&id=' + id + '&t=' + t, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!handle(j) && n++ < 150) setTimeout(tick, 4000);
      }).catch(function () { if (n++ < 150) setTimeout(tick, 6000); });
    })();
  }
  function handle(j) {
    if (done) return true;
    if (!j || !j.ok) { if (j && j.err === 'id') { done = true; showError('Ce résultat n’existe plus : les résultats sont effacés après 30 jours.'); } return !!(j && j.err === 'id'); }
    if (j.status === 'done') { done = true; clearInterval(timer); renderResult(j.result); return true; }
    if (j.status === 'error') { done = true; clearInterval(timer); showError(RUN_ERR[j.err] || RUN_ERR.def); return true; }
    return false;
  }
  function showError(t) {
    wait.hidden = true; start.hidden = true; out.hidden = false;
    out.innerHTML = '<div class="wrap cp-narrow"><div class="cp-error"><h2>Désolé</h2><p>' + esc(t) + '</p><p><a class="btn btn-mark" href="comparateur.html">Recommencer</a></p></div></div>';
    history.replaceState(null, '', location.pathname);
  }

  /* ---------- Résultat ---------- */
  var ST = { inclus: '', inclus_ailleurs: 'compris ailleurs', absent: 'absent', exclu: 'non compris', flou: 'flou' };
  var TY = { oubli: 'Oubli', exclusion: 'Non compris', flou: 'Flou', condition: 'Conditions', calcul: 'Calcul', lecture: 'Lecture' };
  var GR = { haute: 0, moyenne: 1, basse: 2 };

  function renderResult(d) {
    wait.hidden = true; start.hidden = true; out.hidden = false;
    var dv = d.devis || [], refs = dv.map(function (x) { return x.ref; });
    var name = {}; dv.forEach(function (x) { name[x.ref] = x.entreprise || x.ref; });
    var cheap = (d.synthese || {}).moins_cher_papier;
    var date = d._date ? new Date(d._date).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var h = '<div class="wrap">';

    h += '<div class="cp-head"><div><p class="crumbs" style="color:var(--ink-soft);margin:0 0 6px">Comparaison du ' + esc(date) + ' · ' + dv.length + ' devis</p><h2>' + esc((d.projet || {}).titre || 'Comparaison de vos devis') + '</h2><p>' + esc((d.projet || {}).resume || '') + '</p></div>' +
      '<div class="cp-actions"><button class="btn btn-mark btn-sm" type="button" data-print>Télécharger en PDF</button><button class="btn btn-line btn-sm" type="button" data-link>Copier le lien</button></div></div>';

    var s = d.synthese || {};
    h += '<div class="cp-sum"><span class="hand">L’essentiel</span><p>' + esc(s.texte) + '</p>' +
      (s.points_cles && s.points_cles.length ? '<ul>' + s.points_cles.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') + '</div>';

    var alertsBy = {}; (d.alertes || []).forEach(function (a) { (alertsBy[a.ref] = alertsBy[a.ref] || []).push(a); });
    h += '<div class="cp-cards">' + dv.map(function (x) {
      var na = (alertsBy[x.ref] || []).length;
      return '<div class="cp-card"><span class="ref">' + esc(x.ref) + '</span><h3>' + esc(x.entreprise) + '</h3>' +
        (x.ref === cheap ? '<span class="cheap">Le moins cher sur le papier</span>' : '') +
        '<span class="tot num">' + money(x.total_ht) + ' <small style="font-size:.6em;font-weight:600">HT</small></span>' +
        '<span class="ttc">' + (x.total_ttc != null ? money(x.total_ttc) + ' TTC' : 'TTC non indiqué') + (x.tva_pct != null ? ' · TVA ' + String(x.tva_pct).replace('.', ',') + ' %' : (x.tva_note ? ' · TVA ' + esc(x.tva_note) : '')) + '</span>' +
        '<dl>' + row('Acompte', x.acompte) + row('Délai', x.delai) + row('Validité', x.validite) + row('Garantie', x.garantie) + (FR ? row('Assurance', x.assurance) : row('Norme', x.norme)) +
        '<dt>Lecture</dt><dd class="read-' + esc(x.lecture) + '">' + ({ bonne: 'bonne', moyenne: 'moyenne, à vérifier', difficile: 'difficile, à vérifier' }[x.lecture] || '–') + '</dd>' +
        '<dt>Alertes</dt><dd>' + na + '</dd></dl><button class="btn btn-line btn-sm cp-suivre" type="button" data-suivre="' + esc(x.ref) + '">Suivre mon chantier avec ce devis</button></div>';
    }).join('') + '</div>';

    h += '<div class="cp-sec"><h2>Poste par poste</h2><p>Montants hors taxes, tels qu’ils figurent sur les devis. Une case orange signale un poste absent ou non compris&nbsp;: le prix affiché n’est pas comparable tant qu’il manque.</p>' +
      '<div class="scroll"><table class="cp-table' + (dv.length > 4 ? ' cp-table--large' : '') + '"><thead><tr><th scope="col">Poste</th>' + refs.map(function (r) { return '<th scope="col">' + esc(name[r]) + '</th>'; }).join('') + '</tr></thead><tbody>';
    (d.postes || []).forEach(function (p) {
      var by = {}; (p.valeurs || []).forEach(function (v) { by[v.ref] = v; });
      h += '<tr><td>' + esc(p.poste) + (p.remarque ? '<small>' + esc(p.remarque) + '</small>' : '') + '</td>' + refs.map(function (r) {
        var v = by[r] || { statut: 'absent' };
        var st = v.statut || 'inclus';
        var top = (st === 'inclus' || (v.montant != null && st !== 'absent')) ? '<span class="num">' + money(v.montant, false) + '</span>' : '';
        var chip = ST[st] ? '<span class="cp-st cp-st--' + esc(st) + '">' + ST[st] + '</span>' : '';
        return '<td class="is-' + esc(st) + '">' + top + (top && chip ? '<br>' : '') + chip + (v.detail ? '<small>' + esc(v.detail) + '</small>' : '') + '</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody><tfoot><tr><td>Total HT du devis</td>' + refs.map(function (r) { var x = dv.filter(function (y) { return y.ref === r; })[0]; return '<td class="num">' + money(x.total_ht, false) + '</td>'; }).join('') + '</tr>' +
      (dv.some(function (x) { return x.total_ttc != null; }) ? '<tr><td>Total TTC (ce que vous payez)</td>' + dv.map(function (x) { return '<td class="num">' + money(x.total_ttc, false) + '</td>'; }).join('') + '</tr>' : '') + '</tfoot></table></div>' +
      '<div class="cp-legend"><span><span class="cp-st cp-st--absent">absent</span> n’apparaît pas</span><span><span class="cp-st cp-st--exclu">non compris</span> exclu par l’entreprise</span><span><span class="cp-st cp-st--flou">flou</span> impossible à chiffrer</span><span><span class="cp-st cp-st--inclus_ailleurs">compris ailleurs</span> dans une autre ligne</span></div></div>';

    h += '<div class="cp-sec"><h2>Points d’attention</h2><p>Oublis, exclusions, mots flous et conditions à faire préciser avant de signer.</p><div class="cp-alerts">' +
      Object.keys(alertsBy).sort(function (a, b) { return refs.indexOf(a) - refs.indexOf(b); }).map(function (r) {
        var arr = alertsBy[r].slice().sort(function (a, b) { return (a.gravite in GR ? GR[a.gravite] : 3) - (b.gravite in GR ? GR[b.gravite] : 3); });
        return '<div class="cp-alertcol"><h3>' + esc(name[r] || (r === 'tous' ? 'Tous les devis' : r)) + '</h3>' + arr.map(function (a) {
          return '<div class="cp-alert g-' + esc(a.gravite) + '"><span class="ty">' + esc(TY[a.type] || a.type) + '</span><strong>' + esc(a.titre) + '</strong><p>' + esc(a.explication) + '</p></div>';
        }).join('') + '</div>';
      }).join('') + '</div></div>';

    if (d.questions && d.questions.length) {
      h += '<div class="cp-sec"><h2>Les questions à poser</h2><p>Envoyez-les avant de choisir&nbsp;: les réponses (et la façon de répondre) en disent beaucoup.</p>' +
        d.questions.map(function (q, i) {
          return '<div class="cp-q"><h3>' + esc(q.entreprise || name[q.ref]) + '</h3><ol>' + (q.questions || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
            '<details><summary>Voir l’e-mail prêt à envoyer</summary><pre id="cp-mail-' + i + '">' + esc(q.email) + '</pre><button class="btn btn-line btn-sm" type="button" data-copy-mail="' + i + '">Copier l’e-mail</button></details></div>';
        }).join('') + '</div>';
    }
    if (d.a_verifier && d.a_verifier.length) {
      h += '<div class="cp-sec"><h2>À vérifier sur les devis</h2><p>Ce que l’analyse n’a pas pu lire avec certitude.</p><ul class="cp-check">' +
        d.a_verifier.map(function (a) { return '<li><span><strong>' + esc(name[a.ref] || a.ref) + '</strong> : ' + esc(a.detail) + '</span></li>'; }).join('') + '</ul></div>';
    }
    h += '<div class="cp-next"><h2 style="margin:0">Et après la signature&nbsp;?</h2><p>Suivez le budget, les factures, le planning et les défauts depuis votre téléphone. Choisissez le devis que vous signez : ses postes remplissent votre budget. C’est gratuit pendant la bêta, sans compte.</p>' +
      '<div class="row">' + dv.map(function (x) { return '<button class="btn btn-mark" type="button" data-suivre="' + esc(x.ref) + '">Suivre avec ' + esc(x.entreprise || x.ref) + '</button>'; }).join('') + '<a class="btn btn-line" href="kit-chantier.html">Voir le kit Excel</a><a class="btn btn-line" href="guide-3-devis.html#gratuit">Recevoir le guide gratuit</a></div></div>';
    h += '<p class="cp-disclaimer">Cette comparaison est une aide à la lecture, faite par une intelligence artificielle à partir des fichiers envoyés (' + esc((d._fichiers || []).join(', ')) + '). Elle peut contenir des erreurs de lecture et ne remplace pas un conseil professionnel. Vérifiez les montants et les points signalés directement sur les devis avant de signer.</p>';
    h += '</div>';
    out.innerHTML = h;
    RES = d;
    window.scrollTo({ top: out.offsetTop - 20, behavior: 'smooth' });
  }
  /* Le devis choisi passe à l'application de suivi par le navigateur (localStorage) : rien n'est envoyé. */
  var RES = null;
  function suivre(ref) {
    var x = ((RES || {}).devis || []).filter(function (y) { return y.ref === ref; })[0]; if (!x) return;
    var ht = +x.total_ht, ttc = +x.total_ttc, tva = +x.tva_pct;
    var f = ht > 0 && ttc > 0 ? ttc / ht : (tva > 0 ? 1 + tva / 100 : 1);
    var NOTE = { absent: 'Absent du devis : à prévoir ou à demander.', exclu: 'Non compris dans le devis : à prévoir.', flou: 'Flou dans le devis : prix à faire préciser.', inclus_ailleurs: 'Compris dans une autre ligne du devis.' };
    var j = { pays: FR ? 'fr' : 'ch', titre: (RES.projet || {}).titre || '', entreprise: x.entreprise || x.ref, facteur: f, total: ttc > 0 ? ttc : (ht > 0 ? ht * f : null),
      postes: (RES.postes || []).map(function (p) {
        var v = (p.valeurs || []).filter(function (y) { return y.ref === ref; })[0] || { statut: 'absent' }, pris = v.statut !== 'absent' && v.statut !== 'exclu' && typeof v.montant === 'number';
        return { nom: p.poste, montant: pris ? v.montant : null, note: NOTE[v.statut] || '' };
      }) };
    try { localStorage.setItem('rk-devis-choisi', JSON.stringify(j)); } catch (e) {}
    location.href = '../app/';
  }
  function row(k, v) { return v ? '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>' : ''; }

  out.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.suivre) { suivre(b.dataset.suivre); }
    else if (b.hasAttribute('data-print')) { window.print(); }
    else if (b.hasAttribute('data-link')) { copy(location.href, b); }
    else if (b.dataset.copyMail != null) { copy($('#cp-mail-' + b.dataset.copyMail).textContent, b); }
  });
  function copy(t, b) {
    var o = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = CFG.copied || 'Copié'; setTimeout(function () { b.textContent = o; }, 1600); }).catch(function () { window.prompt('Copiez :', t); });
  }
  window.addEventListener('beforeprint', function () { out.querySelectorAll('details').forEach(function (d) { d.open = true; }); });

  /* ---------- Pass projet ---------- */
  var PASS = null; try { PASS = localStorage.getItem('rk-pass'); } catch (e) {}
  var box = $('#cp-pass');
  function setPass(c) { PASS = c; try { if (c) localStorage.setItem('rk-pass', c); else localStorage.removeItem('rk-pass'); } catch (e) {} }
  function fmtDate(s) { return new Date(s + 'T12:00:00').toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }); }
  function showPass(info) {
    if (!box || !info) return;
    box.hidden = false; box.className = 'cp-pass is-on';
    box.innerHTML = '<strong>Pass projet actif</strong><span>Jusqu’au ' + esc(fmtDate(info.jusqua)) + ' · jusqu’à ' + info.max_devis + ' devis à la fois · ' + info.restant + ' analyses restantes</span>';
  }
  function showOffer(why, lien, prix) {
    if (!box) return;
    var t = why === 'deja' ? 'Vous avez déjà utilisé votre comparaison gratuite.' : (why === 'passinvalide' ? ERR.passinvalide : 'La comparaison gratuite va jusqu’à 3 devis.');
    box.hidden = false; box.className = 'cp-pass';
    if (!lien) { box.innerHTML = '<strong>' + esc(t) + '</strong><span>' + (why === 'deja' ? 'Le résultat reste accessible par le lien reçu par e-mail, pendant 30 jours.' : 'Gardez les 3 devis les plus sérieux et relancez la comparaison.') + '</span>'; box.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    box.innerHTML = '<strong>' + esc(t) + '</strong><span>Avec le pass projet (' + esc(prix || '') + ', paiement unique), comparez jusqu’à 8 devis et refaites la comparaison à chaque devis corrigé ou nouvelle offre, pendant 3 mois.</span>' +
      '<a class="btn btn-mark btn-sm" href="' + esc(lien) + '">Prendre le pass projet</a>';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function checkPass() {
    if (!PASS) return;
    fetch('comparer.php?action=passinfo&code=' + encodeURIComponent(PASS), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.ok) showPass(j.info); else { setPass(null); if (box) box.hidden = true; }
    }).catch(function () {});
  }
  var ps = /[?&]pass=(cs_[A-Za-z0-9_]+)/.exec(location.search), ph = /#pass=([A-Z0-9]{10})/.exec(location.hash);
  if (ps) {
    fetch('comparer.php?action=pass&s=' + ps[1], { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      history.replaceState(null, '', location.pathname);
      if (j.ok) { setPass(j.code); showPass(j.info); msg.textContent = 'Merci ! Votre pass est actif. Le code vous a aussi été envoyé par e-mail.'; }
      else msg.textContent = ERR.session;
    }).catch(function () { msg.textContent = ERR.session; });
  } else if (ph) { setPass(ph[1]); history.replaceState(null, '', location.pathname); checkPass(); }
  else checkPass();

  /* ---------- Ouverture depuis un lien (#r=id.token) ---------- */
  var m = /#r=([a-f0-9]{16})\.([a-f0-9]{24})/.exec(location.hash);
  if (m) { showWait(); poll(m[1], m[2]); }
  window.RKC_RENDER = renderResult; // pour les tests
})();
