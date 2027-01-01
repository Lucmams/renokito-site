/* renokito — exemple de résultat du comparateur (chargé seulement quand on l'ouvre).
   Entreprises, devis et prix inventés pour la démonstration : ce ne sont pas des prix de marché.
   Les totaux sont calculés à partir des postes, rien n'est à recopier si un montant change. */
(function () {
  'use strict';
  var LOC = document.documentElement.lang, US = LOC === 'en-US', FR = LOC === 'fr-FR';
  function t(fr, en) { return US ? en : fr; }
  var REF = ['D1', 'D2', 'D3'], NOM = t(['Entreprise A', 'Entreprise B', 'Entreprise C'], ['Contractor A', 'Contractor B', 'Contractor C']);
  /* [quantité, prix unitaire] ou un forfait */
  var P = US ? { demo: [1400, 1900, 1650], plomb: [3100, 3800, 3500], app: [null, 3600, 3200], etanch: [null, [90, 10], [90, 11]], murs: [[260, 20], [260, 22], [200, 24]], sol: [[65, 18], [65, 20], [65, 19]], elec: [null, 1850, 1700], peint: [450, 520, 480], net: [null, 300, 250] }
    : FR ? { demo: [950, 1250, 1100], plomb: [1900, 2350, 2100], app: [null, 2600, 2400], etanch: [null, [8, 55], [8, 60]], murs: [[24, 65], [24, 70], [19, 75]], sol: [[6, 70], [6, 75], [6, 80]], elec: [null, 1100, 980], peint: [260, 300, 280], net: [null, 150, 120] }
    : { demo: [1850, 2400, 2150], plomb: [3200, 3900, 3600], app: [null, 4200, 3850], etanch: [null, [8, 85], [8, 90]], murs: [[24, 110], [24, 120], [19, 125]], sol: [[6, 120], [6, 130], [6, 125]], elec: [null, 1650, 1480], peint: [420, 480, 450], net: [null, 250, 200] };
  var HEURE = US ? '$95 an hour' : FR ? '48 €/h' : 'CHF 98.–/h';
  function prix(n) { return US ? '$' + n : FR ? n + ' €' : n + '.–'; }
  var tot = [0, 0, 0];
  function poste(cle, nom, detail, manque, remarque) {
    return { poste: nom, remarque: remarque || '', valeurs: P[cle].map(function (v, i) {
      if (v === null) return { ref: REF[i], montant: null, statut: manque[0], detail: manque[1] };
      var q = Array.isArray(v), m = q ? v[0] * v[1] : v; tot[i] += m;
      return { ref: REF[i], montant: m, statut: 'inclus', mesure: q ? v[0] + t(' m² à ', ' sq ft at ') + prix(v[1]) : t('forfait', 'lump sum'), detail: detail || '' };
    }) };
  }
  var postes = [
    poste('demo', t('Démolition et évacuation', 'Demolition and haul-away')),
    poste('plomb', t(FR ? 'Plomberie : alimentations et écoulements' : 'Sanitaire : alimentations et écoulements', 'Plumbing rough-in')),
    poste('app', t('Appareils sanitaires (fourniture)', 'Plumbing fixtures'), '', ['exclu', t('« appareils à la charge du client »', '“fixtures by owner”')]),
    poste('etanch', t('Étanchéité de la douche', 'Shower waterproofing'), '', ['absent', '']),
    poste('murs', t('Carrelage murs', 'Wall tile'), '', null, t('L’entreprise C compte 19 m², les deux autres 24 m².', 'Contractor C counts 200 sq ft, the other two 260 sq ft.')),
    poste('sol', t('Carrelage sol', 'Floor tile')),
    poste('elec', t('Électricité', 'Electrical'), '', ['flou', t('en régie à ' + HEURE + ', sans plafond', 'T&M at ' + HEURE + ', no cap')]),
    poste('peint', t('Peinture du plafond', 'Ceiling paint')),
    poste('net', t('Nettoyage final', 'Final cleanup'), '', ['absent', ''])
  ];
  var taux = FR ? 10 : 8.1;
  function ttc(ht) { return US ? ht : FR ? Math.round(ht * 110) / 100 : Math.round(ht * 1.081 * 20) / 20; }
  function devis(i, x) {
    x.ref = REF[i]; x.entreprise = NOM[i]; x.total_ht = tot[i]; x.total_ttc = ttc(tot[i]); x.tva_pct = US ? null : taux; x.lecture = 'bonne';
    if (US) x.tva_note = 'not shown';
    return x;
  }
  function mail(objet, qs) {
    return t('Objet : ', 'Subject: ') + objet + '\n\n' + t('Bonjour,\n\nMerci pour votre devis. Avant de me décider, j’ai besoin de quelques précisions :\n', 'Hi,\n\nThank you for your quote. Before I decide, I need a few details:\n') +
      qs.map(function (q) { return '- ' + q; }).join('\n') + t('\n\nPouvez-vous me répondre par écrit ou m’envoyer un devis mis à jour ?\n\n' + (FR ? 'Cordialement' : 'Meilleures salutations') + ',\n[Votre nom]', '\n\nCould you answer in writing or send an updated quote?\n\nBest regards,\n[Your name]');
  }
  function question(i, objet, qs) { return { ref: REF[i], entreprise: NOM[i], questions: qs, email: mail(objet, qs) }; }
  function alerte(i, type, gravite, titre, explication) { return { ref: REF[i], type: type, gravite: gravite, titre: titre, explication: explication }; }

  window.RKC_EXEMPLE = {
    projet: { titre: t('Rénovation d’une salle de bain de 6 m²', 'Remodel of a 65 sq ft bathroom'), resume: t('Trois devis pour remplacer la baignoire par une douche et refaire le carrelage.', 'Three quotes to replace the tub with a shower and redo the tile.') },
    devis: [
      devis(0, { acompte: t('50 % à la commande', '50% at signing'), delai: t('non indiqué', 'not shown'), validite: t('15 jours', '15 days'), norme: t('non mentionnée', 'not shown'), assurance: t('non indiquée', 'not shown') }),
      devis(1, { acompte: t('30 % à la commande, solde à la fin', '10% at signing, then by stage'), delai: t('4 semaines', '4 weeks'), validite: t('3 mois', '60 days'), norme: t('SIA 118', 'shown on the quote'), assurance: t('décennale indiquée', 'certificates offered') }),
      devis(2, { acompte: t('30 % à la commande, solde à la fin', '10% at signing, then by stage'), delai: t('5 semaines', '5 weeks'), validite: t('2 mois', '30 days'), norme: t('SIA 118', 'shown on the quote'), assurance: t('décennale indiquée', 'certificates offered') })
    ],
    postes: postes,
    alertes: [
      alerte(0, 'exclusion', 'haute', t('Les appareils sanitaires ne sont pas compris', 'Plumbing fixtures are not included'), t('Le devis dit « appareils à la charge du client ». Les deux autres les chiffrent : ce montant s’ajoutera au prix de A.', 'The quote says “fixtures by owner”. The other two price them, so this cost comes on top of A’s price.')),
      alerte(0, 'oubli', 'haute', t('Pas d’étanchéité sous le carrelage de la douche', 'No waterproofing behind the shower tile'), t('B et C la chiffrent, A n’en parle pas. Demandez si elle est prévue, et à quel prix.', 'B and C price it. A doesn’t mention it. Ask whether it’s planned, and for how much.')),
      alerte(0, 'flou', 'haute', t('Électricité en régie, sans plafond', 'Electrical on T&M with no cap'), t('Le travail est payé à l’heure (' + HEURE + ') et rien ne limite le nombre d’heures.', 'The work is billed by the hour (' + HEURE + ') and nothing limits the number of hours.')),
      alerte(0, 'condition', 'moyenne', t('Acompte de 50 % à la commande', '50% deposit at signing'), t('C’est élevé. Les deux autres demandent 30 %.', 'That’s high. The other two ask for 10%. Some states cap deposits: check the rule in yours.')),
      alerte(2, 'calcul', 'moyenne', t('Moins de carrelage mural que les autres', 'Less wall tile than the others'), t('C compte 19 m², A et B 24 m². Le prix de ce poste paraît plus bas, mais le prix au m² est le plus haut des trois.', 'C counts 200 sq ft, A and B 260 sq ft. The line looks cheaper, but the price per square foot is the highest of the three.')),
      alerte(1, 'condition', 'basse', t('Nettoyage chiffré à part', 'Cleanup priced separately'), t('Vérifiez ce qu’il comprend : protections, évacuation des emballages, vitres.', 'Check what it covers: floor protection, packaging, windows.'))
    ],
    questions: [
      question(0, t('votre devis pour la salle de bain', 'your bathroom quote'), t(['L’étanchéité de la douche est-elle prévue ? Sous quelle forme, et à quel prix ?', 'Combien d’heures prévoyez-vous pour l’électricité ? Pouvez-vous fixer un prix ou un plafond ?', 'Qui commande les appareils sanitaires, et leur pose est-elle comprise ?', 'Acceptez-vous un acompte de 30 % ?'], ['Is shower waterproofing included? Which system, and at what price?', 'How many hours do you expect for the electrical work? Can you give a fixed price or a cap?', 'Who orders the fixtures, and is installing them included?', 'Can we lower the deposit and tie the other payments to completed work?'])),
      question(1, t('votre devis pour la salle de bain', 'your bathroom quote'), t(['Que comprend le nettoyage final ?', 'Quels modèles d’appareils sanitaires avez-vous chiffrés ?'], ['What does the final cleanup cover?', 'Which fixture models did you price?'])),
      question(2, t('votre devis pour la salle de bain', 'your bathroom quote'), t(['Comment arrivez-vous à 19 m² de carrelage mural ? Quels murs sont comptés ?', 'Quels modèles d’appareils sanitaires avez-vous chiffrés ?'], ['How do you get to 200 sq ft of wall tile? Which walls are counted?', 'Which fixture models did you price?']))
    ],
    synthese: {
      texte: t('L’entreprise A est la moins chère sur le papier. Son devis ne comprend pas les appareils sanitaires, ne parle ni de l’étanchéité ni du nettoyage, et l’électricité y est payée à l’heure. Son total ne peut pas être comparé aux deux autres tant que ces postes n’ont pas de prix.', 'Contractor A is the lowest on paper. Its quote leaves out the fixtures, says nothing about waterproofing or cleanup, and bills the electrical work by the hour. Its total can’t be compared with the other two until those items have a price.'),
      moins_cher_papier: 'D1',
      points_cles: t(['Quatre postes du devis A sont sans prix.', 'Sur les postes chiffrés par les trois entreprises, l’écart est bien plus petit que sur les totaux.', 'C compte moins de carrelage mural que les autres : faites vérifier la surface.'], ['Four items in quote A have no price.', 'On the items all three contractors priced, the gap is much smaller than on the totals.', 'C counts less wall tile than the others. Have the area checked.'])
    },
    a_verifier: []
  };
})();
