/* renokito — suivi de chantier : lire le kit Excel et écrire un fichier Excel aux mêmes onglets.
   Tout se passe dans le navigateur, sans bibliothèque. */
(function (g) {
  'use strict';
  var M = g.RKM, MAX = 40 * 1024 * 1024;
  function err(m) { var e = new Error(m); e.lisible = true; return e; }

  /* ---------- Lecture du fichier (zip) ---------- */
  function dezippe(buf) {
    var v = new DataView(buf), n = buf.byteLength, i = n - 22, noms = {};
    while (i >= 0 && i > n - 66000 && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0 || v.getUint32(i, true) !== 0x06054b50) throw err('Ce fichier n’est pas un fichier Excel (.xlsx).');
    var nb = v.getUint16(i + 10, true), p = v.getUint32(i + 16, true);
    for (var k = 0; k < nb; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw err('Le fichier Excel est abîmé.');
      var ln = v.getUint16(p + 28, true);
      noms[new TextDecoder().decode(new Uint8Array(buf, p + 46, ln))] = { m: v.getUint16(p + 10, true), t: v.getUint32(p + 20, true), brut: v.getUint32(p + 24, true), o: v.getUint32(p + 42, true) };
      p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return function (nom) {
      var f = noms[nom]; if (!f) return Promise.resolve(null);
      if (f.brut > MAX) throw err('Un onglet de ce fichier est trop lourd.');
      var d = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true), oct = new Uint8Array(buf, d, f.t);
      if (f.m === 0) return Promise.resolve(new TextDecoder().decode(oct));
      if (typeof DecompressionStream === 'undefined') throw err('Votre navigateur est trop ancien pour lire un fichier Excel. Mettez-le à jour, ou utilisez un ordinateur.');
      return new Response(new Blob([oct]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
  }
  function xml(t) { var d = new DOMParser().parseFromString(t, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw err('Le fichier Excel est abîmé.'); return d; }
  function tags(n, t) { return Array.prototype.slice.call(n.getElementsByTagNameNS('*', t)); }
  function texte(n) { return tags(n, 't').filter(function (t) { return t.parentNode.localName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); }
  function colonne(r) { return r.replace(/\d+/g, '').split('').reduce(function (s, c) { return s * 26 + c.charCodeAt(0) - 64; }, 0) - 1; }

  function classeur(buf) {
    var lit = dezippe(buf), chaines = [], wb, rels = {};
    return Promise.all([lit('xl/workbook.xml'), lit('xl/_rels/workbook.xml.rels'), lit('xl/sharedStrings.xml')]).then(function (r) {
      if (!r[0] || !r[1]) throw err('Ce fichier n’est pas un fichier Excel (.xlsx).');
      wb = xml(r[0]);
      tags(xml(r[1]), 'Relationship').forEach(function (x) { rels[x.getAttribute('Id')] = x.getAttribute('Target'); });
      if (r[2]) chaines = tags(xml(r[2]), 'si').map(texte);
      var out = {};
      return Promise.all(tags(wb, 'sheet').map(function (s) {
        var rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), c = rels[rid] || '';
        return lit(c[0] === '/' ? c.slice(1) : 'xl/' + c).then(function (t) { if (t) out[s.getAttribute('name')] = feuille(xml(t), chaines); });
      })).then(function () { return out; });
    });
  }
  /* Une feuille devient une liste de lignes ; chaque ligne est { numéro de colonne : valeur }. */
  function feuille(d, chaines) {
    return tags(d, 'row').map(function (r) {
      var l = {};
      tags(r, 'c').forEach(function (c, i) {
        var ref = c.getAttribute('r'), t = c.getAttribute('t'), v = tags(c, 'v')[0], x = v ? v.textContent : null;
        if (t === 'inlineStr') x = texte(c); else if (t === 's') x = chaines[+x]; else if (t === 'e') x = null; else if (t !== 'str' && t !== 'b' && t !== 'd' && x !== null && x !== '') x = parseFloat(x);
        if (x !== null && x !== undefined && x !== '') l[ref ? colonne(ref) : i] = x;
      });
      return l;
    });
  }

  /* ---------- Du kit vers l'application ---------- */
  function cle(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function date(v) {
    if (typeof v === 'number' && v > 20000 && v < 80000) return new Date((Math.floor(v) - 25569) * 86400000).toISOString().slice(0, 10);
    var s = String(v == null ? '' : v), m;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    if ((m = /^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/.exec(s.trim()))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return '';
  }
  /* Colonnes de chaque onglet : [champ, début du titre de colonne]. L'export utilise les mêmes titres. */
  var COLS = {
    'Budget': ['lots', [['nom', 'Lot'], ['ent', 'Entreprise'], ['prevu', 'Budget prévu'], ['signe', 'Contrat signé'], ['note', 'Note']]],
    'Planning': ['taches', [['lot', 'Lot'], ['nom', 'Tâche'], ['ent', 'Entreprise'], ['debut', 'Début'], ['fin', 'Fin'], ['statut', 'Statut'], ['avance', 'Avancement']]],
    'Paiements': ['paiements', [['date', 'Date facture'], ['ent', 'Entreprise'], ['lot', 'Lot'], ['type', 'Type'], ['num', 'N° facture'], ['desc', 'Description'], ['montant', 'Montant'], ['echeance', 'Échéance'], ['paye', 'Payé le'], ['preuve', ['Preuve sous-traitants', 'Facture conforme au devis']], ['notes', 'Notes']]],
    'Suppléments': ['supplements', [['date', 'Date demande'], ['desc', 'Description'], ['lot', 'Lot'], ['ent', 'Entreprise'], ['montant', 'Montant'], ['raison', 'Raison'], ['statut', 'Statut'], ['accord', 'Accord écrit'], ['dateAccord', 'Date accord'], ['notes', 'Remarques']]],
    'Carnet': ['carnet', [['date', 'Date'], ['presents', 'Présents'], ['travaux', 'Travaux réalisés'], ['decisions', 'Décisions prises'], ['problemes', 'Problèmes'], ['photosRef', 'Photos'], ['action', 'Action à faire'], ['qui', 'Pour qui'], ['fait', 'Action faite']]],
    'Réception': ['controles', [['piece', 'Pièce'], ['element', 'Élément'], ['point', 'Point à contrôler'], ['etat', 'État'], ['defaut', 'Description du défaut'], ['ent', 'Entreprise'], ['constate', 'Constaté le'], ['signale', 'Signalé le'], ['corrige', 'Corrigé le']]]
  };
  var CONTACTS = [['role', 'Rôle'], ['nom', 'Entreprise'], ['contact', 'Personne de contact'], ['tel', 'Téléphone'], ['email', 'E-mail'], ['reg', ['N° IDE', 'SIRET']], ['assur', ['Assurance RC', 'Attestation décennale']]];
  function commence(v, t) { return [].concat(t).some(function (x) { return cle(v).indexOf(cle(x)) === 0; }); }
  function tableau(lignes, cols) {
    var place = null, out = [];
    lignes.forEach(function (l) {
      if (!place) {
        var p = {}, pris = {}, ks = Object.keys(l);
        cols.forEach(function (c) {
          var exact = ks.filter(function (k) { return !pris[k] && [].concat(c[1]).some(function (x) { return cle(l[k]) === cle(x); }); })[0], k = exact !== undefined ? exact : ks.filter(function (k) { return !pris[k] && typeof l[k] === 'string' && commence(l[k], c[1]); })[0];
          if (k !== undefined) { p[c[0]] = k; pris[k] = 1; }
        });
        if (Object.keys(p).length >= Math.min(4, cols.length)) place = p;
        return;
      }
      var o = {}; Object.keys(place).forEach(function (f) { if (l[place[f]] !== undefined) o[f] = l[place[f]]; });
      out.push(o);
    });
    return place ? out : null;
  }

  function importe(buf) {
    return Promise.resolve().then(function () { return classeur(buf); }).then(function (f) {
      var pj = f.Projet, vu = {}, c = { entreprises: [], lots: [] };
      if (!pj || !f.Budget || !f.Paiements) throw err('Ce fichier n’a pas les onglets du kit renokito (Projet, Budget, Paiements…). Seuls les kits Suisse et France peuvent être importés pour le moment.');
      function champ(t) { var r = pj.filter(function (l) { return typeof l[1] === 'string' && commence(l[1], t); })[0]; return r ? r[2] : undefined; }
      c.nom = champ('Nom du projet'); c.adresse = champ('Adresse'); c.mo = champ('Maître de l'); c.debut = date(champ('Date de début')); c.fin = date(champ('Date de fin'));
      c.monnaie = champ('Monnaie'); c.budget = champ('Budget disponible'); c.reserve = champ('Réserve'); c.reception = date(champ('Date de réception'));
      c.pays = champ('Garantie de parfait') !== undefined ? 'fr' : 'ch';
      c.delai = champ(['Garantie de parfait', 'Délai pour signaler']);
      function lien(m, nom) {
        var k = cle(nom); if (!k) return '';
        if (!vu[m + k]) { var o = { id: M.id(), nom: String(nom).trim() }; c[m].push(o); vu[m + k] = o.id; }
        return vu[m + k];
      }
      (tableau(pj, CONTACTS) || []).forEach(function (e) { if (cle(e.nom) && !vu['entreprises' + cle(e.nom)]) { e.id = M.id(); vu['entreprises' + cle(e.nom)] = e.id; c.entreprises.push(e); } });
      Object.keys(COLS).forEach(function (o) {
        if (!f[o]) return;
        var m = COLS[o][0], sch = M.SCHEMA[m], fini = false, lignes = tableau(f[o], COLS[o][1]);
        if (!lignes) throw err('L’onglet « ' + o + ' » n’a pas les colonnes attendues. A-t-il été modifié ?');
        var liste = [];
        lignes.forEach(function (l) {
          if (m === 'lots') { if (cle(l.nom) === 'total') fini = true; if (fini || !cle(l.nom)) return; }
          /* Les formules du kit remplissent des lignes vides avec 0 : on garde seulement les lignes écrites. */
          if (!Object.keys(l).some(function (k) { return typeof l[k] === 'string' ? cle(l[k]) !== '' || l[k] === '—' : l[k] !== 0; })) return;
          Object.keys(sch).forEach(function (k) {
            if (sch[k] === 'date') l[k] = date(l[k]);
            else if (sch[k] === 'ent') l[k] = lien('entreprises', l[k]);
            else if (sch[k] === 'lot') l[k] = lien('lots', l[k]);
          });
          if (m === 'carnet' && l.photosRef !== undefined && date(l.photosRef)) l.photosRef = date(l.photosRef);
          if (m === 'lots') { l.id = M.id(); vu['lots' + cle(l.nom)] = l.id; }
          liste.push(l);
        });
        c[m] = liste;
      });
      return M.nettoie(c);
    });
  }

  /* ---------- Écriture ---------- */
  var CRC = (function () { var t = [], n, k, c; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc(o) { var c = 0xFFFFFFFF; for (var i = 0; i < o.length; i++) c = CRC[(c ^ o[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zippe(fs) {
    var parts = [], cd = [], pos = 0, e = new TextEncoder();
    fs.forEach(function (f) {
      var n = e.encode(f[0]), d = e.encode(f[1]), c = crc(d), h = new DataView(new ArrayBuffer(30)), k = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      k.setUint32(0, 0x02014b50, true); k.setUint16(4, 20, true); k.setUint16(6, 20, true); k.setUint16(8, 0x800, true); k.setUint16(14, 33, true); k.setUint32(16, c, true); k.setUint32(20, d.length, true); k.setUint32(24, d.length, true); k.setUint16(28, n.length, true); k.setUint32(42, pos, true);
      parts.push(h.buffer, n, d); cd.push(k.buffer, n); pos += 30 + n.length + d.length;
    });
    var t = cd.reduce(function (s, x) { return s + x.byteLength; }, 0), z = new DataView(new ArrayBuffer(22));
    z.setUint32(0, 0x06054b50, true); z.setUint16(8, fs.length, true); z.setUint16(10, fs.length, true); z.setUint32(12, t, true); z.setUint32(16, pos, true);
    return new Blob(parts.concat(cd, [z.buffer]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function ech(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function col(i) { return i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + String.fromCharCode(65 + i % 26); }
  var ST = { titre: 1, tete: 2, date: 3, montant: 4, pct: 5, texte: 6, total: 7, n: 0 };
  function cellule(ref, x) {
    if (x == null || x.v == null || x.v === '') return '';
    var s = ' s="' + ST[x.s || 'n'] + '"';
    if (x.s === 'date') return '<c r="' + ref + '"' + s + '><v>' + (M.jour(x.v) + 25569) + '</v></c>';
    if (typeof x.v === 'number') return '<c r="' + ref + '"' + s + '><v>' + x.v + '</v></c>';
    return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + ech(x.v) + '</t></is></c>';
  }
  function onglet(lignes, larg, fige) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView showGridLines="0" workbookViewId="0">' +
      (fige ? '<pane ySplit="' + fige + '" topLeftCell="A' + (fige + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols><col min="1" max="1" width="3" customWidth="1"/>' +
      larg.map(function (w, i) { return '<col min="' + (i + 2) + '" max="' + (i + 2) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
      lignes.map(function (l, i) { return '<row r="' + (i + 1) + '">' + l.map(function (x, j) { return cellule(col(j + 1) + (i + 1), x); }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
  }
  function exporte(c) {
    var P = M.PAYS[c.pays], t = M.auj(), r = M.calcule(c, t), mon = ' (' + c.monnaie + ')';
    function valeur(type, v) {
      if (type === 'ent') return { v: M.nomDe(c, 'entreprises', v), s: 'texte' };
      if (type === 'lot') return { v: M.nomDe(c, 'lots', v), s: 'texte' };
      return { v: v, s: type === 'date' || type === 'montant' || type === 'pct' ? type : 'texte' };
    }
    function tete(l) { return l.map(function (x) { return { v: x, s: 'tete' }; }); }
    function titre(col, type) { var n = Array.isArray(col[1]) ? col[1][c.pays === 'fr' ? 1 : 0] : col[1]; return type === 'montant' ? n + mon : n; }
    var fs = [];
    var pj = [[{ v: 'Projet', s: 'titre' }], [], [], [{ v: 'Informations générales', s: 'total' }]].concat([
      ['Nom du projet', c.nom], ['Adresse du chantier', c.adresse], ['Maître de l’ouvrage', c.mo], ['Date de début prévue', c.debut, 'date'], ['Date de fin prévue', c.fin, 'date'], ['Monnaie', c.monnaie],
      ['Budget disponible (TVA comprise)', c.budget, 'montant'], ['Réserve pour imprévus', c.reserve, 'pct'], [P.delaiNom, c.delai], [P.reception, c.reception, 'date']
    ].map(function (x) { return [{ v: x[0], s: 'texte' }, { v: x[1], s: x[2] || (typeof x[1] === 'number' ? 'n' : 'texte') }]; }), [[], [{ v: 'Contacts', s: 'total' }], tete(CONTACTS.map(function (x) { return titre(x); }))],
      c.entreprises.map(function (e) { return CONTACTS.map(function (x) { return { v: e[x[0]], s: 'texte' }; }); }));
    fs.push(['Projet', onglet(pj, [38, 30, 26, 20, 30, 22, 26])]);
    Object.keys(COLS).forEach(function (o) {
      var m = COLS[o][0], sch = M.SCHEMA[m], cols = COLS[o][1], plus = {
        lots: [['Suppléments acceptés' + mon, 'Total engagé' + mon, 'Payé' + mon, 'Reste à payer' + mon], function (l) { var x = r.lots.filter(function (y) { return y.id === l.id; })[0]; return [x.sup, x.engage, x.paye, x.reste].map(function (v) { return { v: v, s: 'montant' }; }); }],
        taches: [['Durée (j)'], function (l) { return [{ v: M.duree(l) }]; }],
        paiements: [['Situation au ' + t.split('-').reverse().join('.')], function (l) { return [{ v: M.statutPaiement(l, t), s: 'texte' }]; }],
        supplements: [['Alerte'], function (l) { return [{ v: M.alerteSupplement(l, t), s: 'texte' }]; }],
        controles: [['Date limite', 'Suivi'], function (l) { return [{ v: M.limite(c, l), s: 'date' }, { v: M.statutControle(c, l, t), s: 'texte' }]; }]
      }[m] || [[], function () { return []; }];
      var lignes = [[{ v: o, s: 'titre' }], [{ v: c.nom, s: 'texte' }], [], tete(cols.map(function (x) { return titre(x, sch[x[0]]); }).concat(plus[0]))]
        .concat(c[m].map(function (l) { return cols.map(function (x) { return valeur(sch[x[0]], l[x[0]]); }).concat(plus[1](l)); }));
      if (m === 'lots') lignes.push([{ v: 'Total', s: 'total' }, null].concat([r.prevu, r.signe].map(function (v) { return { v: v, s: 'montant' }; }), [null], [r.sup, r.engage, r.paye, r.reste].map(function (v) { return { v: v, s: 'montant' }; })));
      fs.push([o, onglet(lignes, cols.map(function (x) { var y = sch[x[0]]; return y === 'long' ? 42 : y === 'date' ? 14 : y === 'montant' ? 20 : 26; }).concat(plus[0].map(function () { return 22; })), 4)]);
    });
    var ns = 'http://schemas.openxmlformats.org/', x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return zippe([
      ['[Content_Types].xml', x + '<Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + fs.map(function (f, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', x + '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + ns + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', x + '<workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + ns + 'officeDocument/2006/relationships"><sheets>' + fs.map(function (f, i) { return '<sheet name="' + f[0] + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', x + '<Relationships xmlns="' + ns + 'package/2006/relationships">' + fs.map(function (f, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + ns + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rIdS" Type="' + ns + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', x + '<styleSheet xmlns="' + ns + 'spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><color rgb="FF16233F"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF16233F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf><xf numFmtId="4" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top"/></xf><xf numFmtId="9" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf><xf applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf fontId="3" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']
    ].concat(fs.map(function (f, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', f[1]]; })));
  }
  g.RKX = { importe: importe, exporte: exporte };
})(window);
