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
  g.RKM = { PAYS: PAYS, SCHEMA: SCHEMA, PROJET: PROJET, id: id, auj: auj, jour: jour, plus: plus, estDate: estDate, nombre: nombre, nettoie: nettoie, nouveau: nouveau, trouve: trouve, nomDe: nomDe,
    statutPaiement: statutPaiement, alerteSupplement: alerteSupplement, duree: duree, limite: limite, statutControle: statutControle, calcule: calcule };
})(typeof window !== 'undefined' ? window : globalThis);
