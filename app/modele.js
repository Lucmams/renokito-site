/* renokito — suivi de chantier : données et calculs (sans affichage).
   Les règles de calcul sont celles du kit Excel. */
(function (g) {
  'use strict';
  var J = 86400000;
  var PAYS = {
    ch: { nom: 'Suisse', monnaie: 'CHF', reg: 'N° IDE / registre', assur: 'Assurance RC vérifiée', preuve: 'Preuve que les sous-traitants sont payés',
      delaiNom: 'Délai pour signaler un défaut (jours)', delai: 60, delaiAide: '60 jours dès la découverte du défaut (Code des obligations, contrats dès 2026).', reception: 'Date de réception des travaux',
      lots: ['Installation de chantier', 'Démolition et évacuation', 'Maçonnerie, plâtrerie', 'Électricité', 'Sanitaire', 'Chauffage, ventilation', 'Carrelage, sols', 'Menuiserie, cuisine', 'Peinture', 'Matériaux et appareils', 'Honoraires et autorisations', 'Divers'] },
    fr: { nom: 'France', monnaie: 'EUR', reg: 'SIRET', assur: 'Attestation décennale vérifiée', preuve: 'Facture conforme au devis',
      delaiNom: 'Garantie de parfait achèvement (jours)', delai: 365, delaiAide: '1 an à compter de la réception.', reception: 'Date de réception (PV signé)',
      lots: ['Installation de chantier', 'Démolition et évacuation', 'Maçonnerie, plâtrerie', 'Électricité', 'Plomberie', 'Chauffage, ventilation', 'Carrelage, sols', 'Menuiserie, cuisine', 'Peinture', 'Matériaux et équipements', 'Honoraires et démarches', 'Divers'] }
  };
  var CONTROLES = [
    ['Général', 'Portes', 'S’ouvrent et se ferment sans frotter'], ['Général', 'Prises et interrupteurs', 'Tous fonctionnent, caches posés et droits'],
    ['Général', 'Éclairage', 'Chaque point lumineux s’allume'], ['Général', 'Plinthes et finitions', 'Posées, joints propres, pas de jour'],
    ['Général', 'Protections', 'Toutes retirées, aucun dégât dans les parties communes'], ['Général', 'Nettoyage', 'Chantier propre, déchets évacués'],
    ['Salle de bain', 'Carrelage', 'Pas de carreau fissuré, alignements réguliers'], ['Salle de bain', 'Joints', 'Couleur conforme, joints pleins et lisses'],
    ['Salle de bain', 'Silicone', 'Continu autour de la douche, du lavabo et du WC'], ['Salle de bain', 'Douche', 'L’eau s’écoule vite, pente correcte, pas de flaque'],
    ['Salle de bain', 'Robinetterie', 'Eau chaude et froide, débit correct, pas de fuite'], ['Salle de bain', 'WC', 'Chasse d’eau, fixation solide, pas de fuite'],
    ['Salle de bain', 'Lavabo et meuble', 'Fixés, siphon sans fuite'], ['Salle de bain', 'Ventilation', 'Fonctionne, bouche propre'],
    ['Cuisine', 'Meubles', 'Alignés, portes et tiroirs réglés'], ['Cuisine', 'Plan de travail', 'Joints propres, découpes nettes'],
    ['Cuisine', 'Évier et robinet', 'Pas de fuite sous l’évier'], ['Cuisine', 'Appareils', 'Plaque, four, hotte et lave-vaisselle fonctionnent'],
    ['Cuisine', 'Crédence', 'Joints réguliers, silicone continu'], ['Séjour et chambres', 'Sols', 'Pas de rayure, d’éclat ni de lame qui bouge'],
    ['Séjour et chambres', 'Peinture', 'Teinte uniforme, pas de coulure ni de trace'], ['Séjour et chambres', 'Fenêtres', 'S’ouvrent bien, joints en bon état'],
    ['Documents', 'Factures finales', 'Reçues pour chaque entreprise'], ['Documents', 'Garanties et notices', 'Reçues pour tous les appareils'],
    ['Documents', 'Plans et schémas', 'Schéma électrique et plans à jour'], ['Documents', 'Sous-traitants', 'Preuve qu’ils sont payés, avant de verser le solde']
  ];
  var OUI = ['Oui', 'Non'];
  /* t : texte, long, montant, date, pct, choix, lot, ent, photos */
  var SCHEMA = {
    entreprises: { nom: 't', role: 't', contact: 't', tel: 't', email: 't', reg: 't', assur: OUI },
    lots: { nom: 't', ent: 'ent', prevu: 'montant', signe: 'montant', note: 'long' },
    paiements: { date: 'date', ent: 'ent', lot: 'lot', type: ['Acompte', 'Situation', 'Supplément', 'Solde', 'Retenue libérée'], num: 't', desc: 't', montant: 'montant', echeance: 'date', paye: 'date', preuve: OUI, notes: 'long' },
    supplements: { date: 'date', desc: 't', lot: 'lot', ent: 'ent', montant: 'montant', raison: ['Imprévu', 'Changement demandé', 'Oubli dans le devis'], statut: ['En attente', 'Accepté', 'Refusé'], accord: OUI, dateAccord: 'date', notes: 'long' },
    taches: { nom: 't', lot: 'lot', ent: 'ent', debut: 'date', fin: 'date', statut: ['À venir', 'En cours', 'Terminé', 'Bloqué'], avance: 'pct' },
    carnet: { date: 'date', presents: 't', travaux: 'long', decisions: 'long', problemes: 'long', action: 't', qui: 't', fait: OUI, photosRef: 't', photos: 'photos' },
    controles: { piece: 't', element: 't', point: 't', etat: ['OK', 'Défaut', 'À revoir'], defaut: 'long', ent: 'ent', constate: 'date', signale: 'date', corrige: 'date' }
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
    var s = String(v == null ? '' : v).replace(/[\s\u00a0\u202f'’]|CHF|EUR|€/gi, '').replace(/[−–]/g, '-').replace(/[.,]-*$/, '');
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
    var pays = PAYS[c.pays] ? c.pays : 'ch', o = { id: id(), pays: pays, monnaie: /^(CHF|EUR)$/.test(c.monnaie) ? c.monnaie : PAYS[pays].monnaie, maj: Date.now(), sauve: 0, exemple: !!c.exemple };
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
    var P = PAYS[pays] || PAYS.ch;
    return nettoie({ pays: pays, lots: P.lots.map(function (n) { return { nom: n }; }), controles: CONTROLES.map(function (c) { return { piece: c[0], element: c[1], point: c[2] }; }) });
  }
  function trouve(c, m, i) { return c[m].filter(function (x) { return x.id === i; })[0]; }
  function nomDe(c, m, i) { var x = i && trouve(c, m, i); return x ? x.nom : ''; }

  function statutPaiement(p, t) { return p.montant == null ? '' : p.paye ? 'Payé' : (p.echeance && p.echeance < t ? 'En retard' : 'À payer'); }
  function alerteSupplement(s, t) {
    if (s.statut === 'Accepté' && s.accord !== 'Oui') return 'Accord écrit manquant';
    if (s.statut === 'En attente' && s.date && jour(t) - jour(s.date) > 7) return 'En attente depuis plus de 7 jours';
    return '';
  }
  function duree(x) { return x.debut && x.fin ? Math.max(0, jour(x.fin) - jour(x.debut) + 1) : 0; }
  /* Suisse : date de constat + délai. France : réception + 1 an, le même jour pour tous les défauts. */
  function limite(c, r) {
    if (c.pays === 'fr') return c.reception ? plus(c.reception, c.delai) : '';
    return r.constate ? plus(r.constate, c.delai) : '';
  }
  function statutControle(c, r, t) {
    if (!r.etat || r.etat === 'OK') return r.etat;
    if (r.corrige) return 'Corrigé';
    if (r.signale) return 'Signalé';
    var l = limite(c, r);
    return l && t > l ? 'Délai dépassé' : (r.etat === 'À revoir' ? 'À revoir' : 'À signaler');
  }
  function somme(l, f) { return Math.round(l.reduce(function (s, x) { return s + (f(x) || 0); }, 0) * 100) / 100; }

  function calcule(c, t) {
    t = t || auj();
    var lots = c.lots.map(function (l) {
      var sup = somme(c.supplements, function (s) { return s.lot === l.id && s.statut === 'Accepté' ? s.montant : 0; });
      var pay = somme(c.paiements, function (p) { return p.lot === l.id && p.paye ? p.montant : 0; });
      var eng = Math.round(((l.signe || 0) + sup) * 100) / 100;
      return { id: l.id, nom: l.nom, sup: sup, engage: eng, paye: pay, reste: Math.round((eng - pay) * 100) / 100, ecart: Math.round((eng - (l.prevu || 0)) * 100) / 100, pct: eng ? pay / eng : 0 };
    });
    var r = { lots: lots, prevu: somme(c.lots, function (l) { return l.prevu; }), signe: somme(c.lots, function (l) { return l.signe; }), sup: somme(c.supplements, function (s) { return s.statut === 'Accepté' ? s.montant : 0; }), paye: somme(c.paiements, function (p) { return p.paye ? p.montant : 0; }) };
    r.engage = Math.round((r.signe + r.sup) * 100) / 100;
    r.reste = Math.round((r.engage - r.paye) * 100) / 100;
    r.reserve = Math.round(r.prevu * c.reserve * 100) / 100;
    r.reel = Math.round((r.prevu + r.reserve) * 100) / 100;
    r.marge = c.budget == null ? null : Math.round((c.budget - r.reel) * 100) / 100;
    /* La réserve paie ce qui est engagé au-delà du budget prévu des lots. */
    r.reserveReste = Math.round((r.reserve - Math.max(0, r.engage - r.prevu)) * 100) / 100;
    var tj = c.taches.reduce(function (s, x) { return s + duree(x); }, 0);
    r.avance = tj ? c.taches.reduce(function (s, x) { return s + duree(x) * (x.avance || 0); }, 0) / tj : 0;
    r.finies = c.taches.filter(function (x) { return x.statut === 'Terminé'; }).length;
    r.attente = c.supplements.filter(function (s) { return s.statut === 'En attente'; }).length;
    r.attenteMontant = somme(c.supplements, function (s) { return s.statut === 'En attente' ? s.montant : 0; });
    r.defauts = c.controles.filter(function (x) { return x.etat === 'Défaut' && !x.corrige; }).length;
    r.retards = c.paiements.filter(function (p) { return statutPaiement(p, t) === 'En retard'; }).length;
    return r;
  }
  /* Étapes d'un planning à partir des lots, dans l'ordre habituel d'un chantier. Les durées ne sont pas devinées : l'utilisateur les saisit.
     [mots du nom du lot, rang, suite du nom de la tâche]. Un lot peut donner deux étapes (avant et après les murs). */
  var ETAPES = [
    [/honorair|autorisation|demarche|diagnostic|architecte|materiaux|divers|ecart avec|assurance/, 0],
    [/nettoyage/, 95], [/installation de chantier|protection/, 10], [/demolition|depose|evacuation des|gravats|demontage/, 20], [/toiture|charpente|facade/, 25], [/gros oeuvre|beton|demol/, 28], [/fenetre|exterieure/, 35],
    [/appareils? sanitaire|robinet|douche|wc\b/, 85], [/sanitaire|plomberie/, 40, 'arrivées et évacuations d’eau', 85, 'pose des appareils'],
    [/electri/, 44, 'saignées et câblage', 88, 'prises, interrupteurs et luminaires'], [/chauffage|ventilation|vmc|climatisation/, 47], [/isolation/, 50],
    [/etancheite/, 58], [/maconnerie|platr|cloison|chape|gypse/, 55], [/carrelage|faience/, 62], [/peinture|enduit|tapisserie/, 70], [/parquet|sols?\b/, 75], [/cuisine|menuiserie|porte|placard|agencement/, 80]
  ];
  function etapes(c) {
    var faits = {}, l = [], appareils = c.lots.some(function (x) { return /appareils? sanitaire/i.test(x.nom); }), chiffre = c.lots.some(function (x) { return x.signe || x.prevu; });
    c.taches.forEach(function (t) { if (t.lot) faits[t.lot] = 1; });
    function p(rang, nom, x) { l.push({ rang: rang, n: l.length, nom: nom, lot: x ? x.id : '', ent: x ? x.ent : '', garde: !x || !chiffre || !!(x.signe || x.prevu) }); }
    c.lots.forEach(function (x) {
      if (faits[x.id]) return;
      var s = x.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').toLowerCase(), e = ETAPES.filter(function (y) { return y[0].test(s); })[0] || [null, 60];
      if (!e[1]) return;
      p(e[1], x.nom + (e[2] ? ' : ' + e[2] : ''), x);
      if (e[3] && !(e[1] === 40 && appareils)) p(e[3], x.nom + ' : ' + e[4], x);
    });
    if (!l.length) return l;
    [[95, 'Nettoyage de fin de chantier', /nettoyage/i], [99, 'Réception des travaux', /r[ée]ception/i]].forEach(function (y) {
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
