/* FICHIER GÉNÉRÉ par outils/app-us.cjs à partir de app/modele.js : ne pas modifier ici. */
/* renokito — suivi de chantier : données et calculs (sans affichage).
   Les règles de calcul sont celles du kit Excel. */
(function (g) {
  'use strict';
  var J = 86400000;
  var PAYS = {
    us: { nom: 'United States', monnaie: 'USD', reg: 'License #', assur: 'Insurance verified', preuve: 'Lien waiver received',
      delaiNom: 'Workmanship warranty (days)', delai: 365, delaiAide: 'Often 1 year from completion. Check your contract.', reception: 'Completion date (final walkthrough)',
      lots: ['Site prep & protection', 'Demolition & haul-away', 'Framing & drywall', 'Electrical', 'Plumbing', 'HVAC', 'Tile & flooring', 'Cabinets & carpentry', 'Painting', 'Materials & fixtures', 'Permits & design fees', 'Miscellaneous'] }
  };
  var CONTROLES = [
    ['General', 'Doors', 'Open and close without rubbing'], ['General', 'Outlets and switches', 'All work, cover plates on and straight'],
    ['General', 'Lighting', 'Every fixture turns on'], ['General', 'Trim and finishes', 'Installed, clean caulk, no gaps'],
    ['General', 'Protection', 'All removed, no damage to floors or common areas'], ['General', 'Cleanup', 'Site clean, debris hauled away'],
    ['Bathroom', 'Tile', 'No cracked tiles, lines straight'], ['Bathroom', 'Grout', 'Right color, full and smooth'],
    ['Bathroom', 'Caulk', 'Continuous around tub/shower, sink and toilet'], ['Bathroom', 'Shower', 'Drains fast, correct slope, no puddles'],
    ['Bathroom', 'Faucets', 'Hot and cold, good pressure, no leaks'], ['Bathroom', 'Toilet', 'Flushes well, solid, no leaks'],
    ['Bathroom', 'Vanity', 'Secure, no leak under the sink'], ['Bathroom', 'Exhaust fan', 'Works, vented outside'],
    ['Kitchen', 'Cabinets', 'Level, doors and drawers adjusted'], ['Kitchen', 'Countertops', 'Clean seams, neat cutouts'],
    ['Kitchen', 'Sink and faucet', 'No leak under the sink'], ['Kitchen', 'Appliances', 'Range, oven, hood and dishwasher work'],
    ['Kitchen', 'Backsplash', 'Even grout, continuous caulk'], ['Living areas', 'Floors', 'No scratches, chips or loose boards'],
    ['Living areas', 'Paint', 'Even color, no drips or marks'], ['Living areas', 'Windows', 'Open easily, seals in good shape'],
    ['Paperwork', 'Final invoices', 'Received from every contractor'], ['Paperwork', 'Warranties and manuals', 'Received for all appliances'],
    ['Paperwork', 'Permits', 'Final inspection passed and signed off'], ['Paperwork', 'Lien waivers', 'Final waivers from contractor and subs before final payment']
  ];
  var OUI = ['Yes', 'No'];
  /* t : texte, long, montant, date, pct, choix, lot, ent, photos */
  var SCHEMA = {
    entreprises: { nom: 't', role: 't', contact: 't', tel: 't', email: 't', reg: 't', assur: OUI },
    lots: { nom: 't', ent: 'ent', prevu: 'montant', signe: 'montant', note: 'long' },
    paiements: { date: 'date', ent: 'ent', lot: 'lot', type: ['Deposit', 'Progress payment', 'Change order', 'Final payment', 'Retainage released'], num: 't', desc: 't', montant: 'montant', echeance: 'date', paye: 'date', preuve: OUI, notes: 'long' },
    supplements: { date: 'date', desc: 't', lot: 'lot', ent: 'ent', montant: 'montant', raison: ['Unforeseen', 'Owner request', 'Missing from bid'], statut: ['Pending', 'Approved', 'Rejected'], accord: OUI, dateAccord: 'date', notes: 'long' },
    taches: { nom: 't', lot: 'lot', ent: 'ent', debut: 'date', fin: 'date', statut: ['Not started', 'In progress', 'Done', 'Blocked'], avance: 'pct' },
    carnet: { date: 'date', presents: 't', travaux: 'long', decisions: 'long', problemes: 'long', action: 't', qui: 't', fait: OUI, photosRef: 't', photos: 'photos' },
    controles: { piece: 't', element: 't', point: 't', etat: ['OK', 'Defect', 'Recheck'], defaut: 'long', ent: 'ent', constate: 'date', signale: 'date', corrige: 'date' }
  };
  var PROJET = { nom: 't', adresse: 't', mo: 't', debut: 'date', fin: 'date', budget: 'montant', reserve: 'pct', delai: 'montant', reception: 'date' };

  function id() { var a = new Uint8Array(8); g.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function auj() { return iso(new Date()); }
  function jour(s) { var p = s.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]) / J; }
  function plus(s, n) { return new Date((jour(s) + n) * J).toISOString().slice(0, 10); }
  function estDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(jour(s)) && new Date(jour(s) * J).toISOString().slice(0, 10) === s; }

  /* « 1'234.50 », « 1 234,50 € », « 1,234.50 » → nombre ; vide ou illisible → null */
  function nombre(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v == null ? '' : v).replace(/[\s\u00a0\u202f'’]|USD|US\$|\$/gi, '').replace(/[−–]/g, '-').replace(/[.,]-*$/, '');
    if (!s) return null;
    var a = s.lastIndexOf(','), b = s.lastIndexOf('.');
    if (a >= 0 && b >= 0) s = a > b ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (a >= 0 || b >= 0) s = /^-?\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(s) ? Math.round(parseFloat(s) * 100) / 100 : null;
  }

  /* Remet une valeur venue d'ailleurs (Excel, sauvegarde, comparateur) dans le bon format. */
  function propre(type, v) {
    if (Array.isArray(type)) return type.indexOf(v) >= 0 ? v : '';
    if (type === 'montant') return nombre(v);
    if (type === 'pct') { var n = typeof v === 'number' ? v : nombre(v); return n == null ? null : Math.min(1, Math.max(0, n)); }
    if (type === 'date') return estDate(v) ? v : '';
    if (type === 'photos') return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && /^[a-f0-9]{16}$/.test(x); }) : [];
    return v == null ? '' : String(v).slice(0, type === 'long' ? 5000 : 500);
  }
  function nettoie(c) {
    c = c && typeof c === 'object' ? c : {};
    var pays = 'us', o = { id: id(), pays: pays, monnaie: c.monnaie === 'USD' ? c.monnaie : PAYS[pays].monnaie, maj: Date.now(), sauve: 0, exemple: !!c.exemple };
    Object.keys(PROJET).forEach(function (k) { o[k] = propre(PROJET[k], c[k]); });
    if (o.reserve == null) o.reserve = 0.15;
    if (o.delai == null || o.delai < 0) o.delai = PAYS[pays].delai;
    Object.keys(SCHEMA).forEach(function (m) {
      o[m] = (Array.isArray(c[m]) ? c[m] : []).slice(0, 2000).filter(function (l) { return l && typeof l === 'object'; }).map(function (l) {
        var r = { id: typeof l.id === 'string' && /^[a-f0-9]{16}$/.test(l.id) ? l.id : id() };
        Object.keys(SCHEMA[m]).forEach(function (k) { r[k] = propre(SCHEMA[m][k], l[k]); });
        return r;
      });
    });
    return o;
  }
  function nouveau(pays) {
    var P = PAYS.us;
    return nettoie({ pays: pays, lots: P.lots.map(function (n) { return { nom: n }; }), controles: CONTROLES.map(function (c) { return { piece: c[0], element: c[1], point: c[2] }; }) });
  }
  function trouve(c, m, i) { return c[m].filter(function (x) { return x.id === i; })[0]; }
  function nomDe(c, m, i) { var x = i && trouve(c, m, i); return x ? x.nom : ''; }

  function statutPaiement(p, t) { return p.montant == null ? '' : p.paye ? 'Paid' : (p.echeance && p.echeance < t ? 'Overdue' : 'Due'); }
  function alerteSupplement(s, t) {
    if (s.statut === 'Approved' && s.accord !== 'Yes') return 'Signed approval missing';
    if (s.statut === 'Pending' && s.date && jour(t) - jour(s.date) > 7) return 'Pending for more than 7 days';
    return '';
  }
  function duree(x) { return x.debut && x.fin ? Math.max(0, jour(x.fin) - jour(x.debut) + 1) : 0; }
  /* Suisse : date de constat + délai. France : réception + 1 an, le même jour pour tous les défauts. */
  function limite(c, r) {
    if (c.pays === 'us') return c.reception ? plus(c.reception, c.delai) : '';
    return r.constate ? plus(r.constate, c.delai) : '';
  }
  function statutControle(c, r, t) {
    if (!r.etat || r.etat === 'OK') return r.etat;
    if (r.corrige) return 'Fixed';
    if (r.signale) return 'Reported';
    var l = limite(c, r);
    return l && t > l ? 'Warranty expired' : (r.etat === 'Recheck' ? 'Recheck' : 'To report');
  }
  function somme(l, f) { return Math.round(l.reduce(function (s, x) { return s + (f(x) || 0); }, 0) * 100) / 100; }

  function calcule(c, t) {
    t = t || auj();
    var lots = c.lots.map(function (l) {
      var sup = somme(c.supplements, function (s) { return s.lot === l.id && s.statut === 'Approved' ? s.montant : 0; });
      var pay = somme(c.paiements, function (p) { return p.lot === l.id && p.paye ? p.montant : 0; });
      var eng = Math.round(((l.signe || 0) + sup) * 100) / 100;
      return { id: l.id, nom: l.nom, sup: sup, engage: eng, paye: pay, reste: Math.round((eng - pay) * 100) / 100, ecart: Math.round((eng - (l.prevu || 0)) * 100) / 100, pct: eng ? pay / eng : 0 };
    });
    var r = { lots: lots, prevu: somme(c.lots, function (l) { return l.prevu; }), signe: somme(c.lots, function (l) { return l.signe; }), sup: somme(c.supplements, function (s) { return s.statut === 'Approved' ? s.montant : 0; }), paye: somme(c.paiements, function (p) { return p.paye ? p.montant : 0; }) };
    r.engage = Math.round((r.signe + r.sup) * 100) / 100;
    r.reste = Math.round((r.engage - r.paye) * 100) / 100;
    r.reserve = Math.round(r.prevu * c.reserve * 100) / 100;
    r.reel = Math.round((r.prevu + r.reserve) * 100) / 100;
    r.marge = c.budget == null ? null : Math.round((c.budget - r.reel) * 100) / 100;
    /* La réserve paie ce qui est engagé au-delà du budget prévu des lots. */
    r.reserveReste = Math.round((r.reserve - Math.max(0, r.engage - r.prevu)) * 100) / 100;
    var tj = c.taches.reduce(function (s, x) { return s + duree(x); }, 0);
    r.avance = tj ? c.taches.reduce(function (s, x) { return s + duree(x) * (x.avance || 0); }, 0) / tj : 0;
    r.finies = c.taches.filter(function (x) { return x.statut === 'Done'; }).length;
    r.attente = c.supplements.filter(function (s) { return s.statut === 'Pending'; }).length;
    r.attenteMontant = somme(c.supplements, function (s) { return s.statut === 'Pending' ? s.montant : 0; });
    r.defauts = c.controles.filter(function (x) { return x.etat === 'Defect' && !x.corrige; }).length;
    r.retards = c.paiements.filter(function (p) { return statutPaiement(p, t) === 'Overdue'; }).length;
    return r;
  }
  /* Étapes d'un planning à partir des lots, dans l'ordre habituel d'un chantier. Les durées ne sont pas devinées : l'utilisateur les saisit.
     [mots du nom du lot, rang, suite du nom de la tâche]. Un lot peut donner deux étapes (avant et après les murs). */
  var ETAPES = [
    [/permit|design|architect|fees|testing|materials|misc|gap with|insurance|allowance/, 0],
    [/clean ?up|cleaning/, 95], [/site prep|protection|mobiliz/, 10], [/demo|haul|debris|tear ?out/, 20], [/roof|siding|exterior/, 25], [/foundation|concrete|structur/, 28], [/window/, 35],
    [/plumbing fixture|faucet|toilet|shower door/, 85], [/plumb/, 40, 'rough-in', 85, 'set fixtures'],
    [/electri/, 44, 'rough-in', 88, 'devices and light fixtures'], [/hvac|heating|ventilation|air condition|duct/, 47], [/insulat/, 50],
    [/waterproof/, 58], [/framing|drywall|plaster|masonry/, 55], [/tile|backsplash/, 62], [/paint/, 70], [/floor|carpet/, 75], [/cabinet|kitchen|carpentry|trim|door|countertop|millwork/, 80]
  ];
  function etapes(c) {
    var faits = {}, l = [], appareils = c.lots.some(function (x) { return /plumbing fixture/i.test(x.nom); }), chiffre = c.lots.some(function (x) { return x.signe || x.prevu; });
    c.taches.forEach(function (t) { if (t.lot) faits[t.lot] = 1; });
    function p(rang, nom, x) { l.push({ rang: rang, n: l.length, nom: nom, lot: x ? x.id : '', ent: x ? x.ent : '', garde: !x || !chiffre || !!(x.signe || x.prevu) }); }
    c.lots.forEach(function (x) {
      if (faits[x.id]) return;
      var s = x.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase(), e = ETAPES.filter(function (y) { return y[0].test(s); })[0] || [null, 60];
      if (!e[1]) return;
      p(e[1], x.nom + (e[2] ? ': ' + e[2] : ''), x);
      if (e[3] && !(e[1] === 40 && appareils)) p(e[3], x.nom + ': ' + e[4], x);
    });
    if (!l.length) return l;
    [[95, 'Final cleanup', /clean ?up/i], [99, 'Final walkthrough', /walkthrough/i]].forEach(function (y) {
      if (!c.taches.concat(l).some(function (t) { return y[2].test(t.nom); })) p(y[0], y[1]);
    });
    return l.sort(function (a, b) { return a.rang - b.rang || a.n - b.n; });
  }
  /* Met les étapes bout à bout. jours = null : pas de dates pour cette étape. */
  function enchaine(debut, l) {
    var d = debut;
    return l.map(function (x) { if (!d || !x.jours) return { debut: '', fin: '' }; var r = { debut: d, fin: plus(d, x.jours - 1) }; d = plus(r.fin, 1); return r; });
  }
  /* Ajoute à un chantier le contenu d'un autre (le devis choisi dans le comparateur).
     Un lot du même nom sans montant signé ni entreprise est rempli ; sinon, le lot est ajouté à côté. Rien n'est remplacé. */
  function cle(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function ajouteDevis(c, d) {
    var ents = {}, pris = {}, r = { ajoutes: 0, remplis: 0 };
    d.entreprises.forEach(function (e) {
      var deja = cle(e.nom) && c.entreprises.filter(function (x) { return cle(x.nom) === cle(e.nom); })[0];
      if (deja) ents[e.id] = deja.id; else { c.entreprises.push(e); ents[e.id] = e.id; }
    });
    var avant = c.lots.slice();
    d.lots.forEach(function (l) {
      var ent = ents[l.ent] || '', memes = avant.filter(function (x) { return cle(x.nom) === cle(l.nom); }), x = memes.filter(function (y) { return y.signe == null && !y.ent && !pris[y.id]; })[0];
      if (l.signe == null && memes.length) return;
      if (x) {
        pris[x.id] = 1; x.signe = l.signe; x.ent = ent; if (x.prevu == null) x.prevu = l.prevu;
        if (l.note) x.note = x.note ? x.note + '\n' + l.note : l.note;
        r.remplis++;
      } else {
        c.lots.push({ id: l.id, nom: l.nom + (memes.length && ent ? ' (' + nomDe(c, 'entreprises', ent) + ')' : ''), ent: ent, prevu: l.prevu, signe: l.signe, note: l.note });
        r.ajoutes++;
      }
    });
    return r;
  }

  /* Fichier d'agenda (.ics, RFC 5545), journées entières. l : [{ id, debut, fin, titre, texte, rappel (jours avant, à 9 h) }].
     Le même point garde le même identifiant d'un export à l'autre. */
  function ics(l, quand) {
    var enc = new TextEncoder(), d = new Date(quand || Date.now()), tampon = d.toISOString().replace(/[-:]|\.\d+/g, '');
    function txt(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
    function pli(s) {
      var out = '', n = 0;
      Array.from(s).forEach(function (x) { var o = enc.encode(x).length; if (n + o > 73) { out += '\r\n '; n = 1; } out += x; n += o; });
      return out;
    }
    function j(s) { return s.replace(/-/g, ''); }
    var s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//renokito//app//', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    l.forEach(function (x) {
      s.push('BEGIN:VEVENT', 'UID:' + x.id + '@renokito.com', 'DTSTAMP:' + tampon, 'SEQUENCE:' + Math.floor(d.getTime() / 60000), 'DTSTART;VALUE=DATE:' + j(x.debut), 'DTEND;VALUE=DATE:' + j(plus(x.fin || x.debut, 1)), 'SUMMARY:' + txt(x.titre));
      if (x.texte) s.push('DESCRIPTION:' + txt(x.texte));
      s.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + txt(x.titre), 'TRIGGER:-P' + (x.rappel > 1 ? x.rappel - 1 + 'D' : '') + 'T15H', 'END:VALARM', 'END:VEVENT');
    });
    return s.concat('END:VCALENDAR', '').map(pli).join('\r\n');
  }
  g.RKM = { ajouteDevis: ajouteDevis, ics: ics, etapes: etapes, enchaine: enchaine, PAYS: PAYS, SCHEMA: SCHEMA, PROJET: PROJET, id: id, auj: auj, jour: jour, plus: plus, estDate: estDate, nombre: nombre, nettoie: nettoie, nouveau: nouveau, trouve: trouve, nomDe: nomDe,
    statutPaiement: statutPaiement, alerteSupplement: alerteSupplement, duree: duree, limite: limite, statutControle: statutControle, calcule: calcule };
})(typeof window !== 'undefined' ? window : globalThis);
