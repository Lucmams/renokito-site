/* renokito — suivi de chantier : l'exemple du kit (projet inventé). Les dates sont des écarts en jours avec aujourd'hui. */
(function () {
  'use strict';
  var D = {
    entreprises: [
      ["Rénov’Exemple SA", "Entreprise générale", "M. Dupont", "022 000 00 01", "contact@renov-exemple.ch", "CHE-000.000.001", "Oui"],
      ["Élec Exemple Sàrl", "Électricien", "Mme Rossi", "022 000 00 02", "info@elec-exemple.ch", "CHE-000.000.002", "Oui"],
      ["Sanitaire Exemple SA", "Sanitaire", "M. Favre", "022 000 00 03", "bureau@sani-exemple.ch", "CHE-000.000.003", "Oui"],
      ["Carrelage Exemple", "Carreleur", "M. Silva", "079 000 00 04", "carrelage@exemple.ch", "CHE-000.000.004", "Non"],
      ["Bureau Amiante Exemple", "Diagnostic amiante", "Mme Weber", "022 000 00 05", "diag@exemple.ch", "CHE-000.000.005", "Oui"],
      ["Achats personnels", "Fournitures", "Marc et Julie", "", "", "", ""]
    ],
    lots: [
      ["Installation de chantier", "Rénov’Exemple SA", 800, 750],
      ["Démolition et évacuation", "Rénov’Exemple SA", 2500, 2600],
      ["Maçonnerie, plâtrerie", "Rénov’Exemple SA", 2200, 2100],
      ["Électricité", "Élec Exemple Sàrl", 3000, 2800],
      ["Sanitaire", "Sanitaire Exemple SA", 6500, 6400],
      ["Chauffage, ventilation", "Sanitaire Exemple SA", 1000, 950],
      ["Carrelage, sols", "Carrelage Exemple", 9000, 8900],
      ["Menuiserie, cuisine", "", null, null],
      ["Peinture", "Rénov’Exemple SA", 2400, 2300],
      ["Matériaux et appareils", "Achats personnels", 3000, 2700],
      ["Honoraires et autorisations", "Bureau Amiante Exemple", 1500, 1500],
      ["Divers", "", 600, null]
    ],
    taches: [
      ["Protection des sols et de la cage d’escalier", "Installation de chantier", "Rénov’Exemple SA", -37, -36, "Terminé", 1],
      ["Dépose de la salle de bain existante", "Démolition et évacuation", "Rénov’Exemple SA", -35, -29, "Terminé", 1],
      ["Évacuation des gravats", "Démolition et évacuation", "Rénov’Exemple SA", -30, -28, "Terminé", 1],
      ["Écoulements et alimentations", "Sanitaire", "Sanitaire Exemple SA", -28, -21, "Terminé", 1],
      ["Saignées et câblage", "Électricité", "Élec Exemple Sàrl", -27, -22, "Terminé", 1],
      ["Rebouchage des saignées et chape", "Maçonnerie, plâtrerie", "Rénov’Exemple SA", -20, -12, "Terminé", 1],
      ["Étanchéité de la douche", "Carrelage, sols", "Carrelage Exemple", -9, -7, "Terminé", 1],
      ["Pose du carrelage salle de bain", "Carrelage, sols", "Carrelage Exemple", -6, 7, "En cours", 0.6],
      ["Pose des appareils sanitaires", "Sanitaire", "Sanitaire Exemple SA", 12, 15, "À venir", 0],
      ["Appareillage et luminaires", "Électricité", "Élec Exemple Sàrl", 12, 14, "À venir", 0],
      ["Ponçage et vitrification du parquet", "Carrelage, sols", "Carrelage Exemple", 19, 30, "À venir", 0],
      ["Peinture salle de bain et séjour", "Peinture", "Rénov’Exemple SA", 33, 37, "À venir", 0],
      ["Nettoyage de fin de chantier", "Divers", "Rénov’Exemple SA", 40, 41, "À venir", 0],
      ["Réception des travaux", "Divers", "Toutes les entreprises", 43, 43, "À venir", 0]
    ],
    paiements: [
      [-43, "Rénov’Exemple SA", "Installation de chantier", "Acompte", "F-101", "Installation et protections", 750, -29, -34, "Oui"],
      [-29, "Bureau Amiante Exemple", "Honoraires et autorisations", "Solde", "A-12", "Diagnostic amiante", 1000, -14, -19, ""],
      [-24, "Rénov’Exemple SA", "Démolition et évacuation", "Situation", "F-108", "Dépose et gravats", 2600, -9, -12, "Oui"],
      [-19, "Sanitaire Exemple SA", "Sanitaire", "Acompte", "S-2231", "Acompte 30 %", 1920, -9, -13, "Oui"],
      [-16, "Élec Exemple Sàrl", "Électricité", "Situation", "E-554", "Câblage", 1400, -2, -5, "Oui"],
      [-12, "Achats personnels", "Matériaux et appareils", "Solde", "—", "Robinetterie et luminaires", 1850, -12, -12, ""],
      [-9, "Rénov’Exemple SA", "Maçonnerie, plâtrerie", "Situation", "F-115", "Rebouchage et chape", 2100, 6, "", "Non"],
      [-8, "Sanitaire Exemple SA", "Sanitaire", "Supplément", "S-2240", "Conduite d’eau rongée remplacée", 3200, -1, "", "Non"],
      [-6, "Carrelage Exemple", "Carrelage, sols", "Acompte", "C-77", "Acompte 30 %", 2670, 1, 0, "Non"]
    ],
    supplements: [
      [-22, "Remplacement du tableau électrique vétuste", "Électricité", "Élec Exemple Sàrl", 1500, "Imprévu", "Accepté", "Oui", -21, "Devis complémentaire reçu par e-mail"],
      [-13, "Conduite d’eau rongée derrière la douche", "Sanitaire", "Sanitaire Exemple SA", 3200, "Imprévu", "Accepté", "Oui", -13, "Photos dans le carnet"],
      [-5, "Deux prises supplémentaires dans la salle de bain", "Électricité", "Élec Exemple Sàrl", 450, "Changement demandé", "En attente", "Non", "", "Attendre le prix écrit"],
      [-2, "Niche murale dans la douche", "Carrelage, sols", "Carrelage Exemple", 900, "Changement demandé", "Refusé", "Non", "", ""]
    ],
    carnet: [
      [-37, "M. Dupont, Marc", "Installation de chantier, protections posées", "Benne dans la cour, pas sur la rue", "", "Photos de l’état avant travaux", "Marc"],
      [-22, "Mme Rossi, Julie", "Saignées et câblage", "Accord pour remplacer le tableau électrique (CHF 1’500)", "Tableau d’origine vétuste", "Confirmer le supplément par e-mail", "Julie"],
      [-13, "M. Favre, Marc", "Écoulements et alimentations", "Remplacer la conduite rongée (CHF 3’200)", "Conduite découverte en ouvrant le mur", "Photo avant / après de la conduite", "Marc"],
      [0, "M. Silva, Julie", "Pose du carrelage salle de bain", "Niche murale refusée (budget)", "Joint plus foncé que l’échantillon ?", "Vérifier la référence du joint", "Julie"]
    ]
  };
  window.RKE = function () {
    var M = window.RKM, t = M.auj(), c = M.nouveau('ch'), noms = { entreprises: {}, lots: {} };
    function j(n) { return n === '' ? '' : M.plus(t, n); }
    function objet(l, k) { var o = { id: M.id() }; k.forEach(function (x, i) { o[x] = l[i]; }); return o; }
    function lies(o) { if (o.ent) o.ent = noms.entreprises[o.ent] || ''; if (o.lot) o.lot = noms.lots[o.lot] || ''; ['date', 'debut', 'fin', 'echeance', 'paye', 'dateAccord'].forEach(function (k) { if (o[k] !== undefined) o[k] = j(o[k]); }); return o; }
    c.nom = 'Exemple : salle de bain et sols'; c.adresse = 'Rue de l’Exemple 12, 1205 Genève'; c.mo = 'Marc et Julie Exemple';
    c.debut = j(-37); c.fin = j(44); c.budget = 38000; c.exemple = true;
    c.entreprises = D.entreprises.map(function (l) { var o = objet(l, ['nom', 'role', 'contact', 'tel', 'email', 'reg', 'assur']); noms.entreprises[o.nom] = o.id; return o; });
    c.lots = D.lots.map(function (l) { var o = objet(l, ['nom', 'ent', 'prevu', 'signe']); noms.lots[o.nom] = o.id; return lies(o); });
    c.taches = D.taches.map(function (l) { return lies(objet(l, ['nom', 'lot', 'ent', 'debut', 'fin', 'statut', 'avance'])); });
    c.paiements = D.paiements.map(function (l) { return lies(objet(l, ['date', 'ent', 'lot', 'type', 'num', 'desc', 'montant', 'echeance', 'paye', 'preuve'])); });
    c.supplements = D.supplements.map(function (l) { return lies(objet(l, ['date', 'desc', 'lot', 'ent', 'montant', 'raison', 'statut', 'accord', 'dateAccord', 'notes'])); });
    c.carnet = D.carnet.map(function (l, i) { var o = lies(objet(l, ['date', 'presents', 'travaux', 'decisions', 'problemes', 'action', 'qui'])); o.fait = i < 3 ? 'Oui' : 'Non'; return o; });
    return M.nettoie(c);
  };
})();
