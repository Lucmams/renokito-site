/* renokito — comparateur de devis (page) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var form = $('#cp-form'); if (!form) return;
  var input = $('#cp-input'), drop = $('#cp-drop'), list = $('#cp-files'), msg = $('#cp-msg');
  var wait = $('#cp-wait'), start = $('#cp-start'), out = $('#cp-result');
  var CFG = window.RENOKITO || {}; var TH = CFG.thousands || "'", DEC = CFG.decimal || '.', CUR = CFG.currency || 'CHF';
  var LOC = document.documentElement.lang || 'fr-CH', FR = LOC === 'fr-FR', US = LOC === 'en-US';
  /* Texte français (Suisse, France) ou anglais (États-Unis), côte à côte pour ne pas en oublier un. */
  function t(fr, en) { return US ? en : fr; }
  var PAGE = t('comparateur.html', 'compare-quotes.html');
  var MAX = 8, MAXB = 15 * 1024 * 1024, files = [];

  var ERR = {
    email: t('Entrez une adresse e-mail valide.', 'Enter a valid email address.'),
    accord: t('Cochez la case pour que nous puissions lire vos devis.', 'Check the box so we can read your quotes.'),
    deux: t('Ajoutez au moins 2 devis pour pouvoir les comparer.', 'Add at least 2 quotes to compare them.'),
    trop: t('Pas plus de 8 devis à la fois.', 'No more than 8 quotes at a time.'),
    passinvalide: t('Ce pass a expiré ou a atteint sa limite d’analyses.', 'This pass has expired or reached its limit.'),
    session: t('Le paiement n’a pas pu être vérifié. Écrivez-nous à contact@renokito.com avec votre reçu.', 'We couldn’t verify the payment. Email us at contact@renokito.com with your receipt.'),
    taille: t('Un fichier est trop lourd (15 Mo au plus par fichier, 30 Mo en tout).', 'A file is too large (15 MB per file, 30 MB in total).'),
    type: t('Un fichier n’est ni un PDF, ni une image (JPG, PNG), ni un document Word (.docx).', 'A file isn’t a PDF, an image (JPG, PNG) or a Word document (.docx).'),
    doc: t('L’ancien format Word (.doc) ne passe pas : enregistrez le devis en .docx ou en PDF.', 'The old Word format (.doc) doesn’t work. Save the quote as .docx or PDF.'),
    wordvide: t('Un document Word ne contient presque pas de texte (le devis y est peut-être collé en image). Exportez-le en PDF.', 'A Word document has almost no text in it (the quote may be pasted in as an image). Export it as a PDF.'),
    heic: t('Les photos HEIC de l’iPhone ne passent pas : exportez-les en JPG, ou faites une capture d’écran.', 'iPhone HEIC photos don’t work. Export them as JPG, or take a screenshot.'),
    limite: t('Vous avez atteint le nombre d’analyses gratuites pour le moment. Écrivez-nous à contact@renokito.com si vous avez besoin d’une autre comparaison.', 'You’ve reached the number of free comparisons for now. Email us at contact@renokito.com if you need another one.'),
    nokey: t('Le comparateur ouvre très bientôt. Revenez dans quelques jours, ou écrivez-nous à contact@renokito.com.', 'The comparison tool isn’t available right now. Try again in a few days, or email us at contact@renokito.com.'),
    serveur: t('Un problème est survenu de notre côté. Réessayez dans quelques minutes.', 'Something went wrong on our side. Try again in a few minutes.'),
    reseau: t('La connexion a été coupée. Vérifiez votre connexion et réessayez.', 'The connection dropped. Check your connection and try again.')
  };
  var RUN_ERR = {
    surcharge: t('Le service d’analyse est surchargé en ce moment. Réessayez dans quelques minutes : vos devis ont été supprimés, il faudra les déposer à nouveau.', 'The service is overloaded right now. Try again in a few minutes. Your quotes have been deleted, so you’ll need to upload them again.'),
    format: t('L’analyse n’a pas abouti. Réessayez avec des fichiers plus nets (PDF de préférence).', 'The comparison didn’t go through. Try again with clearer files (PDF if possible).'),
    bloque: t('L’analyse a été interrompue. Réessayez dans quelques minutes.', 'The comparison was interrupted. Try again in a few minutes.'),
    def: t('L’analyse n’a pas abouti. Réessayez dans quelques minutes, ou écrivez-nous à contact@renokito.com.', 'The comparison didn’t go through. Try again in a few minutes, or email us at contact@renokito.com.')
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n, cur) {
    if (n == null || isNaN(n)) return '–';
    var neg = n < 0; n = Math.abs(n);
    var p = n.toFixed(2).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, TH);
    var s = p[1] === '00' ? p[0] + (CFG.dash === false ? '' : DEC + '–') : p[0] + DEC + p[1];
    s = (neg ? '−' : '') + s;
    return cur === false ? s : (CFG.symbolAfter ? s + '\u00a0' + CUR : CUR + (CFG.tight ? '' : ' ') + s);
  }
  function kb(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + t(' Mo', ' MB') : Math.max(1, Math.round(b / 1024)) + t(' Ko', ' KB'); }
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
      return '<li><span class="nm">' + esc(f.name) + '</span><span class="sz">' + kb(f.size) + '</span><button type="button" data-i="' + i + '" aria-label="' + t('Retirer ', 'Remove ') + esc(f.name) + '">×</button></li>';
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
    var btn = $('#cp-go'); btn.disabled = true; msg.textContent = t('Envoi des devis…', 'Uploading your quotes…');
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
    lienEx(false);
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
    if (!j || !j.ok) { if (j && j.err === 'id') { done = true; showError(t('Ce résultat n’existe plus : les résultats sont effacés après 30 jours.', 'This result is gone. Results are erased after 30 days.')); } return !!(j && j.err === 'id'); }
    if (j.status === 'done') { done = true; clearInterval(timer); renderResult(j.result); return true; }
    if (j.status === 'error') { done = true; clearInterval(timer); showError(RUN_ERR[j.err] || RUN_ERR.def); return true; }
    return false;
  }
  function showError(why) {
    wait.hidden = true; start.hidden = true; out.hidden = false;
    out.innerHTML = '<div class="wrap cp-narrow"><div class="cp-error"><h2>' + t('Désolé', 'Sorry') + '</h2><p>' + esc(why) + '</p><p><a class="btn btn-mark" href="' + PAGE + '">' + t('Recommencer', 'Start over') + '</a></p></div></div>';
    history.replaceState(null, '', location.pathname);
  }

  /* ---------- Résultat ---------- */
  var ST = US ? { inclus: '', inclus_ailleurs: 'in another line', absent: 'missing', exclu: 'not included', flou: 'unclear' } : { inclus: '', inclus_ailleurs: 'compris ailleurs', absent: 'absent', exclu: 'non compris', flou: 'flou' };
  var TY = US ? { oubli: 'Missing', exclusion: 'Not included', flou: 'Unclear', condition: 'Terms', calcul: 'Math', lecture: 'Hard to read' } : { oubli: 'Oubli', exclusion: 'Non compris', flou: 'Flou', condition: 'Conditions', calcul: 'Calcul', lecture: 'Lecture' };
  var GR = { haute: 0, moyenne: 1, basse: 2 };

  /* Écart d'un poste, calculé ici et non par l'analyse : entre les devis qui le chiffrent vraiment (« inclus » avec un montant). */
  function chiffre(v) { return v && (v.statut || 'inclus') === 'inclus' && typeof v.montant === 'number' && v.montant > 0 ? v.montant : null; }
  function ecart(p, refs) {
    var m = refs.map(function (r) { return chiffre((p.valeurs || []).filter(function (v) { return v.ref === r; })[0]); }).filter(function (x) { return x !== null; });
    if (m.length < 2) return null;
    var lo = Math.min.apply(null, m), hi = Math.max.apply(null, m);
    return { d: hi - lo, pct: Math.round((hi - lo) / lo * 100) };
  }
  /* Sous-total des postes chiffrés dans tous les devis. Rien si un poste est « compris ailleurs » : les lignes ne couvrent alors pas la même chose. */
  function communs(postes, refs) {
    var n = 0, tot = refs.map(function () { return 0; });
    for (var i = 0; i < postes.length; i++) {
      var vs = postes[i].valeurs || [];
      if (vs.some(function (v) { return v.statut === 'inclus_ailleurs'; })) return null;
      var m = refs.map(function (r) { return chiffre(vs.filter(function (v) { return v.ref === r; })[0]); });
      if (m.indexOf(null) < 0) { n++; m.forEach(function (x, k) { tot[k] += x; }); }
    }
    return n >= 2 && n < postes.length ? { n: n, tot: tot } : null;
  }

  function renderResult(d, ex) {
    lienEx(false);
    wait.hidden = true; start.hidden = true; out.hidden = false;
    var dv = d.devis || [], refs = dv.map(function (x) { return x.ref; });
    var name = {}; dv.forEach(function (x) { name[x.ref] = x.entreprise || x.ref; });
    var cheap = (d.synthese || {}).moins_cher_papier;
    var date = d._date ? new Date(d._date).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var h = '<div class="wrap">';
    if (ex) h += '<div class="cp-pass cp-exemple"><strong>' + t('Exemple fictif', 'Made-up example') + '</strong><span>' + t('Les entreprises, les devis et les prix sont inventés. Votre résultat a la même présentation.', 'The contractors, quotes and prices are invented. Your result will look the same.') + '</span><button class="btn btn-mark btn-sm" type="button" data-fermer>' + t('Comparer mes devis', 'Compare my quotes') + '</button></div>';

    h += '<div class="cp-head"><div><p class="crumbs" style="color:var(--ink-soft);margin:0 0 6px">' + (ex ? t('Exemple · ', 'Example · ') : t('Comparaison du ', 'Compared on ') + esc(date) + ' · ') + dv.length + t(' devis', ' quotes') + '</p><h2>' + esc((d.projet || {}).titre || t('Comparaison de vos devis', 'Your quote comparison')) + '</h2><p>' + esc((d.projet || {}).resume || '') + '</p></div>' +
      '<div class="cp-actions"><button class="btn btn-mark btn-sm" type="button" data-print>' + t('Télécharger en PDF', 'Save as PDF') + '</button><button class="btn btn-line btn-sm" type="button" data-link>' + t('Copier le lien', 'Copy link') + '</button></div></div>';

    var s = d.synthese || {};
    h += '<div class="cp-sum"><span class="hand">' + t('L’essentiel', 'In short') + '</span><p>' + esc(s.texte) + '</p>' +
      (s.points_cles && s.points_cles.length ? '<ul>' + s.points_cles.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') + '</div>';

    var alertsBy = {}; (d.alertes || []).forEach(function (a) { (alertsBy[a.ref] = alertsBy[a.ref] || []).push(a); });
    h += '<div class="cp-cards">' + dv.map(function (x) {
      var na = (alertsBy[x.ref] || []).length;
      return '<div class="cp-card"><span class="ref">' + esc(x.ref) + '</span><h3>' + esc(x.entreprise) + '</h3>' +
        (x.ref === cheap ? '<span class="cheap">' + t('Le moins cher sur le papier', 'Lowest on paper') + '</span>' : '') +
        (US ? totalUS(x) :
          '<span class="tot num">' + money(x.total_ht) + ' <small style="font-size:.6em;font-weight:600">HT</small></span>' +
        '<span class="ttc">' + (x.total_ttc != null ? money(x.total_ttc) + ' TTC' : 'TTC non indiqué') + (x.tva_pct != null ? ' · TVA ' + String(x.tva_pct).replace('.', ',') + ' %' : (x.tva_note ? ' · TVA ' + esc(x.tva_note) : '')) + '</span>') +
        '<dl>' + row(t('Acompte', 'Deposit'), x.acompte) + row(t('Délai', 'Schedule'), x.delai) + row(t('Validité', 'Quote valid'), x.validite) + row(t('Garantie', 'Warranty'), x.garantie) + (US ? row('License', x.norme) : '') + (FR || US ? row(t('Assurance', 'Insurance'), x.assurance) : row('Norme', x.norme)) +
        '<dt>' + t('Lecture', 'Legibility') + '</dt><dd class="read-' + esc(x.lecture) + '">' + ({ bonne: t('bonne', 'good'), moyenne: t('moyenne, à vérifier', 'fair, double-check'), difficile: t('difficile, à vérifier', 'poor, double-check') }[x.lecture] || '–') + '</dd>' +
        '<dt>' + t('Alertes', 'Flags') + '</dt><dd>' + na + '</dd></dl>' + (ex ? '' : '<button class="btn btn-line btn-sm cp-suivre" type="button" data-suivre="' + esc(x.ref) + '">' + t('Suivre mon chantier avec ce devis', 'Track my project with this quote') + '</button>') + '</div>';
    }).join('') + '</div>';

    var ec = (d.postes || []).map(function (p) { return ecart(p, refs); }), avecEc = ec.some(Boolean), co = communs(d.postes || [], refs);
    h += '<div class="cp-sec">' + t('<h2>Poste par poste</h2><p>Montants hors taxes, tels qu’ils figurent sur les devis. Une case orange signale un poste absent ou non compris&nbsp;: le prix affiché n’est pas comparable tant qu’il manque.</p>', '<h2>Line by line</h2><p>Amounts before sales tax, as shown on the quotes. An orange cell means the item is missing or not included. Until it’s priced, the totals can’t be compared.</p>') + '' +
      '<div class="scroll"><table class="cp-table' + (dv.length > 4 ? ' cp-table--large' : '') + '"><thead><tr><th scope="col">' + t('Poste', 'Item') + '</th>' + refs.map(function (r) { return '<th scope="col">' + esc(name[r]) + '</th>'; }).join('') + (avecEc ? '<th scope="col">' + t('Écart', 'Gap') + '</th>' : '') + '</tr></thead><tbody>';
    (d.postes || []).forEach(function (p, i) {
      var by = {}; (p.valeurs || []).forEach(function (v) { by[v.ref] = v; });
      h += '<tr><td>' + esc(p.poste) + (p.remarque ? '<small>' + esc(p.remarque) + '</small>' : '') + '</td>' + refs.map(function (r) {
        var v = by[r] || { statut: 'absent' };
        var st = v.statut || 'inclus';
        var top = (st === 'inclus' || (v.montant != null && st !== 'absent')) ? '<span class="num">' + money(v.montant, false) + '</span>' : '';
        var chip = ST[st] ? '<span class="cp-st cp-st--' + esc(st) + '">' + ST[st] + '</span>' : '';
        return '<td class="is-' + esc(st) + '">' + top + (top && chip ? '<br>' : '') + chip + (v.mesure ? '<small>' + esc(v.mesure) + '</small>' : '') + (v.detail ? '<small>' + esc(v.detail) + '</small>' : '') + '</td>';
      }).join('') + (avecEc ? '<td class="cp-ecart">' + (ec[i] ? '<span class="num">' + money(ec[i].d, false) + '</span>' + (ec[i].pct ? '<small>+' + ec[i].pct + t(' %', '%') + '</small>' : '') : '–') + '</td>' : '') + '</tr>';
    });
    var vide = avecEc ? '<td></td>' : '';
    h += '</tbody><tfoot>' + (co ? '<tr class="cp-communs"><td>' + t('Les ' + co.n + ' postes chiffrés dans tous les devis', 'The ' + co.n + ' items priced in every quote') + '</td>' + co.tot.map(function (x) { return '<td class="num">' + money(x, false) + '</td>'; }).join('') + (avecEc ? '<td class="cp-ecart num">' + money(Math.max.apply(null, co.tot) - Math.min.apply(null, co.tot), false) + '</td>' : '') + '</tr>' : '') +
      '<tr><td>' + t('Total HT du devis', 'Quote total before tax') + '</td>' + refs.map(function (r) { var x = dv.filter(function (y) { return y.ref === r; })[0]; return '<td class="num">' + money(x.total_ht, false) + '</td>'; }).join('') + vide + '</tr>' +
      (dv.some(function (x) { return x.total_ttc != null && (!US || x.total_ttc !== x.total_ht); }) ? '<tr><td>' + t('Total TTC (ce que vous payez)', 'Final total (what you pay)') + '</td>' + dv.map(function (x) { return '<td class="num">' + money(x.total_ttc, false) + '</td>'; }).join('') + vide + '</tr>' : '') + '</tfoot></table></div>' +
      '<div class="cp-legend">' + [['absent', 'n’apparaît pas', 'isn’t mentioned'], ['exclu', 'exclu par l’entreprise', 'excluded by the contractor'], ['flou', 'impossible à chiffrer', 'can’t be priced'], ['inclus_ailleurs', 'dans une autre ligne', 'covered elsewhere in the quote']].map(function (l) {
        return '<span><span class="cp-st cp-st--' + l[0] + '">' + ST[l[0]] + '</span> ' + t(l[1], l[2]) + '</span>';
      }).join('') + '</div>' + (avecEc ? '<p class="cp-help">' + t('Écart&nbsp;: différence entre le prix le plus haut et le plus bas, parmi les devis qui chiffrent le poste. Il peut venir d’une quantité ou d’un matériau différent&nbsp;: comparez les détails avant de négocier.', 'Gap: the difference between the highest and lowest price among the quotes that price the item. It can come from a different quantity or material, so compare the details before you negotiate.') + '</p>' : '') + '</div>';

    h += '<div class="cp-sec">' + t('<h2>Points d’attention</h2><p>Oublis, exclusions, mots flous et conditions à faire préciser avant de signer.</p>', '<h2>What to watch</h2><p>Missing items, exclusions, vague wording and terms to clear up before you sign.</p>') + '<div class="cp-alerts">' +
      Object.keys(alertsBy).sort(function (a, b) { return refs.indexOf(a) - refs.indexOf(b); }).map(function (r) {
        var arr = alertsBy[r].slice().sort(function (a, b) { return (a.gravite in GR ? GR[a.gravite] : 3) - (b.gravite in GR ? GR[b.gravite] : 3); });
        return '<div class="cp-alertcol"><h3>' + esc(name[r] || (r === 'tous' ? t('Tous les devis', 'All quotes') : r)) + '</h3>' + arr.map(function (a) {
          return '<div class="cp-alert g-' + esc(a.gravite) + '"><span class="ty">' + esc(TY[a.type] || a.type) + '</span><strong>' + esc(a.titre) + '</strong><p>' + esc(a.explication) + '</p></div>';
        }).join('') + '</div>';
      }).join('') + '</div></div>';

    if (d.questions && d.questions.length) {
      h += '<div class="cp-sec">' + t('<h2>Les questions à poser</h2><p>Envoyez-les avant de choisir&nbsp;: les réponses (et la façon de répondre) en disent beaucoup.</p>', '<h2>Questions to ask</h2><p>Send them before you choose. The answers, and how they’re given, tell you a lot.</p>') + '' +
        d.questions.map(function (q, i) {
          return '<div class="cp-q"><h3>' + esc(q.entreprise || name[q.ref]) + '</h3><ol>' + (q.questions || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
            '<details><summary>' + t('Voir l’e-mail prêt à envoyer', 'See the email, ready to send') + '</summary><pre id="cp-mail-' + i + '">' + esc(q.email) + '</pre><button class="btn btn-line btn-sm" type="button" data-copy-mail="' + i + '">' + t('Copier l’e-mail', 'Copy the email') + '</button></details></div>';
        }).join('') + '</div>';
    }
    if (d.a_verifier && d.a_verifier.length) {
      h += '<div class="cp-sec">' + t('<h2>À vérifier sur les devis</h2><p>Ce que l’analyse n’a pas pu lire avec certitude.</p>', '<h2>Check on the quotes</h2><p>What couldn’t be read with certainty.</p>') + '<ul class="cp-check">' +
        d.a_verifier.map(function (a) { return '<li><span><strong>' + esc(name[a.ref] || a.ref) + '</strong>' + t(' : ', ': ') + esc(a.detail) + '</span></li>'; }).join('') + '</ul></div>';
    }
    if (ex) h += '<div class="cp-next"><h2 style="margin:0">' + t('À vous', 'Your turn') + '</h2><p>' + t('Déposez 2 ou 3 devis pour les mêmes travaux. La première comparaison est gratuite, sans compte.', 'Upload 2 or 3 quotes for the same work. Your first comparison is free, with no account.') + '</p><div class="row"><button class="btn btn-mark" type="button" data-fermer>' + t('Comparer mes devis', 'Compare my quotes') + '</button></div></div>';
    else h += '<div class="cp-next"><h2 style="margin:0">' + t('Et après la signature&nbsp;?</h2><p>Suivez le budget, les factures, le planning et les défauts depuis votre téléphone. Choisissez le devis que vous signez : ses postes remplissent votre budget. C’est gratuit pendant la bêta, sans compte.', 'What happens after you sign?</h2><p>Track the budget, invoices, schedule and punch list from your phone. Pick the quote you’re signing and its items fill in your budget. It’s free during the beta, with no account.') + '</p>' +
      '<div class="row">' + dv.map(function (x) { return '<button class="btn btn-mark" type="button" data-suivre="' + esc(x.ref) + '">' + t('Suivre avec ', 'Track with ') + esc(x.entreprise || x.ref) + '</button>'; }).join('') + '' + t('<a class="btn btn-line" href="kit-chantier.html">Voir le kit Excel</a><a class="btn btn-line" href="guide-3-devis.html#gratuit">Recevoir le guide gratuit</a>', '<a class="btn btn-line" href="renovation-tracker.html">See the Excel tracker</a><a class="btn btn-line" href="guide-3-quotes.html#gratuit">Get the free guide</a>') + '</div></div>';
    if (!ex) h += '<p class="cp-disclaimer">' + t('Cette comparaison est une aide à la lecture, faite par une intelligence artificielle à partir des fichiers envoyés (', 'This comparison is a reading aid, made by artificial intelligence from the files you uploaded (') + esc((d._fichiers || []).join(', ')) + t('). Elle peut contenir des erreurs de lecture et ne remplace pas un conseil professionnel. Vérifiez les montants et les points signalés directement sur les devis avant de signer.', '). It can contain reading errors and doesn’t replace professional advice. Check the amounts and the points it flags on the quotes themselves before you sign.') + '</p>';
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
    var NOTE = US ? { absent: 'Missing from the quote: plan for it or ask.', exclu: 'Not included in the quote: plan for it.', flou: 'Unclear in the quote: get a firm price.', inclus_ailleurs: 'Covered by another line of the quote.' } : { absent: 'Absent du devis : à prévoir ou à demander.', exclu: 'Non compris dans le devis : à prévoir.', flou: 'Flou dans le devis : prix à faire préciser.', inclus_ailleurs: 'Compris dans une autre ligne du devis.' };
    var j = { pays: US ? 'us' : (FR ? 'fr' : 'ch'), titre: (RES.projet || {}).titre || '', entreprise: x.entreprise || x.ref, facteur: f, total: ttc > 0 ? ttc : (ht > 0 ? ht * f : null),
      postes: (RES.postes || []).map(function (p) {
        var v = (p.valeurs || []).filter(function (y) { return y.ref === ref; })[0] || { statut: 'absent' }, pris = v.statut !== 'absent' && v.statut !== 'exclu' && typeof v.montant === 'number';
        return { nom: p.poste, montant: pris ? v.montant : null, note: NOTE[v.statut] || '' };
      }) };
    try { localStorage.setItem(US ? 'rk-quote-chosen-us' : 'rk-devis-choisi', JSON.stringify(j)); } catch (e) {}
    location.href = t('../app/', 'app/');
  }
  /* États-Unis : beaucoup de devis n'ont pas de ligne de taxe. On montre le total à payer, puis ce que le devis dit de la taxe. */
  function totalUS(x) {
    var n = x.total_ttc != null ? x.total_ttc : x.total_ht, tax = x.total_ttc != null && x.total_ht != null && x.total_ttc > x.total_ht;
    return '<span class="tot num">' + money(n) + '</span><span class="ttc">' + (tax ? 'incl. ' + money(x.total_ttc - x.total_ht) + ' sales tax' + (x.tva_pct != null ? ' (' + x.tva_pct + '%)' : '') : 'Sales tax: ' + esc(x.tva_note || 'not shown')) + '</span>';
  }
  function row(k, v) { return v ? '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>' : ''; }

  out.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-fermer')) { fermerEx(); }
    else if (b.dataset.suivre) { suivre(b.dataset.suivre); }
    else if (b.hasAttribute('data-print')) { window.print(); }
    else if (b.hasAttribute('data-link')) { copy(location.href, b); }
    else if (b.dataset.copyMail != null) { copy($('#cp-mail-' + b.dataset.copyMail).textContent, b); }
  });
  function copy(txt, b) {
    var o = b.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { b.textContent = CFG.copied || t('Copié', 'Copied'); setTimeout(function () { b.textContent = o; }, 1600); }).catch(function () { window.prompt(t('Copiez :', 'Copy:'), txt); });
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
    box.innerHTML = '<strong>' + t('Pass projet actif', 'Project pass active') + '</strong><span>' + t('Jusqu’au ', 'Until ') + esc(fmtDate(info.jusqua)) + t(' · jusqu’à ', ' · up to ') + info.max_devis + t(' devis à la fois · ', ' quotes at a time · ') + info.restant + t(' analyses restantes', ' comparisons left') + '</span>';
  }
  function showOffer(why, lien, prix) {
    if (!box) return;
    var ti = why === 'deja' ? t('Vous avez déjà utilisé votre comparaison gratuite.', 'You’ve already used your free comparison.') : (why === 'passinvalide' ? ERR.passinvalide : t('La comparaison gratuite va jusqu’à 3 devis.', 'The free comparison covers up to 3 quotes.'));
    box.hidden = false; box.className = 'cp-pass';
    if (!lien) { box.innerHTML = '<strong>' + esc(ti) + '</strong><span>' + (why === 'deja' ? t('Le résultat reste accessible par le lien reçu par e-mail, pendant 30 jours.', 'Your result is still available for 30 days, through the link in your email.') : t('Gardez les 3 devis les plus sérieux et relancez la comparaison.', 'Keep your 3 most serious quotes and run the comparison again.')) + '</span>'; box.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    box.innerHTML = '<strong>' + esc(ti) + '</strong><span>' + t('Avec le pass projet (', 'With the project pass (') + esc(prix || '') + t(', paiement unique), comparez jusqu’à 8 devis et refaites la comparaison à chaque devis corrigé ou nouvelle offre, pendant 3 mois.', ', one-time payment), compare up to 8 quotes and run it again for each revised quote or new bid, for 3 months.') + '</span>' +
      '<a class="btn btn-mark btn-sm" href="' + esc(lien) + '">' + t('Prendre le pass projet', 'Get the project pass') + '</a>';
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
      if (j.ok) { setPass(j.code); showPass(j.info); msg.textContent = t('Merci ! Votre pass est actif. Le code vous a aussi été envoyé par e-mail.', 'Thanks! Your pass is active. We also emailed you the code.'); }
      else msg.textContent = ERR.session;
    }).catch(function () { msg.textContent = ERR.session; });
  } else if (ph) { setPass(ph[1]); history.replaceState(null, '', location.pathname); checkPass(); }
  else checkPass();

  /* ---------- Exemple de résultat (#exemple, ou #example aux États-Unis) ---------- */
  var HEX = t('#exemple', '#example'), exOuvert = false;
  function lienEx(oui) { var a = $('#cp-ex-lien'); if (a) a.hidden = !oui; }
  function montrerEx() {
    if (!wait.hidden) return;
    function go() { if (!wait.hidden) return; exOuvert = true; renderResult(window.RKC_EXEMPLE, true); }
    if (window.RKC_EXEMPLE) return go();
    var s = document.createElement('script');
    s.src = '../assets/comparateur-exemple.js?v=1'; s.onload = go;
    s.onerror = function () { msg.textContent = ERR.reseau; };
    document.head.appendChild(s);
  }
  function cacherEx() { exOuvert = false; out.hidden = true; out.innerHTML = ''; start.hidden = false; lienEx(true); }
  function fermerEx() { cacherEx(); history.replaceState(null, '', location.pathname); start.scrollIntoView({ block: 'start' }); }
  window.addEventListener('hashchange', function () {
    if (location.hash === HEX) { if (!exOuvert && !start.hidden) montrerEx(); }
    else if (exOuvert) cacherEx();
  });
  if (location.hash === HEX) montrerEx();

  /* ---------- Ouverture depuis un lien (#r=id.token) ---------- */
  var m = /#r=([a-f0-9]{16})\.([a-f0-9]{24})/.exec(location.hash);
  if (m) { showWait(); poll(m[1], m[2]); }
  window.RKC_RENDER = renderResult; // pour les tests
})();
