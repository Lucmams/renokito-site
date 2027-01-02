/* renokito — suivi de chantier (affichage). Les données restent dans le navigateur : IndexedDB, aucun envoi. */
(function () {
  'use strict';
  var M = window.RKM, X = window.RKX, $ = function (s, r) { return (r || document).querySelector(s); };
  var vue = $('#vue'), nav = $('#nav'), dlg = $('#dlg'), avis = $('#avis');
  var c = null, page = 'resume', base = null, filtre = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); }
  function lignesTxt(s) { return esc(s).replace(/\n/g, '<br>'); }
  function sou(n, sansMonnaie) {
    if (n == null) return '–';
    var fr = c && c.monnaie === 'EUR', p = Math.abs(n).toFixed(Math.round(n * 100) % 100 ? 2 : 0).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, fr ? '\u202f' : '’');
    var s = (n < 0 ? '−' : '') + p.join(fr ? ',' : '.');
    return sansMonnaie ? s : fr ? s + '\u00a0€' : 'CHF\u00a0' + s;
  }
  function jma(s, court) { if (!s) return '–'; var p = s.split('-'); return p[2] + '.' + p[1] + (court ? '' : '.' + p[0]); }
  function pc(x) { return Math.round((x || 0) * 100) + '\u00a0%'; }
  function pl(n, un, des) { return n + '\u00a0' + (n > 1 ? des : un); }
  function pill(t) {
    var k = { 'Payé': 'ok', 'Terminé': 'ok', 'Accepté': 'ok', 'OK': 'ok', 'Corrigé': 'ok', 'En retard': 'ko', 'Bloqué': 'ko', 'Délai dépassé': 'ko', 'À signaler': 'ko', 'Accord écrit manquant': 'ko', 'À payer': 'at', 'En cours': 'at', 'En attente': 'at', 'Signalé': 'at', 'À revoir': 'at' }[t] || '';
    return t ? '<span class="et ' + k + '">' + esc(t) + '</span>' : '';
  }
  var IC = {
    resume: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', budget: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', paiements: '<path d="M3 6h18v12H3zM3 10h18M7 15h4"/>',
    supplements: '<path d="M12 5v14M5 12h14"/>', planning: '<path d="M4 5h16v15H4zM4 9h16M8 3v4M16 3v4M8 13h5M11 16h5"/>', carnet: '<path d="M6 3h13v18H6zM6 3v18M10 8h5M10 12h5M3 7h3M3 12h3M3 17h3"/>',
    messages: '<path d="M3 6h18v12H3zM3 7l9 7 9-7"/>', reception: '<path d="M4 6l2 2 3-3M4 13l2 2 3-3M4 20l2 2 3-3M13 7h8M13 14h8M13 20h8"/>', projet: '<path d="M4 21V8l8-5 8 5v13zM9 21v-6h6v6"/>', plus: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
  };
  function ico(n) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>'; }

  /* ---------- Stockage ---------- */
  function ouvre() {
    return new Promise(function (ok, ko) {
      if (!window.indexedDB) return ko(new Error('indexedDB'));
      var r = indexedDB.open('renokito-chantier', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('chantiers', { keyPath: 'id' }); r.result.createObjectStore('photos', { keyPath: 'id' }).createIndex('chantier', 'chantier'); };
      r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); }; ok(r.result); }; r.onerror = function () { ko(r.error); };
    });
  }
  function bd(table, mode, f) {
    return new Promise(function (ok, ko) {
      var t = base.transaction(table, mode), r = f(t.objectStore(table));
      t.oncomplete = function () { ok(r && r.result); }; t.onerror = t.onabort = function () { ko(t.error || new Error('bd')); };
    });
  }
  function range(o) { return bd('chantiers', 'readwrite', function (s) { return s.put(o); }); }
  function garde() {
    c.maj = Date.now();
    return range(c).catch(function () { dis('L’enregistrement a échoué. La mémoire de votre appareil est peut-être pleine : faites une sauvegarde depuis « Projet ».', true); });
  }
  function ouvreChantier(o) { c = o; try { localStorage.setItem('rk-chantier', o.id); } catch (e) {} }
  function ajouteChantier(o) {
    return range(o).then(function () { ouvreChantier(o); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); va('resume'); });
  }

  /* ---------- Message court en bas de page ---------- */
  var tAvis;
  function dis(t, long, action, f) {
    avis.innerHTML = '<span>' + esc(t) + '</span>' + (action ? '<button type="button">' + esc(action) + '</button>' : '');
    avis.hidden = false; clearTimeout(tAvis); tAvis = setTimeout(function () { avis.hidden = true; }, long || action ? 9000 : 3500);
    if (action) $('button', avis).onclick = function () { avis.hidden = true; f(); };
  }

  /* ---------- Formulaires ---------- */
  function P() { return M.PAYS[c.pays]; }
  function CH(k) { return { ent: ['Entreprise', 'ent'], lot: ['Lot', 'lot'] }[k]; }
  var FORM = {
    entreprises: { un: 'Entreprise', oblig: 'nom', champs: function () { return [['nom', 'Nom de l’entreprise'], ['role', 'Rôle', '', 'Ex. : électricien'], ['contact', 'Personne de contact'], ['tel', 'Téléphone'], ['email', 'E-mail'], ['reg', P().reg], ['assur', P().assur]]; } },
    lots: { un: 'Lot', oblig: 'nom', champs: function () { return [['nom', 'Nom du lot', '', 'Ex. : électricité'], ['ent', 'Entreprise'], ['prevu', 'Budget prévu', 'Ce que vous aviez prévu, TVA comprise.'], ['signe', 'Contrat signé', 'Le montant du devis signé, TVA comprise.'], ['note', 'Note']]; } },
    paiements: { un: 'Facture', oblig: 'montant', champs: function () { return [['desc', 'Description', '', 'Ex. : acompte 30 %'], ['montant', 'Montant', 'TVA comprise.'], ['lot', 'Lot'], ['ent', 'Entreprise'], ['type', 'Type'], ['num', 'N° de facture'], ['date', 'Date de la facture'], ['echeance', 'À payer avant le'], ['paye', 'Payé le', 'Laissez vide tant que ce n’est pas payé.'], ['preuve', P().preuve], ['notes', 'Notes']]; } },
    supplements: { un: 'Supplément', oblig: 'desc', champs: function () { return [['desc', 'Travail demandé en plus'], ['montant', 'Montant', 'TVA comprise. Laissez vide si vous attendez le prix.'], ['lot', 'Lot'], ['ent', 'Entreprise'], ['date', 'Date de la demande'], ['raison', 'Raison'], ['statut', 'Statut'], ['accord', 'Accord écrit'], ['dateAccord', 'Date de l’accord'], ['notes', 'Remarques']]; } },
    taches: { un: 'Tâche', oblig: 'nom', champs: function () { return [['nom', 'Tâche', '', 'Ex. : pose du carrelage'], ['lot', 'Lot'], ['ent', 'Entreprise'], ['debut', 'Début'], ['fin', 'Fin'], ['statut', 'Statut'], ['avance', 'Avancement']]; } },
    carnet: { un: 'Visite', oblig: 'date', champs: function () { return [['date', 'Date'], ['presents', 'Présents'], ['travaux', 'Travaux réalisés'], ['decisions', 'Décisions prises'], ['problemes', 'Problèmes et questions'], ['photos', 'Photos'], ['photosRef', 'Où sont les autres photos'], ['action', 'Action à faire'], ['qui', 'Pour qui'], ['fait', 'Action faite']]; } },
    controles: { un: 'Point à contrôler', oblig: 'element', champs: function () { return [['piece', 'Pièce'], ['element', 'Élément'], ['point', 'Point à contrôler'], ['etat', 'État'], ['defaut', 'Description du défaut'], ['ent', 'Entreprise'], ['constate', 'Constaté le'], ['signale', 'Signalé par écrit le'], ['corrige', 'Corrigé le']]; } }
  };
  function saisie(k, type, v, aide, ex) {
    var a = ' id="f-' + k + '" name="' + k + '"' + (aide ? ' aria-describedby="a-' + k + '"' : ''), s;
    if (type === 'ent' || type === 'lot') {
      var m = type === 'ent' ? 'entreprises' : 'lots';
      return '<select' + a + ' data-cree="' + m + '"><option value="">–</option>' + c[m].map(function (x) { return '<option value="' + x.id + '"' + (x.id === v ? ' selected' : '') + '>' + esc(x.nom) + '</option>'; }).join('') + '<option value="+">+ Ajouter…</option></select><input type="text" class="cree" aria-label="Nom à ajouter" placeholder="Nom à ajouter" maxlength="200" hidden>';
    }
    if (Array.isArray(type)) {
      if (type.length <= 4) return '<div class="seg" role="radiogroup" aria-labelledby="l-' + k + '">' + type.map(function (x) { return '<label><input type="radio" name="' + k + '" value="' + esc(x) + '"' + (x === v ? ' checked' : '') + '><span>' + esc(x) + '</span></label>'; }).join('') + '</div>';
      return '<select' + a + '><option value="">–</option>' + type.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>';
    }
    if (type === 'long') return '<textarea' + a + ' rows="3" maxlength="5000">' + esc(v) + '</textarea>';
    if (type === 'date') return '<input type="date"' + a + ' value="' + esc(v) + '">';
    if (type === 'pct') { s = Math.round((v || 0) * 100); return '<div class="glis"><input type="range"' + a + ' min="0" max="100" step="5" value="' + s + '"><output>' + s + ' %</output></div>'; }
    if (type === 'photos') return '<div class="phs" id="phs"></div><label class="btn btn-line btn-sm ajph">Ajouter des photos<input type="file" id="f-photos" accept="image/*" multiple></label>';
    return '<input type="' + (k === 'email' ? 'email' : k === 'tel' ? 'tel' : 'text') + '"' + a + (type === 'montant' ? ' inputmode="decimal" autocomplete="off"' : '') + ' maxlength="500" value="' + esc(type === 'montant' && v != null ? String(v).replace('.', c.monnaie === 'EUR' ? ',' : '.') : v) + '"' + (ex ? ' placeholder="' + esc(ex) + '"' : '') + '>';
  }
  function champsHtml(champs, sch, o) {
    return champs.map(function (f) {
      var t = sch[f[0]], grp = Array.isArray(t) && t.length <= 4;
      return '<div class="field fl-' + (t === 'date' || t === 'montant' ? 'demi' : 'plein') + '">' + (grp || t === 'photos' ? '<span class="lab" id="l-' + f[0] + '">' : '<label for="f-' + f[0] + '">') + esc(f[1]) + (t === 'montant' && !/jours/.test(f[1]) ? ' (' + c.monnaie + ')' : '') + (grp || t === 'photos' ? '</span>' : '</label>') +
        saisie(f[0], t, o[f[0]], f[2], f[3]) + (f[2] ? '<small id="a-' + f[0] + '">' + esc(f[2]) + '</small>' : '') + '<span class="err" data-err="' + f[0] + '"></span></div>';
    }).join('');
  }
  /* Lit le formulaire ; renvoie null si une valeur est illisible ou manquante. */
  function lit(form, champs, sch, oblig) {
    var r = {}, crees = [], mal = null;
    function faute(k, t) { $('[data-err="' + k + '"]', form).textContent = t; mal = mal || k; }
    form.querySelectorAll('[data-err]').forEach(function (e) { e.textContent = ''; });
    champs.forEach(function (f) {
      var k = f[0], t = sch[k], e = form.elements[k];
      if (t === 'photos') return;
      if (Array.isArray(t) && t.length <= 4) { var x = form.querySelector('[name="' + k + '"]:checked'); r[k] = x ? x.value : ''; return; }
      var v = e.value.trim();
      if (t === 'montant') { r[k] = M.nombre(v); if (v && r[k] === null) faute(k, 'Écrivez un montant, par exemple 1250.50.'); }
      else if (t === 'pct') r[k] = +v / 100;
      else if ((t === 'ent' || t === 'lot') && v === '+') {
        var n = e.nextElementSibling.value.trim(), m = e.dataset.cree;
        if (!n) faute(k, 'Écrivez le nom, ou choisissez dans la liste.');
        else { var deja = c[m].filter(function (y) { return y.nom.toLowerCase() === n.toLowerCase(); })[0]; if (deja) r[k] = deja.id; else { var neuf = { id: M.id() }; Object.keys(M.SCHEMA[m]).forEach(function (z) { neuf[z] = M.SCHEMA[m][z] === 'montant' ? null : ''; }); neuf.nom = n; crees.push([m, neuf]); r[k] = neuf.id; } }
      } else r[k] = v;
    });
    if (oblig && !mal && (r[oblig] === '' || r[oblig] == null)) faute(oblig, 'Ce champ est nécessaire.');
    if (r.debut && r.fin && r.fin < r.debut) faute('fin', 'La fin est avant le début.');
    if (mal) { var el = form.elements[mal]; if (el && el.focus) el.focus(); return null; }
    crees.forEach(function (x) { c[x[0]].push(x[1]); });
    return r;
  }
  dlg.addEventListener('change', function (e) { var s = e.target; if (s.dataset && s.dataset.cree) { var i = s.nextElementSibling; i.hidden = s.value !== '+'; if (!i.hidden) i.focus(); } });
  dlg.addEventListener('input', function (e) { if (e.target.type === 'range') e.target.nextElementSibling.textContent = e.target.value + ' %'; });

  function boite(titre, corps, pied, cls) {
    dlg.className = cls || '';
    dlg.innerHTML = '<form method="dialog" novalidate><header><h2 id="dlg-t">' + esc(titre) + '</h2><button type="button" class="x" data-fermer aria-label="Fermer">×</button></header><div class="corps">' + corps + '</div>' + (pied ? '<footer>' + pied + '</footer>' : '') + '</form>';
    if (!dlg.open) dlg.showModal();
    $('.corps', dlg).scrollTop = 0;
    return $('form', dlg);
  }
  function ferme() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('click', function (e) { if (e.target.closest('[data-fermer]')) ferme(); });
  dlg.addEventListener('close', function () { liberePhotos(); dlg.innerHTML = ''; });

  function edite(m, i, defaut) {
    var F = FORM[m], o = i ? M.trouve(c, m, i) : null, sch = M.SCHEMA[m], champs = F.champs(), val = o || defaut || {}, photos = (val.photos || []).slice(), neuves = [];
    var form = boite(o ? F.un : 'Ajouter : ' + F.un.toLowerCase(), '<div class="grille">' + champsHtml(champs, sch, val) + '</div>', (o ? '<button type="button" class="btn btn-line btn-sm sup" data-sup>Supprimer</button>' : '') + '<button type="submit" class="btn btn-mark">Enregistrer</button>');
    if (sch.photos) {
      montrePhotos(photos);
      $('#f-photos').addEventListener('change', function (e) {
        var fs = Array.prototype.slice.call(e.target.files); e.target.value = '';
        fs.reduce(function (p, f) { return p.then(function () { return reduit(f).then(function (b) { var ph = { id: M.id(), chantier: c.id, type: 'image/jpeg', data: b }; return bd('photos', 'readwrite', function (s) { return s.put(ph); }).then(function () { photos.push(ph.id); neuves.push(ph.id); return montrePhotos(photos); }); }); }); }, Promise.resolve())
          .catch(function () { dis('Une photo n’a pas pu être ajoutée. Essayez en JPG, ou vérifiez la place libre sur l’appareil.', true); });
      });
      $('#phs').addEventListener('click', function (e) { var b = e.target.closest('[data-oteph]'); if (b) { photos = photos.filter(function (x) { return x !== b.dataset.oteph; }); montrePhotos(photos); } });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = lit(form, champs, sch, F.oblig); if (!r) return;
      if (sch.photos) r.photos = photos;
      if (m === 'taches') { if (r.statut === 'Terminé') r.avance = 1; else if (r.avance === 1 && r.statut) { r.statut = 'Terminé'; } }
      if (m === 'supplements' && r.accord === 'Oui' && !r.dateAccord && !(o && o.accord === 'Oui')) r.dateAccord = M.auj();
      if (m === 'controles' && r.etat === 'Défaut' && !r.constate) r.constate = M.auj();
      if (o) Object.keys(r).forEach(function (k) { o[k] = r[k]; });
      else { r.id = M.id(); Object.keys(sch).forEach(function (k) { if (r[k] === undefined) r[k] = sch[k] === 'photos' ? [] : sch[k] === 'montant' || sch[k] === 'pct' ? null : ''; }); c[m].push(r); }
      garde().then(function () { ferme(); dessine(); dis('Enregistré.'); });
    });
    var sup = $('[data-sup]', form);
    if (sup) sup.addEventListener('click', function () {
      var pos = c[m].indexOf(o), liens = [];
      /* Un lot ou une entreprise supprimé reste vide dans les lignes qui l'utilisaient ; « Annuler » remet tout. */
      if (m === 'lots' || m === 'entreprises') { var k = m === 'lots' ? 'lot' : 'ent'; Object.keys(M.SCHEMA).forEach(function (t) { if (M.SCHEMA[t][k]) c[t].forEach(function (l) { if (l[k] === o.id) { liens.push([l, k]); l[k] = ''; } }); }); }
      c[m].splice(pos, 1);
      garde().then(function () {
        ferme(); dessine();
        dis('Supprimé.', true, 'Annuler', function () { c[m].splice(pos, 0, o); liens.forEach(function (x) { x[0][x[1]] = o.id; }); garde().then(dessine); });
      });
    });
  }

  /* ---------- Photos ---------- */
  var urls = [];
  function liberePhotos() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }
  function photo(i) { return bd('photos', 'readonly', function (s) { return s.get(i); }); }
  function reduit(f) {
    return new Promise(function (ok, ko) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('image')); };
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
        cv.toBlob(function (b) { b ? b.arrayBuffer().then(ok, ko) : ko(new Error('image')); }, 'image/jpeg', 0.8);
      };
      im.src = u;
    });
  }
  function urlPhoto(i) { return photo(i).then(function (p) { if (!p) return null; var u = URL.createObjectURL(new Blob([p.data], { type: 'image/jpeg' })); urls.push(u); return u; }); }
  function montrePhotos(l) {
    return Promise.all(l.map(urlPhoto)).then(function (us) {
      var z = $('#phs'); if (!z) return;
      z.innerHTML = us.map(function (u, i) { return '<figure>' + (u ? '<a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="Photo ' + (i + 1) + '"></a>' : '<span>Photo absente</span>') + '<button type="button" data-oteph="' + l[i] + '" aria-label="Retirer la photo ' + (i + 1) + '">×</button></figure>'; }).join('');
    });
  }

  /* ---------- Pages ---------- */
  var PAGES = [['resume', 'Résumé'], ['budget', 'Budget'], ['paiements', 'Paiements'], ['supplements', 'Suppléments'], ['planning', 'Planning'], ['carnet', 'Carnet'], ['reception', 'Réception'], ['messages', 'Messages'], ['projet', 'Projet']];
  var BAS = ['resume', 'budget', 'planning', 'carnet'];
  function tete(t, sous, m, txt) { return '<div class="tp"><div><h1>' + t + '</h1>' + (sous ? '<p>' + sous + '</p>' : '') + '</div>' + (m ? '<button type="button" class="btn btn-mark btn-sm" data-ajoute="' + m + '">' + txt + '</button>' : '') + '</div>'; }
  function vide(t) { return '<p class="vide">' + t + '</p>'; }
  function meta(l) { return l.filter(Boolean).map(esc).join(' · '); }
  function ligne(m, o, titre, sous, droite, et) { return '<li><button type="button" class="lg" data-edite="' + m + ':' + o.id + '"><span class="g"><b>' + esc(titre) + '</b>' + (sous ? '<small>' + sous + '</small>' : '') + '</span><span class="d">' + (droite ? '<b class="num">' + droite + '</b>' : '') + (et || '') + '</span></button></li>'; }
  function ent(o) { return M.nomDe(c, 'entreprises', o.ent); }
  function lot(o) { return M.nomDe(c, 'lots', o.lot); }

  function aFaire(t) {
    var l = [];
    function p(rang, go, titre, sous) { l.push([rang, go, titre, sous]); }
    c.paiements.forEach(function (x) {
      var s = M.statutPaiement(x, t), n = x.desc || lot(x) || 'Facture';
      if (s === 'En retard') p(0, 'paiements:' + x.id, 'Facture en retard : ' + n, meta([sou(x.montant), 'à payer avant le ' + jma(x.echeance), ent(x)]));
      else if (s === 'À payer' && x.echeance && M.jour(x.echeance) - M.jour(t) <= 7) p(2, 'paiements:' + x.id, 'À payer cette semaine : ' + n, meta([sou(x.montant), 'avant le ' + jma(x.echeance), ent(x)]));
      if (s && s !== 'Payé' && x.type === 'Solde' && x.preuve !== 'Oui' && c.pays === 'ch') p(1, 'paiements:' + x.id, 'Avant de payer le solde : ' + n, 'Demandez la preuve que les sous-traitants sont payés.');
    });
    c.supplements.forEach(function (x) { var a = M.alerteSupplement(x, t); if (a) p(1, 'supplements:' + x.id, a + ' : ' + x.desc, meta([x.montant == null ? 'prix à demander' : sou(x.montant), ent(x)])); });
    c.taches.forEach(function (x) {
      if (x.statut === 'Bloqué') p(0, 'taches:' + x.id, 'Tâche bloquée : ' + x.nom, meta([ent(x)]));
      else if (x.statut !== 'Terminé' && x.fin && x.fin < t) p(1, 'taches:' + x.id, 'Tâche en retard : ' + x.nom, meta(['fin prévue le ' + jma(x.fin), ent(x)]));
      else if ((x.statut === 'À venir' || !x.statut) && x.debut && x.debut >= t && M.jour(x.debut) - M.jour(t) <= 7) p(3, 'taches:' + x.id, 'Commence bientôt : ' + x.nom, meta(['le ' + jma(x.debut), ent(x)]));
    });
    c.controles.forEach(function (x) {
      var s = M.statutControle(c, x, t), f = M.limite(c, x);
      if (s === 'À signaler' || s === 'Délai dépassé') p(0, 'controles:' + x.id, (s === 'Délai dépassé' ? 'Délai dépassé pour un défaut : ' : 'Défaut à signaler par écrit : ') + x.element, meta([x.piece, f && 'avant le ' + jma(f), ent(x)]));
    });
    c.carnet.forEach(function (x) { if (x.action && x.fait !== 'Oui') p(2, 'carnet:' + x.id, x.action, meta([x.qui && 'pour ' + x.qui, 'noté le ' + jma(x.date)])); });
    var utilises = {}; c.lots.forEach(function (x) { if (x.signe && x.ent) utilises[x.ent] = 1; });
    c.entreprises.forEach(function (x) { if (utilises[x.id] && x.assur !== 'Oui') p(3, 'entreprises:' + x.id, 'Assurance à vérifier : ' + x.nom, esc(P().assur.replace(' vérifiée', ''))); });
    return l.sort(function (a, b) { return a[0] - b[0]; });
  }

  var BTA = '<button type="button" class="btn btn-line btn-sm" data-act="agenda">Mettre les dates dans mon agenda</button>';
  var V = {
    resume: function (r, t) {
      var f = aFaire(t), h = tete(esc(c.nom || 'Mon chantier'), meta([c.adresse, c.debut && c.fin && 'du ' + jma(c.debut) + ' au ' + jma(c.fin)]));
      if (c.exemple) h += '<p class="info">Ce chantier est un exemple inventé. Modifiez ce que vous voulez, puis <button type="button" class="lien" data-act="nouveau">créez le vôtre</button>.</p>';
      else if ((c.lots.length > 0 || c.paiements.length > 0) && Date.now() - (c.sauve || 0) > 7 * 86400000 && (r.engage || r.paye || c.carnet.length)) h += '<p class="info">Vos données sont seulement sur cet appareil. <button type="button" class="lien" data-act="sauver">Enregistrer une sauvegarde</button></p>';
      h += '<dl class="ch"><div><dt>Engagé</dt><dd>' + sou(r.engage) + '</dd><small>' + (r.sup ? 'dont ' + sou(r.sup) + ' de suppléments' : 'devis signés') + '</small></div><div><dt>Payé</dt><dd>' + sou(r.paye) + '</dd><small>' + (r.engage ? pc(r.paye / r.engage) + ' du montant engagé' : 'aucun contrat signé') + '</small></div>' +
        '<div><dt>Reste à payer</dt><dd>' + sou(r.reste) + '</dd><small>' + (r.retards ? '<em>' + pl(r.retards, 'facture en retard', 'factures en retard') + '</em>' : 'aucune facture en retard') + '</small></div><div><dt>Réserve restante</dt><dd' + (r.reserveReste < 0 ? ' class="ko"' : '') + '>' + sou(r.reserveReste) + '</dd><small>sur ' + sou(r.reserve) + ' prévus</small></div></dl>';
      h += '<section class="bloc"><h2>À faire</h2>' + (f.length ? '<ul class="liste">' + f.slice(0, filtre.tout ? 999 : 6).map(function (x) { return '<li><button type="button" class="lg r' + x[0] + '" data-edite="' + x[1] + '"><span class="g"><b>' + esc(x[2]) + '</b>' + (x[3] ? '<small>' + x[3] + '</small>' : '') + '</span></button></li>'; }).join('') + '</ul>' + (f.length > 6 && !filtre.tout ? '<button type="button" class="lien" data-act="tout">Voir les ' + f.length + ' points</button>' : '') : vide('Rien d’urgent. Notez vos devis, vos factures et vos dates : ce qui demande votre attention s’affichera ici.')) + '</section>';
      h += '<section class="bloc"><h2>Avancement</h2><div class="av"><div class="jg"><i style="width:' + Math.round(r.avance * 100) + '%"></i></div><p><b>' + pc(r.avance) + '</b> · ' + r.finies + ' sur ' + pl(c.taches.length, 'tâche terminée', 'tâches terminées') + (r.attente ? ' · ' + pl(r.attente, 'supplément à décider', 'suppléments à décider') + ' (' + sou(r.attenteMontant) + ')' : '') + (r.defauts ? ' · ' + pl(r.defauts, 'défaut ouvert', 'défauts ouverts') : '') + '</p></div></section>';
      return h;
    },
    budget: function (r) {
      var h = tete('Budget', 'Montants TVA comprise. Les suppléments acceptés et les paiements s’ajoutent tout seuls.', 'lots', 'Ajouter un lot');
      h += '<ul class="liste">' + c.lots.map(function (l, i) {
        var x = r.lots[i], depasse = l.prevu && x.ecart > 0;
        return '<li><button type="button" class="lg lot" data-edite="lots:' + l.id + '"><span class="g"><b>' + esc(l.nom) + '</b><small>' + (meta([ent(l), x.sup && 'dont ' + sou(x.sup) + ' de suppléments']) || (x.engage ? '' : 'pas encore de contrat')) + '</small>' + (l.note ? '<small>' + lignesTxt(l.note) + '</small>' : '') + '</span>' +
          '<span class="d"><b class="num">' + (x.engage || l.signe != null ? sou(x.engage, true) : '–') + '</b><small class="num">prévu ' + (l.prevu == null ? '–' : sou(l.prevu, true)) + (depasse ? ' · <em>+' + sou(x.ecart, true) + '</em>' : '') + '</small></span>' +
          (x.engage ? '<span class="jl"><span class="jg"><i style="width:' + Math.min(100, Math.max(0, Math.round(x.pct * 100))) + '%"></i></span><small>payé ' + sou(x.paye, true) + ' · reste ' + sou(x.reste, true) + '</small></span>' : '') + '</button></li>';
      }).join('') + '</ul>';
      h += '<section class="bloc"><h2>Synthèse</h2><dl class="syn">' + [['Budget prévu des lots', r.prevu], ['Réserve pour imprévus (' + pc(c.reserve) + ')', r.reserve], ['Budget réel (lots et réserve)', r.reel], ['Budget disponible', c.budget], ['Marge', r.marge], ['Total engagé', r.engage], ['Réserve restante', r.reserveReste]].map(function (x) { return '<div><dt>' + x[0] + '</dt><dd class="num' + (x[1] < 0 ? ' ko' : '') + '">' + sou(x[1]) + '</dd></div>'; }).join('') + '</dl><p class="aide">Le budget disponible et la réserve se règlent dans <button type="button" class="lien" data-va="projet">Projet</button>.</p></section>';
      return h + '<section class="bloc"><h2>Un autre corps de métier à choisir ?</h2><p class="aide">Comparez les devis avant de signer. Celui que vous retenez s’ajoute à ce chantier, sans toucher à ce que vous avez déjà noté.</p><p class="bts"><a class="btn btn-line btn-sm" href="' + (c.pays === 'fr' ? '../fr/comparateur.html' : '../ch/comparateur.html') + '">Comparer des devis</a></p></section>';
    },
    paiements: function (r, t) {
      var rang = { 'En retard': 0, 'À payer': 1, 'Payé': 2, '': 3 }, l = c.paiements.slice().sort(function (a, b) { var x = rang[M.statutPaiement(a, t)], y = rang[M.statutPaiement(b, t)]; return x - y || (x === 2 ? b.paye.localeCompare(a.paye) : (a.echeance || '9').localeCompare(b.echeance || '9')); });
      return tete('Paiements', 'Payé ' + sou(r.paye) + ' sur ' + sou(r.engage) + ' engagés.', 'paiements', 'Ajouter une facture') + (l.length ? '<ul class="liste">' + l.map(function (x) {
        var s = M.statutPaiement(x, t);
        return ligne('paiements', x, x.desc || x.type || 'Facture', meta([ent(x), lot(x), s === 'Payé' ? 'payé le ' + jma(x.paye) : x.echeance && 'à payer avant le ' + jma(x.echeance)]), sou(x.montant, true), pill(s));
      }).join('') + '</ul>' : vide('Notez chaque facture dès qu’elle arrive, avec sa date limite. Quand vous l’avez payée, ajoutez la date.')) + (c.paiements.some(function (x) { return M.statutPaiement(x, t) === 'À payer' && x.echeance; }) ? '<p class="bts">' + BTA + '</p>' : '') +
        '<p class="aide">' + (c.pays === 'ch' ? 'Avant le solde, demandez la preuve que les sous-traitants sont payés (hypothèque légale).' : 'Vous pouvez retenir jusqu’à 5 % du prix jusqu’à la levée des réserves (retenue de garantie).') + '</p>';
    },
    supplements: function (r, t) {
      var rang = { 'En attente': 0, '': 0, 'Accepté': 1, 'Refusé': 2 }, l = c.supplements.slice().sort(function (a, b) { return rang[a.statut] - rang[b.statut] || (b.date || '').localeCompare(a.date || ''); });
      return tete('Suppléments', 'Acceptés : ' + sou(r.sup) + (r.attente ? '. À décider : ' + sou(r.attenteMontant) + '.' : '.'), 'supplements', 'Ajouter un supplément') + (l.length ? '<ul class="liste">' + l.map(function (x) {
        var a = M.alerteSupplement(x, t);
        return ligne('supplements', x, x.desc, meta([ent(x), lot(x), x.date && 'demandé le ' + jma(x.date), a]), x.montant == null ? 'prix ?' : sou(x.montant, true), pill(a === 'Accord écrit manquant' ? a : x.statut));
      }).join('') + '</ul>' : vide('Un travail en plus du devis ? Notez-le ici avant qu’il commence, avec son prix.')) + '<p class="aide">Aucun supplément ne commence avant votre accord écrit, avec le prix.</p>';
    },
    planning: function (r, t) {
      var l = c.taches.slice().sort(function (a, b) { return (a.debut || '9').localeCompare(b.debut || '9') || (a.fin || '9').localeCompare(b.fin || '9'); }), ds = [];
      var h = tete('Planning', c.taches.length ? r.finies + ' sur ' + pl(c.taches.length, 'tâche terminée', 'tâches terminées') + ', avancement ' + pc(r.avance) + '.' : '', 'taches', 'Ajouter une tâche');
      var prep = M.etapes(c).length ? '<button type="button" class="btn btn-line btn-sm" data-act="etapes">Préparer à partir de mes lots</button>' : '';
      if (!l.length) return h + vide('Ajoutez les grandes étapes avec leurs dates. Demandez-les à l’entreprise par écrit : elles serviront de référence en cas de retard.') + (prep && '<p class="bts">' + prep + '</p>');
      l.forEach(function (x) { if (x.debut) ds.push(x.debut); if (x.fin) ds.push(x.fin); });
      var a, z, axe = '', auj = '';
      if (ds.length) {
        ds.sort(); a = M.jour(ds[0]); z = Math.max(M.jour(ds[ds.length - 1]) + 1, a + 7);
        var pas = Math.max(1, Math.ceil((z - a) / 7 / 6)) * 7;
        for (var d = a; d < z; d += pas) axe += '<span style="left:' + (100 * (d - a) / (z - a)).toFixed(2) + '%">' + jma(M.plus(ds[0], d - a), true) + '</span>';
        var tj = M.jour(t); if (tj >= a && tj < z) auj = '<u style="left:' + (100 * (tj + 0.5 - a) / (z - a)).toFixed(2) + '%"></u>';
        axe = '<div class="axe" aria-hidden="true"><div>' + axe + auj + '</div></div>';
      }
      return h + axe + '<ul class="liste pla">' + l.map(function (x) {
        var retard = x.statut !== 'Terminé' && x.fin && x.fin < t, b = '';
        if (x.debut && x.fin) b = '<span class="fr">' + auj + '<i class="' + (x.statut === 'Terminé' ? 'ok' : x.statut === 'Bloqué' || retard ? 'ko' : '') + '" style="left:' + (100 * (M.jour(x.debut) - a) / (z - a)).toFixed(2) + '%;width:' + (100 * M.duree(x) / (z - a)).toFixed(2) + '%"><s style="width:' + Math.round((x.avance || 0) * 100) + '%"></s></i></span>';
        return '<li><button type="button" class="lg" data-edite="taches:' + x.id + '"><span class="g"><b>' + esc(x.nom) + '</b><small>' + meta([x.debut && x.fin ? jma(x.debut, true) + ' au ' + jma(x.fin, true) + ' (' + M.duree(x) + ' j)' : 'dates à fixer', ent(x)]) + '</small></span><span class="d">' + pill(retard && x.statut !== 'Bloqué' ? 'En retard' : x.statut) + (x.avance && x.avance < 1 ? '<small class="num">' + pc(x.avance) + '</small>' : '') + '</span>' + b + '</button></li>';
      }).join('') + '</ul><p class="bts">' + prep + BTA + '</p>';
    },
    carnet: function () {
      var l = c.carnet.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      return tete('Carnet', 'Une note par visite ou par semaine. En cas de litige, ce carnet vous sert de mémoire.', 'carnet', 'Ajouter une visite') + (l.length ? '<ul class="liste car">' + l.map(function (x) {
        return '<li><button type="button" class="lg" data-edite="carnet:' + x.id + '"><span class="g"><b>' + jma(x.date) + '</b><small>' + meta([x.presents]) + '</small>' + [['', x.travaux], ['Décidé : ', x.decisions], ['Problème : ', x.problemes], [x.fait === 'Oui' ? 'Fait : ' : 'À faire : ', x.action && x.action + (x.qui ? ' (' + x.qui + ')' : '')]].filter(function (y) { return y[1]; }).map(function (y) { return '<span class="p">' + (y[0] ? '<i>' + y[0] + '</i>' : '') + lignesTxt(y[1]) + '</span>'; }).join('') + '</span>' + (x.photos.length ? '<span class="d"><small>' + pl(x.photos.length, 'photo', 'photos') + '</small></span>' : '') + '</button></li>';
      }).join('') + '</ul>' : vide('Notez qui était là, ce qui a été fait et ce que vous avez décidé. Ajoutez des photos, surtout avant que les murs soient refermés.'));
    },
    reception: function (r, t) {
      var g = {}, ordre = [], vus = c.controles.filter(function (x) { return x.etat; }).length;
      c.controles.forEach(function (x) { var p = x.piece || 'Autre'; if (!g[p]) { g[p] = []; ordre.push(p); } g[p].push(x); });
      return tete('Réception', vus + (vus > 1 ? ' points contrôlés' : ' point contrôlé') + ' sur ' + c.controles.length + '. ' + (r.defauts ? pl(r.defauts, 'défaut ouvert', 'défauts ouverts') + '.' : 'Contrôlez de jour, pièce par pièce.'), 'controles', 'Ajouter un point') + ordre.map(function (p) {
        return '<section class="bloc"><h2>' + esc(p) + '</h2><ul class="liste rec">' + g[p].map(function (x) {
          var s = M.statutControle(c, x, t), f = M.limite(c, x);
          return '<li><button type="button" class="lg" data-edite="controles:' + x.id + '"><span class="g"><b>' + esc(x.element) + '</b><small>' + esc(x.point) + '</small>' + (x.etat && x.etat !== 'OK' ? '<span class="p">' + lignesTxt(x.defaut || 'Décrivez le défaut') + '</span><small>' + meta([ent(x), !x.signale && !x.corrige && x.etat === 'Défaut' && f && 'à signaler avant le ' + jma(f), x.signale && 'signalé le ' + jma(x.signale), x.corrige && 'corrigé le ' + jma(x.corrige)]) + '</small>' : '') + '</span>' + (s && s !== x.etat ? '<span class="d">' + pill(s) + '</span>' : '') + '</button>' +
            '<span class="seg pt" role="group" aria-label="État : ' + esc(x.element) + '">' + ['OK', 'Défaut', 'À revoir'].map(function (e) { return '<button type="button" aria-pressed="' + (x.etat === e) + '" data-etat="' + x.id + ':' + e + '">' + e + '</button>'; }).join('') + '</span></li>';
        }).join('') + '</ul></section>';
      }).join('') + '<p class="aide">' + (c.pays === 'fr' ? 'Le jour de la réception, notez chaque défaut comme réserve dans le procès-verbal.' : 'Signalez chaque défaut par écrit, avec une photo, avant la date limite.') + '</p>';
    },
    messages: function () {
      return tete('Messages', 'Onze messages pour écrire aux entreprises. Ce que vous avez noté dans le chantier est déjà rempli, il reste à compléter les [crochets].') + '<ul class="liste">' + window.RKMSG[c.pays].map(function (m, i) {
        return '<li><button type="button" class="lg" data-msg="' + i + '"><span class="g"><b>' + esc(m.quand) + '</b><small>' + esc(m.objet) + '</small></span></button></li>';
      }).join('') + '</ul><p class="aide">Rien n’est envoyé d’ici : vous copiez le texte ou vous l’ouvrez dans votre messagerie, et vous l’envoyez vous-même.</p>';
    },
    projet: function () {
      function l(x, v) { return '<div><dt>' + x + '</dt><dd>' + v + '</dd></div>'; }
      return tete('Projet') + '<section class="bloc"><dl class="syn">' + l('Nom', esc(c.nom || '–')) + l('Adresse', esc(c.adresse || '–')) + l('Maître de l’ouvrage', esc(c.mo || '–')) + l('Dates prévues', c.debut || c.fin ? jma(c.debut) + ' au ' + jma(c.fin) : '–') + l('Budget disponible', sou(c.budget)) + l('Réserve pour imprévus', pc(c.reserve)) + l(esc(P().delaiNom), c.delai) + l(esc(P().reception), jma(c.reception)) + '</dl><p class="bts"><button type="button" class="btn btn-line btn-sm" data-act="reglages">Modifier</button></p></section>' +
        '<section class="bloc"><div class="tb"><h2>Entreprises</h2><button type="button" class="btn btn-line btn-sm" data-ajoute="entreprises">Ajouter</button></div>' + (c.entreprises.length ? '<ul class="liste">' + c.entreprises.map(function (e) { return ligne('entreprises', e, e.nom, meta([e.role, e.contact, e.tel, e.email]), '', e.assur === 'Oui' ? '<small>assurance vérifiée</small>' : ''); }).join('') + '</ul>' : vide('Ajoutez les entreprises et leurs contacts.')) + '</section>' +
        '<section class="bloc"><h2>Garder vos données</h2><p class="aide">Tout est enregistré dans ce navigateur, sur cet appareil. Rien ne nous est envoyé. Si vous effacez les données du navigateur, le chantier est perdu, et Safari peut les effacer si vous ne venez pas pendant 7 jours. Faites une sauvegarde de temps en temps : elle sert aussi à passer d’un appareil à l’autre.</p>' +
        '<div class="bts"><button type="button" class="btn btn-mark btn-sm" data-act="sauver">Enregistrer une sauvegarde</button><button type="button" class="btn btn-line btn-sm" data-act="excel">Exporter en Excel</button><button type="button" class="btn btn-line btn-sm" data-act="pdf">Imprimer ou PDF</button></div>' + (c.sauve ? '<p class="aide">Dernière sauvegarde : ' + jma(new Date(c.sauve).toISOString().slice(0, 10)) + '.</p>' : '') + '</section>' +
        blocInstalle() + '<section class="bloc"><h2>Mes chantiers</h2><div id="chantiers"></div><div class="bts"><button type="button" class="btn btn-line btn-sm" data-act="nouveau">Nouveau chantier</button><button type="button" class="btn btn-line btn-sm" data-act="importer">Importer un fichier</button></div></section>';
    }
  };

  function dessineNav() {
    nav.hidden = !c; document.body.classList.toggle('avec-nav', !!c);
    $('#titre-chantier').textContent = c ? c.nom || 'Mon chantier' : '';
    nav.innerHTML = c ? PAGES.map(function (p) { return '<button type="button" data-va="' + p[0] + '"' + (p[0] === page ? ' aria-current="page"' : '') + (BAS.indexOf(p[0]) < 0 ? ' class="gd"' : '') + '>' + ico(p[0]) + '<span>' + p[1] + '</span></button>'; }).join('') + '<button type="button" class="pt-plus" data-act="plus"' + (BAS.indexOf(page) < 0 ? ' aria-current="page"' : '') + '>' + ico('plus') + '<span>Plus</span></button>' : '';
  }
  function dessine() {
    dessineNav();
    $('#accueil').hidden = !!c; vue.hidden = !c;
    if (!c) { listeAccueil(); return; }
    vue.innerHTML = V[page](M.calcule(c, M.auj()), M.auj());
    if (page === 'projet') listeChantiers($('#chantiers'));
  }
  function va(p, sansHash) { page = V[p] ? p : 'resume'; filtre = {}; ferme(); dessine(); window.scrollTo(0, 0); if (!sansHash && location.hash !== '#' + page) location.hash = page; }
  window.addEventListener('hashchange', function () { if (c) va(location.hash.slice(1), true); });

  function tous() { return bd('chantiers', 'readonly', function (s) { return s.getAll(); }).then(function (l) { return l.sort(function (a, b) { return b.maj - a.maj; }); }); }
  function listeChantiers(z) {
    return tous().then(function (l) {
      if (!z) return;
      z.innerHTML = l.length ? '<ul class="liste">' + l.map(function (x) { return '<li class="chl"><button type="button" class="lg" data-ouvre="' + x.id + '"><span class="g"><b>' + esc(x.nom || 'Mon chantier') + '</b><small>modifié le ' + new Date(x.maj).toLocaleDateString('fr-CH') + (x.exemple ? ' · exemple' : '') + (c && x.id === c.id ? ' · ouvert' : '') + '</small></span></button>' + '<button type="button" class="lien" data-efface="' + x.id + '">Supprimer</button></li>'; }).join('') + '</ul>' : '';
    });
  }
  function listeAccueil() { if (!base) return; tous().then(function (l) { $('#reprendre').hidden = !l.length; }); listeChantiers($('#reprendre div')); }

  /* ---------- Messages ---------- */
  function choixMessage(source) {
    var t = M.auj();
    if (source === 'tache') return { nom: 'Quelle tâche ?', l: c.taches.filter(function (x) { return x.statut !== 'Terminé'; }), titre: function (x) { return x.nom + (x.fin && x.fin < t ? ' (en retard)' : ''); } };
    if (source === 'supplement') return { nom: 'Quel supplément ?', l: c.supplements, titre: function (x) { return x.desc; } };
    if (source === 'facture') return { nom: 'Quelle facture ?', l: c.paiements, titre: function (x) { return (x.desc || x.type || 'Facture') + (x.montant == null ? '' : ', ' + sou(x.montant)); } };
    if (source === 'defaut') return { nom: 'Quel défaut ?', l: c.controles.filter(function (x) { return (x.etat === 'Défaut' || x.etat === 'À revoir') && !x.corrige; }), titre: function (x) { return (x.piece ? x.piece + ', ' : '') + x.element; } };
    return null;
  }
  function remplit(m, e, x) {
    var val = { adresse: c.adresse, 'Votre nom': c.mo, nom: e && (e.contact || e.nom) }, n = 0, montant = null;
    if (m.source === 'tache' && x) val['tâche'] = x.nom;
    if (m.source === 'supplement' && x) { val.description = x.desc; montant = x.montant; }
    if (m.source === 'facture' && x) { val['numéro'] = x.num; montant = x.montant; }
    if (m.source === 'defaut' && x) { val['pièce, élément'] = (x.piece ? x.piece + ', ' : '') + x.element; val['description précise'] = val.description = x.defaut; }
    if (!m.source && e) montant = c.lots.reduce(function (s, l) { return s + (l.ent === e.id ? l.signe || 0 : 0); }, 0) || null;
    if (montant != null) val.montant = sou(montant, true);
    function mets(s) {
      return s.replace(/\[([^\]]+)\]/g, function (tout, k) {
        if (k === 'date') { var q = m.dates[n++], d = q === 'reception' ? c.reception : q && x && x[q]; return d ? jma(d) : tout; }
        return val[k] || tout;
      });
    }
    var objet = mets(m.objet), texte = mets(m.texte);
    if (m.source === 'reserves' && e) {
      var res = c.controles.filter(function (y) { return y.ent === e.id && y.etat && y.etat !== 'OK' && !y.corrige; });
      if (res.length) texte = texte.replace('- [réserve 1]\n- [réserve 2]', function () { return res.map(function (y) { return '- ' + (y.piece ? y.piece + ', ' : '') + y.element + (y.defaut ? ' : ' + y.defaut : ''); }).join('\n'); });
    }
    return { objet: objet, texte: texte };
  }
  function message(i) {
    var m = window.RKMSG[c.pays][i], ch = choixMessage(m.source);
    function options(l, titre) { return '<option value="">–</option>' + l.map(function (x) { return '<option value="' + x.id + '">' + esc(titre(x)) + '</option>'; }).join(''); }
    function champ(k, nom, html) { return '<div class="field"><label for="f-' + k + '">' + nom + '</label>' + html + '</div>'; }
    var corps = (c.entreprises.length ? champ('m-ent', 'À quelle entreprise ?', '<select id="f-m-ent">' + options(c.entreprises, function (x) { return x.nom; }) + '</select>') : '') +
      (ch && ch.l.length ? champ('m-x', ch.nom, '<select id="f-m-x">' + options(ch.l, ch.titre) + '</select>') : '') +
      champ('m-objet', 'Objet', '<input type="text" id="f-m-objet">') + champ('m-texte', 'Message (vous pouvez le modifier)', '<textarea id="f-m-texte" rows="12"></textarea>') +
      '<p class="aide">Ensuite : ' + esc(m.suite) + '</p>';
    var form = boite(m.quand, corps, '<button type="button" class="btn btn-line btn-sm" data-mail>Ouvrir dans ma messagerie</button><button type="button" class="btn btn-mark btn-sm" data-copier>Copier le message</button>');
    var se = $('#f-m-ent', form), sx = $('#f-m-x', form), objet = $('#f-m-objet', form), texte = $('#f-m-texte', form);
    function choisi() { return se && se.value ? M.trouve(c, 'entreprises', se.value) : null; }
    function ecrit() { var r = remplit(m, choisi(), sx && ch.l.filter(function (x) { return x.id === sx.value; })[0]); objet.value = r.objet; texte.value = r.texte; }
    ecrit();
    if (se) se.addEventListener('change', ecrit);
    if (sx) sx.addEventListener('change', function () { var x = ch.l.filter(function (y) { return y.id === sx.value; })[0]; if (se && x && x.ent) se.value = x.ent; ecrit(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    $('[data-copier]', form).addEventListener('click', function () {
      var b = this;
      function fait() { b.textContent = 'Copié'; setTimeout(function () { b.textContent = 'Copier le message'; }, 2500); }
      function aLaMain() { texte.focus(); texte.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} if (ok) fait(); else b.textContent = 'Texte sélectionné, copiez-le'; }
      if (navigator.clipboard) navigator.clipboard.writeText(texte.value).then(fait, aLaMain); else aLaMain();
    });
    $('[data-mail]', form).addEventListener('click', function () {
      var e = choisi();
      location.href = 'mailto:' + encodeURIComponent((e && e.email) || '').replace(/%40/g, '@') + '?subject=' + encodeURIComponent(objet.value) + '&body=' + encodeURIComponent(texte.value.replace(/\n/g, '\r\n'));
    });
  }

  /* ---------- Planning préparé à partir des lots ---------- */
  function etapes() {
    var l = M.etapes(c), t = M.auj(); if (!l.length) return;
    var form = boite('Préparer le planning', '<p class="aide et-i">Vos lots, dans l’ordre habituel d’un chantier. Indiquez les durées données par les entreprises, week-ends compris : les étapes se suivent. Sans durée, l’étape est ajoutée sans dates. Vous pourrez tout modifier ensuite.</p>' +
      '<div class="field"><label for="f-et-d">Début du chantier</label><input type="date" id="f-et-d" value="' + esc(c.debut || t) + '"></div>' +
      '<ul class="etp">' + l.map(function (x, i) { return '<li><label class="etc"><input type="checkbox" data-i="' + i + '"' + (x.garde ? ' checked' : '') + '><span>' + esc(x.nom) + '<small></small></span></label><input type="text" inputmode="numeric" maxlength="3" data-j="' + i + '" aria-label="Durée en jours : ' + esc(x.nom) + '" placeholder="–"><span aria-hidden="true">j</span></li>'; }).join('') + '</ul><p class="et-f" role="status"></p><span class="err"></span>',
      '<button type="submit" class="btn btn-mark">Ajouter au planning</button>');
    var deb = $('#f-et-d', form), err = $('.corps > .err', form);
    function pris() {
      return l.map(function (x, i) { var j = $('[data-j="' + i + '"]', form).value.trim(); return { i: i, x: x, brut: j, jours: /^\d{1,3}$/.test(j) && +j ? +j : null, oui: $('[data-i="' + i + '"]', form).checked }; }).filter(function (y) { return y.oui; });
    }
    function montre() {
      var p = pris(), d = M.enchaine(deb.value, p), fin = '', sans = 0;
      form.querySelectorAll('.etc small').forEach(function (s) { s.textContent = ''; });
      l.forEach(function (x, i) { $('[data-j="' + i + '"]', form).disabled = !$('[data-i="' + i + '"]', form).checked; });
      p.forEach(function (y, k) { if (d[k].fin) { fin = d[k].fin; $('[data-i="' + y.i + '"]', form).parentNode.querySelector('small').textContent = jma(d[k].debut, true) + ' au ' + jma(d[k].fin, true); } else sans++; });
      $('.et-f', form).textContent = fin ? 'Fin le ' + jma(fin) + (sans ? ', sans compter ' + pl(sans, 'étape sans durée', 'étapes sans durée') : '') + (c.fin && fin > c.fin ? '. C’est après la fin prévue du projet (' + jma(c.fin) + ').' : '.') : '';
      err.textContent = '';
    }
    form.addEventListener('input', montre); montre();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var p = pris(), mal = p.filter(function (y) { return y.brut && !y.jours; })[0];
      if (!p.length) { err.textContent = 'Cochez au moins une étape.'; return; }
      if (mal) { err.textContent = 'Écrivez un nombre de jours, par exemple 5.'; $('[data-j="' + mal.i + '"]', form).focus(); return; }
      if (!deb.value && p.some(function (y) { return y.jours; })) { err.textContent = 'Indiquez la date de début.'; deb.focus(); return; }
      var d = M.enchaine(deb.value, p), neuves = p.map(function (y, k) { return { id: M.id(), nom: y.x.nom, lot: y.x.lot, ent: y.x.ent, debut: d[k].debut, fin: d[k].fin, statut: 'À venir', avance: 0 }; });
      c.taches = c.taches.concat(neuves);
      garde().then(function () {
        ferme(); dessine();
        dis(pl(neuves.length, 'étape ajoutée', 'étapes ajoutées') + '. Faites confirmer les dates par écrit.', true, 'Annuler', function () { c.taches = c.taches.filter(function (x) { return neuves.indexOf(x) < 0; }); garde().then(dessine); });
      });
    });
  }

  /* ---------- Dates à mettre dans l'agenda du téléphone (fichier .ics) ---------- */
  function dates(t) {
    var g = [['Factures à payer', 'rappel 3 jours avant', []], ['Étapes du planning', 'rappel la veille', []], ['Défauts à signaler', 'rappel 7 jours avant', []]];
    function corps(l) { return l.filter(Boolean).join('\n'); }
    c.paiements.forEach(function (x) {
      if (M.statutPaiement(x, t) === 'À payer' && x.echeance) g[0][2].push({ id: x.id, debut: x.echeance, titre: 'À payer : ' + (x.desc || lot(x) || 'Facture') + ' (' + sou(x.montant) + ')', texte: corps([ent(x), x.num && 'N° de facture : ' + x.num, c.nom]), rappel: 3 });
    });
    c.taches.forEach(function (x) {
      var d = x.debut || x.fin, f = x.fin || x.debut;
      if (x.statut !== 'Terminé' && d && d <= f && f >= t) g[1][2].push({ id: x.id, debut: d, fin: f, titre: x.nom, texte: corps([ent(x), c.nom]), rappel: 1 });
    });
    c.controles.forEach(function (x) {
      var f = M.limite(c, x);
      if (M.statutControle(c, x, t) === 'À signaler' && f) g[2][2].push({ id: x.id, debut: f, titre: 'Dernier jour pour signaler : ' + x.element + (x.piece ? ' (' + x.piece + ')' : ''), texte: corps([x.defaut, ent(x), c.nom]), rappel: 7 });
    });
    return g.filter(function (x) { return x[2].length; });
  }
  function agenda() {
    var g = dates(M.auj());
    if (!g.length) return dis('Aucune date à venir. Ajoutez une échéance à une facture ou des dates à une tâche.', true);
    var form = boite('Mettre les dates dans mon agenda', '<p class="aide et-i">Vous recevez un fichier à ouvrir avec l’agenda de votre téléphone ou de votre ordinateur. Rien ne nous est envoyé.</p><ul class="etp">' + g.map(function (x, i) { return '<li><label class="etc"><input type="checkbox" data-i="' + i + '" checked><span>' + x[0] + '<small>' + pl(x[2].length, 'date', 'dates') + ', ' + x[1] + '</small></span></label></li>'; }).join('') + '</ul><p class="aide">Avec Google Agenda, importez le fichier depuis un ordinateur : Paramètres, puis « Importer et exporter ». Google peut ignorer les rappels du fichier.</p><p class="aide">L’agenda ne suit pas vos changements tout seul. Si une date bouge, refaites un fichier et vérifiez que l’ancienne date a disparu.</p><span class="err"></span>',
      '<button type="submit" class="btn btn-mark">Créer le fichier</button>');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var l = g.reduce(function (s, x, i) { return $('[data-i="' + i + '"]', form).checked ? s.concat(x[2]) : s; }, []);
      if (!l.length) { $('.corps > .err', form).textContent = 'Cochez au moins une ligne.'; return; }
      telecharge(new Blob([M.ics(l)], { type: 'text/calendar;charset=utf-8' }), nomFichier('ics'));
      ferme(); dis('Fichier créé : ' + pl(l.length, 'date', 'dates') + '. Ouvrez-le pour l’ajouter à votre agenda.', true);
    });
  }

  /* ---------- Écran d'accueil et usage hors connexion ---------- */
  var invite = null, installee = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invite = e; if (c && page === 'projet' && !dlg.open) dessine(); });
  window.addEventListener('appinstalled', function () { invite = null; installee = true; if (c && page === 'projet' && !dlg.open) dessine(); });
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  function blocInstalle() {
    if (installee) return '';
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return '<section class="bloc"><h2>Sur votre écran d’accueil</h2><p class="aide">' + (ios ? 'Dans Safari, touchez Partager, puis « Sur l’écran d’accueil ». L’application installée a sa propre mémoire : enregistrez d’abord une sauvegarde, puis importez-la dans l’application installée.' : invite ? 'Le suivi s’ouvre alors comme une application, avec les mêmes données.' : 'Dans le menu de votre navigateur, choisissez « Installer » ou « Ajouter à l’écran d’accueil », si c’est proposé.') + ' Une fois ouvert, le suivi fonctionne aussi sans réseau, à la cave comme sur le chantier.</p>' + (invite && !ios ? '<div class="bts"><button type="button" class="btn btn-line btn-sm" data-act="installer">Installer</button></div>' : '') + '</section>';
  }
  function installer() { if (!invite) return; var i = invite; invite = null; i.prompt(); i.userChoice.then(dessine, dessine); }

  /* ---------- Actions ---------- */
  function reglages(o) {
    var neuf = !o, champs, avant = c;
    if (neuf) c = M.nouveau(pays()); else c = o;
    champs = [['nom', 'Nom du projet', '', 'Ex. : rénovation de la salle de bain'], ['budget', 'Budget disponible', 'Ce que vous pouvez dépenser, TVA comprise.'], ['reserve', 'Réserve pour imprévus', '10 % pour un logement récent, 15 à 20 % pour un ancien.'], ['debut', 'Début prévu'], ['fin', 'Fin prévue'], ['adresse', 'Adresse du chantier'], ['mo', 'Maître de l’ouvrage', 'Vous, le plus souvent.']];
    if (!neuf) champs.push(['delai', P().delaiNom, P().delaiAide], ['reception', P().reception]);
    var form = boite(neuf ? 'Nouveau chantier' : 'Projet', (neuf ? '<div class="field"><span class="lab" id="l-pays">Pays</span><div class="seg" role="radiogroup" aria-labelledby="l-pays">' + ['ch', 'fr'].map(function (p) { return '<label><input type="radio" name="pays" value="' + p + '"' + (p === c.pays ? ' checked' : '') + '><span>' + M.PAYS[p].nom + '</span></label>'; }).join('') + '</div></div>' : '') + '<div class="grille">' + champsHtml(champs, M.PROJET, c) + '</div>', '<button type="submit" class="btn btn-mark">' + (neuf ? 'Créer le chantier' : 'Enregistrer') + '</button>');
    var cree = c; c = neuf ? avant : c;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (neuf) { var p = form.querySelector('[name=pays]:checked').value; if (p !== cree.pays) cree = M.nouveau(p); }
      var r = lit(form, champs, M.PROJET, 'nom'); if (!r) return;
      if (r.delai === null) r.delai = P().delai;
      Object.keys(r).forEach(function (k) { cree[k] = r[k]; });
      if (neuf) { ferme(); ajouteChantier(cree).then(function () { dis('Chantier créé. Commencez par le budget : un montant signé par lot.', true); }).catch(panne); }
      else garde().then(function () { ferme(); dessine(); dis('Enregistré.'); });
    });
    if (neuf) form.addEventListener('change', function (e) { if (e.target.name === 'pays') form.querySelectorAll('label[for=f-budget]').forEach(function (l) { l.textContent = 'Budget disponible (' + M.PAYS[e.target.value].monnaie + ')'; }); });
  }
  function pays() { var m = /[?&]pays=(ch|fr)/.exec(location.search); if (m) return m[1]; try { return localStorage.getItem('rk-edition') === 'fr' ? 'fr' : 'ch'; } catch (e) { return 'ch'; } }
  function nomFichier(ext) { return 'chantier-' + ((c.nom || 'renokito').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'renokito') + '-' + M.auj() + '.' + ext; }
  function telecharge(b, n) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
  function b64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }
  function idsPhotos(o) { return o.carnet.reduce(function (l, x) { return l.concat(x.photos); }, []); }
  function sauver() {
    return Promise.all(idsPhotos(c).map(photo)).then(function (ps) {
      telecharge(new Blob([JSON.stringify({ format: 'renokito-chantier', version: 1, chantier: c, photos: ps.filter(Boolean).map(function (p) { return { id: p.id, data: b64(p.data) }; }) })], { type: 'application/json' }), nomFichier('json'));
      c.sauve = Date.now(); return garde();
    }).then(function () { dessine(); dis('Sauvegarde créée. Rangez le fichier hors de cet appareil (e-mail, disque, nuage).', true); });
  }
  function restaure(t) {
    var j; try { j = JSON.parse(t); } catch (e) { j = null; }
    if (!j || j.format !== 'renokito-chantier' || !j.chantier) { var er = new Error('Ce fichier n’est pas une sauvegarde renokito.'); er.lisible = true; throw er; }
    if (!M.PAYS[j.chantier.pays]) { var ep = new Error('Cette sauvegarde vient de l’édition États-Unis. Ouvrez-la sur renokito.com/us/app/.'); ep.lisible = true; throw ep; }
    var o = M.nettoie(j.chantier), nv = {}, ps = (Array.isArray(j.photos) ? j.photos : []).filter(function (p) { return p && /^[a-f0-9]{16}$/.test(p.id) && typeof p.data === 'string'; });
    o.sauve = Date.now();
    /* Nouveaux identifiants : une sauvegarde ne remplace jamais un chantier déjà présent. */
    ps.forEach(function (p) { nv[p.id] = M.id(); });
    o.carnet.forEach(function (x) { x.photos = x.photos.map(function (i) { return nv[i]; }).filter(Boolean); });
    return ps.reduce(function (s, p) { return s.then(function () { var b = atob(p.data), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return bd('photos', 'readwrite', function (st) { return st.put({ id: nv[p.id], chantier: o.id, type: 'image/jpeg', data: u.buffer }); }); }); }, Promise.resolve()).then(function () { return o; });
  }
  function importer(f) {
    if (f.size > 300 * 1048576) return dis('Ce fichier est trop lourd.', true);
    dis('Lecture du fichier…', true);
    var js = /\.json$/i.test(f.name);
    Promise.resolve().then(function () { return js ? f.text().then(restaure) : f.arrayBuffer().then(X.importe); }).then(function (o) {
      return ajouteChantier(o).then(function () { dis(js ? 'Chantier restauré.' : 'Kit importé : ' + pl(o.lots.length, 'lot', 'lots') + ', ' + pl(o.paiements.length, 'facture', 'factures') + ', ' + pl(o.taches.length, 'tâche', 'tâches') + '.', true); });
    }).catch(function (e) { dis(e && e.lisible ? e.message : 'Ce fichier n’a pas pu être lu.', true); });
  }
  function efface(i) {
    bd('chantiers', 'readonly', function (s) { return s.get(i); }).then(function (o) {
      if (!o) return;
      var f = boite('Supprimer ce chantier ?', '<p>« ' + esc(o.nom || 'Mon chantier') + ' », ses factures, son carnet et ses photos seront effacés de cet appareil. Sans sauvegarde, vous ne pourrez pas les retrouver.</p>', '<button type="button" class="btn btn-line btn-sm" data-fermer>Garder</button><button type="submit" class="btn btn-mark btn-sm">Supprimer</button>', 'petit');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        bd('photos', 'readwrite', function (s) { s.index('chantier').openCursor(IDBKeyRange.only(i)).onsuccess = function (ev) { var k = ev.target.result; if (k) { k.delete(); k.continue(); } }; })
          .then(function () { return bd('chantiers', 'readwrite', function (s) { return s.delete(i); }); })
          .then(function () { ferme(); if (c && c.id === i) { c = null; try { localStorage.removeItem('rk-chantier'); } catch (e2) {} history.replaceState(null, '', location.pathname + location.search); } dessine(); dis('Chantier supprimé.'); }).catch(panne);
      });
    });
  }
  function imprime() {
    var t = M.auj(), r = M.calcule(c, t), z = $('#papier');
    function tab(titre, cols, l) { return l.length ? '<section><h2>' + titre + '</h2><table><thead><tr>' + cols.map(function (x) { return '<th' + (x[1] ? ' class="n"' : '') + '>' + esc(x[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' + l.map(function (y) { return '<tr>' + y.map(function (v, i) { return '<td' + (cols[i][1] ? ' class="n"' : '') + '>' + lignesTxt(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></section>' : ''; }
    Promise.all(c.carnet.map(function (x) { return Promise.all(x.photos.map(urlPhoto)); })).then(function (ph) {
      z.innerHTML = '<header><h1>' + esc(c.nom || 'Mon chantier') + '</h1><p>' + meta([c.adresse, c.mo, 'état au ' + jma(t)]) + '</p></header><section><table class="res"><tr>' + [['Engagé', r.engage], ['Payé', r.paye], ['Reste à payer', r.reste], ['Réserve restante', r.reserveReste]].map(function (x) { return '<td><small>' + x[0] + '</small><b>' + sou(x[1]) + '</b></td>'; }).join('') + '<td><small>Avancement</small><b>' + pc(r.avance) + '</b></td></tr></table></section>' +
        tab('Budget (' + c.monnaie + ', TVA comprise)', [['Lot'], ['Entreprise'], ['Prévu', 1], ['Signé', 1], ['Suppl.', 1], ['Engagé', 1], ['Payé', 1], ['Reste', 1]], c.lots.map(function (l, i) { var x = r.lots[i]; return [l.nom, ent(l)].concat([l.prevu, l.signe, x.sup, x.engage, x.paye, x.reste].map(function (v) { return sou(v, true); })); }).concat([['Total', ''].concat([r.prevu, r.signe, r.sup, r.engage, r.paye, r.reste].map(function (v) { return sou(v, true); }))])) +
        tab('Paiements', [['Facture du'], ['Description'], ['Entreprise'], ['Lot'], ['Montant', 1], ['Échéance'], ['Payé le'], ['Suivi']], c.paiements.map(function (x) { return [jma(x.date), x.desc, ent(x), lot(x), sou(x.montant, true), jma(x.echeance), jma(x.paye), M.statutPaiement(x, t)]; })) +
        tab('Suppléments', [['Demandé le'], ['Travail'], ['Entreprise'], ['Montant', 1], ['Raison'], ['Statut'], ['Accord écrit']], c.supplements.map(function (x) { return [jma(x.date), x.desc, ent(x), sou(x.montant, true), x.raison, x.statut, x.accord === 'Oui' ? 'Oui, ' + jma(x.dateAccord) : x.accord]; })) +
        tab('Planning', [['Tâche'], ['Entreprise'], ['Début'], ['Fin'], ['Jours', 1], ['Statut'], ['Avancement', 1]], c.taches.map(function (x) { return [x.nom, ent(x), jma(x.debut), jma(x.fin), M.duree(x) || '–', x.statut, pc(x.avance)]; })) +
        (c.carnet.length ? '<section><h2>Carnet</h2>' + c.carnet.map(function (x, i) { return '<article><h3>' + jma(x.date) + (x.presents ? ' · ' + esc(x.presents) : '') + '</h3>' + [['Travaux', x.travaux], ['Décisions', x.decisions], ['Problèmes', x.problemes], ['À faire', x.action && x.action + (x.qui ? ' (' + x.qui + ')' : '') + (x.fait === 'Oui' ? ', fait' : '')]].filter(function (y) { return y[1]; }).map(function (y) { return '<p><b>' + y[0] + ' :</b> ' + lignesTxt(y[1]) + '</p>'; }).join('') + (ph[i].length ? '<div class="pp">' + ph[i].filter(Boolean).map(function (u) { return '<img src="' + u + '" alt="">'; }).join('') + '</div>' : '') + '</article>'; }).join('') + '</section>' : '') +
        tab('Réception', [['Pièce'], ['Élément'], ['État'], ['Défaut'], ['Entreprise'], ['Constaté'], ['À signaler avant'], ['Signalé'], ['Corrigé']], c.controles.filter(function (x) { return x.etat; }).map(function (x) { return [x.piece, x.element, x.etat, x.defaut, ent(x), jma(x.constate), x.etat === 'OK' ? '–' : jma(M.limite(c, x)), jma(x.signale), jma(x.corrige)]; })) +
        tab('Entreprises', [['Entreprise'], ['Rôle'], ['Contact'], ['Téléphone'], ['E-mail'], [P().reg]], c.entreprises.map(function (x) { return [x.nom, x.role, x.contact, x.tel, x.email, x.reg]; }));
      return Promise.all(Array.prototype.map.call(z.querySelectorAll('img'), function (i) { return i.decode().catch(function () {}); }));
    }).then(function () { var d = document.title; document.title = nomFichier('pdf').slice(0, -4); window.print(); document.title = d; });
  }
  function plus() {
    boite('Aller à', '<div class="menu-plus">' + PAGES.filter(function (p) { return BAS.indexOf(p[0]) < 0; }).map(function (p) { return '<button type="button" data-va="' + p[0] + '">' + ico(p[0]) + p[1] + '</button>'; }).join('') + '</div>', '', 'petit');
  }
  function panne() { dis('L’enregistrement a échoué. En navigation privée, ou si la mémoire est pleine, l’application ne peut pas garder vos données.', true); }

  var ACT = {
    nouveau: function () { reglages(null); }, reglages: function () { reglages(c); }, plus: plus, pdf: imprime, etapes: etapes, agenda: agenda, installer: installer,
    sauver: function () { sauver().catch(function () { dis('La sauvegarde a échoué.', true); }); },
    excel: function () { try { telecharge(X.exporte(c), nomFichier('xlsx')); dis('Fichier Excel créé.'); } catch (e) { dis('L’export a échoué.', true); } },
    importer: function () { $('#fichier').click(); }, tout: function () { filtre.tout = true; dessine(); },
    exemple: function () { ajouteChantier(window.RKE()).catch(panne); }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button,a[data-act]'); if (!b) return;
    var d = b.dataset, x;
    if (d.va) va(d.va);
    else if (d.msg) message(+d.msg);
    else if (d.act) { e.preventDefault(); if (!base) return panne(); ACT[d.act](); }
    else if (d.ajoute) edite(d.ajoute, null, { date: M.auj(), statut: { supplements: 'En attente', taches: 'À venir' }[d.ajoute] || '', type: '', ent: '', avance: 0 });
    else if (d.edite) { x = d.edite.split(':'); edite(x[0], x[1]); }
    else if (d.ouvre) bd('chantiers', 'readonly', function (s) { return s.get(d.ouvre); }).then(function (o) { if (o) { ouvreChantier(o); va('resume'); } });
    else if (d.efface) efface(d.efface);
    else if (d.etat) {
      x = d.etat.split(':'); var o = M.trouve(c, 'controles', x[0]), y = window.scrollY;
      o.etat = o.etat === x[1] ? '' : x[1];
      if (o.etat === 'Défaut' && !o.constate) o.constate = M.auj();
      garde().then(function () { dessine(); window.scrollTo(0, y); if (o.etat === 'Défaut' && !o.defaut) edite('controles', o.id); else { var n = document.querySelector('[data-etat="' + d.etat + '"]'); if (n) n.focus({ preventScroll: true }); } });
    }
  });
  $('#fichier').addEventListener('change', function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) importer(f); });

  /* ---------- Devis choisi dans le comparateur (déposé par la page du comparateur, même navigateur) ---------- */
  function depuisComparateur() {
    var j = null; try { j = JSON.parse(localStorage.getItem('rk-devis-choisi')); } catch (e) {}
    if (!j || !Array.isArray(j.postes) || !j.postes.length) return null;
    var k = typeof j.facteur === 'number' && j.facteur >= 1 && j.facteur < 1.5 ? j.facteur : 1, e = M.id(), o = M.nouveau(j.pays === 'fr' ? 'fr' : 'ch'), s = 0;
    var lots = j.postes.slice(0, 60).map(function (p) {
      var m = typeof p.montant === 'number' ? Math.round(p.montant * k * 100) / 100 : null; s += m || 0;
      return { nom: p.nom, ent: m == null ? '' : e, prevu: m, signe: m, note: p.note };
    });
    if (typeof j.total === 'number' && Math.abs(j.total - s) >= 1) lots.push({ nom: 'Écart avec le total du devis', ent: e, prevu: Math.round((j.total - s) * 100) / 100, signe: Math.round((j.total - s) * 100) / 100, note: 'Les postes lus ne donnent pas exactement le total du devis. À vérifier sur le devis.' });
    o.lots = lots; o.entreprises = [{ id: e, nom: j.entreprise || 'Entreprise' }]; o.nom = j.titre || '';
    return M.nettoie(o);
  }

  function oublieDevis() { try { localStorage.removeItem('rk-devis-choisi'); } catch (e) {} }
  function nouveauDevis(d) { return ajouteChantier(d).then(function () { oublieDevis(); va('budget'); dis('Devis repris : ' + pl(d.lots.length, 'poste', 'postes') + '. Vérifiez les montants avec le devis signé.', true); }); }
  /* Un chantier existe déjà : on demande où ranger le devis. Fenêtre fermée sans choix : la question revient à la prochaine ouverture. */
  function rangeDevis(d, l) {
    var form = boite('Où ranger ce devis ?', '<p class="aide et-i">' + esc(d.entreprises[0].nom) + ', ' + pl(d.lots.length, 'poste', 'postes') + '.</p><ul class="etp">' + l.map(function (x, i) { return '<li><label class="etc"><input type="radio" name="ou" value="' + i + '"' + (i ? '' : ' checked') + '><span>' + esc(x.nom || 'Mon chantier') + '<small>' + 'ajouter à ce chantier' + '</small></span></label></li>'; }).join('') + '<li><label class="etc"><input type="radio" name="ou" value="n"><span>Nouveau chantier<small>' + 'les autres ne changent pas' + '</small></span></label></li></ul><p class="aide">Les montants déjà notés ne sont pas remplacés.</p>',
      '<button type="button" class="btn btn-line" data-non>Ne pas le reprendre</button><button type="submit" class="btn btn-mark">Ajouter le devis</button>');
    $('[data-non]', form).addEventListener('click', function () { oublieDevis(); ferme(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = form.querySelector('[name=ou]:checked').value;
      if (v === 'n') { ferme(); nouveauDevis(d).catch(panne); return; }
      var o = l[+v], avant = JSON.stringify([o.lots, o.entreprises]), r = M.ajouteDevis(o, d);
      o.maj = Date.now();
      range(o).then(function () {
        oublieDevis(); ouvreChantier(o); va('budget');
        dis('Devis ajouté : ' + pl(r.ajoutes + r.remplis, 'lot', 'lots') + '. Vérifiez les montants avec le devis signé.', true, 'Annuler', function () {
          if (!c || c.id !== o.id) return;
          var a = JSON.parse(avant); c.lots = a[0]; c.entreprises = a[1]; garde().then(dessine);
        });
      }).catch(panne);
    });
  }

  /* ---------- Départ ---------- */
  ouvre().then(function (b) {
    base = b;
    var d = depuisComparateur();
    var i = null; try { i = localStorage.getItem('rk-chantier'); } catch (e) {}
    return (i ? bd('chantiers', 'readonly', function (s) { return s.get(i); }) : Promise.resolve(null)).then(function (o) { c = o || null; if (c) va(location.hash.slice(1) || 'resume', true); else dessine(); return d ? tous() : []; }).then(function (l) {
      if (!d) return;
      l = l.filter(function (x) { return !x.exemple && x.pays === d.pays; });
      if (l.length) rangeDevis(d, l); else return nouveauDevis(d);
    });
  }).catch(function () { c = null; dessineNav(); $('#accueil').hidden = false; panne(); }).then(function () { document.body.classList.add('pret'); });
  /* Deux onglets ouverts : on reprend la version la plus récente au retour. */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || !c || !base || dlg.open) return;
    bd('chantiers', 'readonly', function (s) { return s.get(c.id); }).then(function (o) { if (o && c && o.id === c.id && o.maj > c.maj && !dlg.open) { c = o; dessine(); } }).catch(function () {});
  });
})();
