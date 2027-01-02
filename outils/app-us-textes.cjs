/* Textes anglais du suivi de chantier (édition États-Unis), lus par outils/app-us.cjs.
   BLOCS : passages de code propres aux États-Unis. ENTIERS : chaîne complète, espaces compris. PHRASES : morceau de chaîne. */
'use strict';
exports.BLOCS = {
  'modele.js': [
    [/* pays */ require('fs').readFileSync(require('path').join(__dirname, '../app/modele.js'), 'utf8').match(/  var PAYS = \{[\s\S]*?\n  \};\n/)[0],
      `  var PAYS = {
    us: { nom: 'United States', monnaie: 'USD', reg: 'License #', assur: 'Insurance verified', preuve: 'Lien waiver received',
      delaiNom: 'Workmanship warranty (days)', delai: 365, delaiAide: 'Often 1 year from completion. Check your contract.', reception: 'Completion date (final walkthrough)',
      lots: ['Site prep & protection', 'Demolition & haul-away', 'Framing & drywall', 'Electrical', 'Plumbing', 'HVAC', 'Tile & flooring', 'Cabinets & carpentry', 'Painting', 'Materials & fixtures', 'Permits & design fees', 'Miscellaneous'] }
  };
`],
    [require('fs').readFileSync(require('path').join(__dirname, '../app/modele.js'), 'utf8').match(/  var ETAPES = \[[\s\S]*?\n  \];\n/)[0],
      `  var ETAPES = [
    [/permit|design|architect|fees|testing|materials|misc|gap with|insurance|allowance/, 0],
    [/clean ?up|cleaning/, 95], [/site prep|protection|mobiliz/, 10], [/demo|haul|debris|tear ?out/, 20], [/roof|siding|exterior/, 25], [/foundation|concrete|structur/, 28], [/window/, 35],
    [/plumbing fixture|faucet|toilet|shower door/, 85], [/plumb/, 40, 'rough-in', 85, 'set fixtures'],
    [/electri/, 44, 'rough-in', 88, 'devices and light fixtures'], [/hvac|heating|ventilation|air condition|duct/, 47], [/insulat/, 50],
    [/waterproof/, 58], [/framing|drywall|plaster|masonry/, 55], [/tile|backsplash/, 62], [/paint/, 70], [/floor|carpet/, 75], [/cabinet|kitchen|carpentry|trim|door|countertop|millwork/, 80]
  ];
`],
    ["|CHF|EUR|€/gi", "|USD|US\\$|\\$/gi"],
    ["PAYS[c.pays] ? c.pays : 'ch'", "'us'"],
    ["/^(CHF|EUR)$/.test(c.monnaie)", "c.monnaie === 'USD'"],
    ["PAYS[pays] || PAYS.ch", "PAYS.us"],
    ["c.pays === 'fr'", "c.pays === 'us'"],
    ["/appareils? sanitaire/i", "/plumbing fixture/i"],
    ["' : ' + e[2]", "': ' + e[2]"], ["' : ' + e[4]", "': ' + e[4]"],
    ["/nettoyage/i", "/clean ?up/i"], ["/r[ée]ception/i", "/walkthrough/i"]
  ],
  'excel.js': [
    ["m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2)", "m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2)"],
    ["['Preuve sous-traitants', 'Facture conforme au devis']", "'Lien waiver received'"],
    ["['N° IDE', 'SIRET']", "'License #'"], ["['Assurance RC', 'Attestation décennale']", "'Insurance verified'"],
    ["pj = f.Projet", "pj = f.Project"], ["!f.Paiements", "!f.Payments"],
    ["champ('Garantie de parfait') !== undefined ? 'fr' : 'ch'", "'us'"], ["champ(['Garantie de parfait', 'Délai pour signaler'])", "champ('Workmanship warranty')"],
    ["t.split('-').reverse().join('.')", "t.slice(5).replace('-', '/') + '/' + t.slice(0, 4)"],
    ["dd\\\\.mm\\\\.yyyy", "mm\\\\/dd\\\\/yyyy"]
  ],
  'app.js': [
    [`    var fr = c && c.monnaie === 'EUR', p = Math.abs(n).toFixed(Math.round(n * 100) % 100 ? 2 : 0).split('.');
    p[0] = p[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, fr ? '\\u202f' : '’');
    var s = (n < 0 ? '−' : '') + p.join(fr ? ',' : '.');
    return sansMonnaie ? s : fr ? s + '\\u00a0€' : 'CHF\\u00a0' + s;`,
     `    var p = Math.abs(n).toFixed(Math.round(n * 100) % 100 ? 2 : 0).split('.');
    p[0] = p[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');
    return (n < 0 ? '−' : '') + (sansMonnaie ? '' : '$') + p.join('.');`],
    ["return p[2] + '.' + p[1] + (court ? '' : '.' + p[0]);", "return p[1] + '/' + p[2] + (court ? '' : '/' + p[0]);"],
    ["(n > 1 ? des : un)", "(n !== 1 ? des : un)"], ["vus > 1 ?", "vus !== 1 ?"], ["/jours/.test(f[1])", "/days/.test(f[1])"],
    ["indexedDB.open('renokito-chantier', 1)", "indexedDB.open('renokito-project-us', 1)"],
    ["localStorage.setItem('rk-chantier'", "localStorage.setItem('rk-project-us'"], ["localStorage.getItem('rk-chantier'", "localStorage.getItem('rk-project-us'"], ["localStorage.removeItem('rk-chantier'", "localStorage.removeItem('rk-project-us'"],
    ["x.preuve !== 'Oui' && c.pays === 'ch'", "x.preuve !== 'Yes'"],
    ["(c.pays === 'ch' ? 'Avant le solde, demandez la preuve que les sous-traitants sont payés (hypothèque légale).' : 'Vous pouvez retenir jusqu’à 5 % du prix jusqu’à la levée des réserves (retenue de garantie).')", "'Get a lien waiver with each payment, and don’t make the final payment without the final waivers from the contractor and the subcontractors.'"],
    ["(c.pays === 'fr' ? 'Le jour de la réception, notez chaque défaut comme réserve dans le procès-verbal.' : 'Signalez chaque défaut par écrit, avec une photo, avant la date limite.')", "'Report each defect in writing, with a photo, before the warranty ends.'"],
    ["{ adresse: c.adresse, 'Votre nom': c.mo, nom: e && (e.contact || e.nom) }", "{ address: c.adresse, 'Your name': c.mo, name: e && (e.contact || e.nom) }"],
    ["val.montant = sou", "val.amount = sou"],
    ["(neuf ? '<div class=\"field\"><span class=\"lab\" id=\"l-pays\">Pays</span><div class=\"seg\" role=\"radiogroup\" aria-labelledby=\"l-pays\">' + ['ch', 'fr'].map(function (p) { return '<label><input type=\"radio\" name=\"pays\" value=\"' + p + '\"' + (p === c.pays ? ' checked' : '') + '><span>' + M.PAYS[p].nom + '</span></label>'; }).join('') + '</div></div>' : '') + ", ""],
    ["      if (neuf) { var p = form.querySelector('[name=pays]:checked').value; if (p !== cree.pays) cree = M.nouveau(p); }\n", ""],
    ["    if (neuf) form.addEventListener('change', function (e) { if (e.target.name === 'pays') form.querySelectorAll('label[for=f-budget]').forEach(function (l) { l.textContent = 'Budget disponible (' + M.PAYS[e.target.value].monnaie + ')'; }); });\n", ""],
    ["{ var m = /[?&]pays=(ch|fr)/.exec(location.search); if (m) return m[1]; try { return localStorage.getItem('rk-edition') === 'fr' ? 'fr' : 'ch'; } catch (e) { return 'ch'; } }", "{ return 'us'; }"],
    ["pl(o.lots.length, 'lot', 'lots') + ', ' + pl(o.paiements.length, 'facture', 'factures') + ', ' + pl(o.taches.length, 'tâche', 'tâches')", "pl(o.lots.length, 'trade', 'trades') + ', ' + pl(o.paiements.length, 'invoice', 'invoices') + ', ' + pl(o.taches.length, 'task', 'tasks')"],
    ["' %</output></div>'", "'%</output></div>'"],
    ["return 'chantier-' + ", "return 'project-' + "],
    /* Le comparateur américain dépose le devis choisi sous un autre nom que les pages suisse et française. */
    ["localStorage.getItem('rk-devis-choisi')", "localStorage.getItem('rk-quote-chosen-us')"], ["localStorage.removeItem('rk-devis-choisi')", "localStorage.removeItem('rk-quote-chosen-us')"],
    ["(c.pays === 'fr' ? '../fr/comparateur.html' : '../ch/comparateur.html')", "'../compare-quotes.html'"],
    ["'Devis ajouté : ' + pl(r.ajoutes + r.remplis, 'lot', 'lots') + '. Vérifiez les montants avec le devis signé.'", "'Quote added: ' + pl(r.ajoutes + r.remplis, 'trade', 'trades') + '. Check the amounts against the signed contract.'"],
    ["M.nouveau(j.pays === 'fr' ? 'fr' : 'ch')", "M.nouveau('us')"],
    ["nom: 'Écart avec le total du devis'", "nom: 'Gap with the quote total'"],
    ["'Les postes lus ne donnent pas exactement le total du devis. À vérifier sur le devis.'", "'The items don’t add up exactly to the quote total. Check the quote.'"],
    ["nom: j.entreprise || 'Entreprise'", "nom: j.entreprise || 'Contractor'"],
    ["'Devis repris : ' + pl(d.lots.length, 'poste', 'postes') + '. Vérifiez les montants avec le devis signé.'", "'Quote imported: ' + pl(d.lots.length, 'item', 'items') + '. Check the amounts against the signed contract.'"]
  ],
  'sw.js': [["'rk-app-1'", "'rk-us-app-1'"], ["/^rk-app-/", "/^rk-us-app-/"]]
};

exports.ENTIERS = {
  '\\u00a0%': '%', ' %': '%',
  'du ': '', ' au ': ' to ', 'le ': 'on ', ' sur ': ' of ', 'dont ': 'incl. ', 'pour ': 'for ', 
  ' : ': ': ', ' :</b> ': ':</b> ', 'fr-CH': 'en-US'
};

exports.PHRASES = {
  /* Valeurs enregistrées (celles du kit États-Unis) */
  'Oui': 'Yes', 'Non': 'No', 'Acompte': 'Deposit', 'Situation': 'Progress payment', 'Supplément': 'Change order', 'Solde': 'Final payment', 'Retenue libérée': 'Retainage released',
  'Imprévu': 'Unforeseen', 'Changement demandé': 'Owner request', 'Oubli dans le devis': 'Missing from bid', 'En attente': 'Pending', 'Accepté': 'Approved', 'Refusé': 'Rejected',
  'À venir': 'Not started', 'En cours': 'In progress', 'Terminé': 'Done', 'Bloqué': 'Blocked', 'Défaut': 'Defect', 'À revoir': 'Recheck',
  'Payé': 'Paid', 'En retard': 'Overdue', 'À payer': 'Due', 'Accord écrit manquant': 'Signed approval missing', 'En attente depuis plus de 7 jours': 'Pending for more than 7 days',
  'Corrigé': 'Fixed', 'Signalé': 'Reported', 'Délai dépassé': 'Warranty expired', 'À signaler': 'To report',
  /* Points de la réception : textes du kit */
  'Général': 'General', 'Portes': 'Doors', 'S’ouvrent et se ferment sans frotter': 'Open and close without rubbing', 'Prises et interrupteurs': 'Outlets and switches', 'Tous fonctionnent, caches posés et droits': 'All work, cover plates on and straight',
  'Éclairage': 'Lighting', 'Chaque point lumineux s’allume': 'Every fixture turns on', 'Plinthes et finitions': 'Trim and finishes', 'Posées, joints propres, pas de jour': 'Installed, clean caulk, no gaps',
  'Protections': 'Protection', 'Toutes retirées, aucun dégât dans les parties communes': 'All removed, no damage to floors or common areas', 'Nettoyage': 'Cleanup', 'Chantier propre, déchets évacués': 'Site clean, debris hauled away',
  'Salle de bain': 'Bathroom', 'Carrelage': 'Tile', 'Pas de carreau fissuré, alignements réguliers': 'No cracked tiles, lines straight', 'Joints': 'Grout', 'Couleur conforme, joints pleins et lisses': 'Right color, full and smooth',
  'Silicone': 'Caulk', 'Continu autour de la douche, du lavabo et du WC': 'Continuous around tub/shower, sink and toilet', 'Douche': 'Shower', 'L’eau s’écoule vite, pente correcte, pas de flaque': 'Drains fast, correct slope, no puddles',
  'Robinetterie': 'Faucets', 'Eau chaude et froide, débit correct, pas de fuite': 'Hot and cold, good pressure, no leaks', 'WC': 'Toilet', 'Chasse d’eau, fixation solide, pas de fuite': 'Flushes well, solid, no leaks',
  'Lavabo et meuble': 'Vanity', 'Fixés, siphon sans fuite': 'Secure, no leak under the sink', 'Ventilation': 'Exhaust fan', 'Fonctionne, bouche propre': 'Works, vented outside',
  'Cuisine': 'Kitchen', 'Meubles': 'Cabinets', 'Alignés, portes et tiroirs réglés': 'Level, doors and drawers adjusted', 'Plan de travail': 'Countertops', 'Joints propres, découpes nettes': 'Clean seams, neat cutouts',
  'Évier et robinet': 'Sink and faucet', 'Pas de fuite sous l’évier': 'No leak under the sink', 'Appareils': 'Appliances', 'Plaque, four, hotte et lave-vaisselle fonctionnent': 'Range, oven, hood and dishwasher work',
  'Crédence': 'Backsplash', 'Joints réguliers, silicone continu': 'Even grout, continuous caulk', 'Séjour et chambres': 'Living areas', 'Sols': 'Floors', 'Pas de rayure, d’éclat ni de lame qui bouge': 'No scratches, chips or loose boards',
  'Peinture': 'Paint', 'Teinte uniforme, pas de coulure ni de trace': 'Even color, no drips or marks', 'Fenêtres': 'Windows', 'S’ouvrent bien, joints en bon état': 'Open easily, seals in good shape',
  'Documents': 'Paperwork', 'Factures finales': 'Final invoices', 'Reçues pour chaque entreprise': 'Received from every contractor', 'Garanties et notices': 'Warranties and manuals', 'Reçues pour tous les appareils': 'Received for all appliances',
  'Plans et schémas': 'Permits', 'Schéma électrique et plans à jour': 'Final inspection passed and signed off', 'Sous-traitants': 'Lien waivers', 'Preuve qu’ils sont payés, avant de verser le solde': 'Final waivers from contractor and subs before final payment',
  'Nettoyage de fin de chantier': 'Final cleanup', 'Réception des travaux': 'Final walkthrough',
  /* Champs et titres */
  'Entreprise': 'Company', 'Entreprises': 'Companies', 'Lot': 'Trade', 'Nom de l’entreprise': 'Company name', 'Rôle': 'Role', 'Ex. : électricien': 'E.g. electrician', 'Personne de contact': 'Contact person', 'Téléphone': 'Phone', 'E-mail': 'Email',
  'Nom du lot': 'Trade name', 'Ex. : électricité': 'E.g. electrical', 'Budget prévu': 'Planned budget', 'Ce que vous aviez prévu, TVA comprise.': 'What you planned to spend, sales tax included.', 'Contrat signé': 'Signed contract', 'Le montant du devis signé, TVA comprise.': 'The amount of the signed contract, sales tax included.',
  'Facture': 'Invoice', 'Ex. : acompte 30 %': 'E.g. 30% deposit', 'Montant': 'Amount', 'TVA comprise.': 'Sales tax included.', 'N° de facture': 'Invoice #', 'Date de la facture': 'Invoice date', 'À payer avant le': 'Due date', 'Payé le': 'Paid on', 'Laissez vide tant que ce n’est pas payé.': 'Leave blank until it’s paid.',
  'Travail demandé en plus': 'Extra work requested', 'TVA comprise. Laissez vide si vous attendez le prix.': 'Sales tax included. Leave blank while you wait for the price.', 'Date de la demande': 'Request date', 'Raison': 'Reason', 'Statut': 'Status', 'Accord écrit': 'Signed approval', 'Date de l’accord': 'Approval date', 'Remarques': 'Remarks',
  'Tâche': 'Task', 'Ex. : pose du carrelage': 'E.g. tile install', 'Début': 'Start', 'Fin': 'End', 'Avancement': 'Progress', 'Visite': 'Site visit', 'Présents': 'On site', 'Travaux réalisés': 'Work done', 'Décisions prises': 'Decisions made', 'Problèmes et questions': 'Issues and questions', 'Où sont les autres photos': 'Where the other photos are', 'Action à faire': 'Next action', 'Pour qui': 'Who', 'Action faite': 'Action done',
  'Point à contrôler': 'What to check', 'Pièce': 'Room', 'Élément': 'Item', 'État': 'Status', 'Description du défaut': 'Defect description', 'Constaté le': 'Found on', 'Signalé par écrit le': 'Reported in writing on', 'Corrigé le': 'Fixed on',
  '+ Ajouter…': '+ Add…', 'Nom à ajouter': 'Name to add', 'Ajouter des photos': 'Add photos', 'Écrivez un montant, par exemple 1250.50.': 'Enter an amount, for example 1250.50.', 'Écrivez le nom, ou choisissez dans la liste.': 'Type the name, or pick one from the list.', 'Ce champ est nécessaire.': 'This field is required.', 'La fin est avant le début.': 'The end date is before the start date.',
  'Fermer': 'Close', 'Ajouter :': 'Add:', 'Ajouter': 'Add', 'Supprimer': 'Delete', 'Enregistrer': 'Save', 'Enregistré.': 'Saved.', 'Supprimé.': 'Deleted.', 'Annuler': 'Undo', 'Photo absente': 'Photo missing', 'Retirer la photo': 'Remove photo',
  'Une photo n’a pas pu être ajoutée. Essayez en JPG, ou vérifiez la place libre sur l’appareil.': 'A photo couldn’t be added. Try a JPG, or check the free space on your device.',
  'L’enregistrement a échoué. La mémoire de votre appareil est peut-être pleine : faites une sauvegarde depuis « Projet ».': 'Saving failed. Your device may be out of space: save a backup from the Project page.',
  /* Pages */
  'Résumé': 'Overview', 'Paiements': 'Payments', 'Suppléments': 'Change orders', 'Planning': 'Schedule', 'Carnet': 'Project log', 'Réception': 'Punch list', 'Projet': 'Project', 'Plus': 'More',
  'Facture en retard :': 'Overdue invoice:', 'à payer avant le': 'due', 'À payer cette semaine :': 'Due this week:', 'avant le': 'by', 'Avant de payer le solde :': 'Before the final payment:', 'Demandez la preuve que les sous-traitants sont payés.': 'Ask for the lien waivers first.', 'prix à demander': 'ask for a price',
  'Tâche bloquée :': 'Blocked task:', 'Tâche en retard :': 'Late task:', 'fin prévue le': 'planned end', 'Commence bientôt :': 'Starting soon:', 'Délai dépassé pour un défaut :': 'Warranty expired for a defect:', 'Défaut à signaler par écrit :': 'Report this defect in writing:', 'noté le': 'noted on', 'Assurance à vérifier :': 'Insurance to verify:', 'vérifiée': 'verified',
  'Mon chantier': 'My project', 'Ce chantier est un exemple inventé. Modifiez ce que vous voulez, puis': 'This is a made-up example. Change anything you like, then', 'créez le vôtre': 'start your own', 'Vos données sont seulement sur cet appareil.': 'Your data is only on this device.', 'Enregistrer une sauvegarde': 'Save a backup',
  'Engagé': 'Committed', 'de suppléments': 'in change orders', 'devis signés': 'signed contracts', 'du montant engagé': 'of the committed amount', 'aucun contrat signé': 'no signed contract', 'Reste à payer': 'Left to pay', 'facture en retard': 'overdue invoice', 'factures en retard': 'overdue invoices', 'aucune facture en retard': 'no overdue invoices', 'Réserve restante': 'Contingency left', 'sur': 'of', 'prévus': 'planned',
  'À faire': 'To do', 'Voir les': 'See all', 'points': 'items', 'Rien d’urgent. Notez vos devis, vos factures et vos dates : ce qui demande votre attention s’affichera ici.': 'Nothing urgent. Enter your contracts, invoices and dates: anything that needs your attention will show up here.',
  'tâche terminée': 'task done', 'tâches terminées': 'tasks done', 'supplément à décider': 'change order to decide', 'suppléments à décider': 'change orders to decide', 'défaut ouvert': 'open defect', 'défauts ouverts': 'open defects',
  'Montants TVA comprise. Les suppléments acceptés et les paiements s’ajoutent tout seuls.': 'Amounts include sales tax. Approved change orders and payments are added automatically.', 'Ajouter un lot': 'Add a trade', 'pas encore de contrat': 'no contract yet', 'prévu': 'planned', 'payé': 'paid', 'reste': 'left',
  'Synthèse': 'Summary', 'Budget prévu des lots': 'Planned budget (all trades)', 'Réserve pour imprévus': 'Contingency', 'Budget réel (lots et réserve)': 'Real budget (trades and contingency)', 'Budget disponible': 'Money available', 'Marge': 'Margin', 'Total engagé': 'Total committed', 'Le budget disponible et la réserve se règlent dans': 'Set the money available and the contingency in',
  'engagés.': 'committed.', 'Ajouter une facture': 'Add an invoice', 'payé le': 'paid on', 'Notez chaque facture dès qu’elle arrive, avec sa date limite. Quand vous l’avez payée, ajoutez la date.': 'Log every invoice when it arrives, with its due date. Once you’ve paid it, add the date.',
  'Acceptés :': 'Approved:', 'À décider :': 'To decide:', 'Ajouter un supplément': 'Add a change order', 'demandé le': 'requested on', 'prix ?': 'price?', 'Un travail en plus du devis ? Notez-le ici avant qu’il commence, avec son prix.': 'Extra work outside the contract? Log it here before it starts, with its price.', 'Aucun supplément ne commence avant votre accord écrit, avec le prix.': 'No extra work starts before you’ve signed a change order with its price.',
  'avancement': 'progress', 'Ajouter une tâche': 'Add a task', 'Préparer à partir de mes lots': 'Build it from my trades', 'Ajoutez les grandes étapes avec leurs dates. Demandez-les à l’entreprise par écrit : elles serviront de référence en cas de retard.': 'Add the main steps with their dates. Get them from your contractor in writing, so you have a reference if things run late.', 'j': 'd', 'dates à fixer': 'dates to set',
  'Une note par visite ou par semaine. En cas de litige, ce carnet vous sert de mémoire.': 'One entry per visit or per week. If there’s ever a dispute, this log is your memory.', 'Ajouter une visite': 'Add a visit', 'Décidé :': 'Decided:', 'Problème :': 'Issue:', 'Fait :': 'Done:', 'À faire :': 'To do:', 'Notez qui était là, ce qui a été fait et ce que vous avez décidé. Ajoutez des photos, surtout avant que les murs soient refermés.': 'Note who was there, what got done and what you decided. Add photos, especially before the walls are closed up.',
  'Autre': 'Other', 'points contrôlés': 'items checked', 'point contrôlé': 'item checked', 'Contrôlez de jour, pièce par pièce.': 'Check in daylight, room by room.', 'Ajouter un point': 'Add an item', 'Décrivez le défaut': 'Describe the defect', 'à signaler avant le': 'report by', 'signalé le': 'reported on', 'corrigé le': 'fixed on', 'État :': 'Status:',
  'Onze messages pour écrire aux entreprises. Ce que vous avez noté dans le chantier est déjà rempli, il reste à compléter les [crochets].': 'Eleven messages to send to your contractors. What you’ve entered in the project is already filled in; complete the [brackets].', 'Rien n’est envoyé d’ici : vous copiez le texte ou vous l’ouvrez dans votre messagerie, et vous l’envoyez vous-même.': 'Nothing is sent from here: copy the text or open it in your email app, then send it yourself.',
  'Nom': 'Name', 'Adresse': 'Address', 'Maître de l’ouvrage': 'Homeowner', 'Dates prévues': 'Planned dates', 'Modifier': 'Edit', 'assurance vérifiée': 'insurance verified', 'Ajoutez les entreprises et leurs contacts.': 'Add the companies and their contacts.',
  'Garder vos données': 'Keep your data safe', 'Tout est enregistré dans ce navigateur, sur cet appareil. Rien ne nous est envoyé. Si vous effacez les données du navigateur, le chantier est perdu, et Safari peut les effacer si vous ne venez pas pendant 7 jours. Faites une sauvegarde de temps en temps : elle sert aussi à passer d’un appareil à l’autre.': 'Everything is stored in this browser, on this device. Nothing is sent to us. If you clear your browser data, the project is gone, and Safari may clear it if you don’t visit for 7 days. Save a backup from time to time: you can also use it to move to another device.',
  'Exporter en Excel': 'Export to Excel', 'Imprimer ou PDF': 'Print or PDF', 'Dernière sauvegarde :': 'Last backup:', 'Mes chantiers': 'My projects', 'Nouveau chantier': 'New project', 'Importer un fichier': 'Import a file', 'modifié le': 'edited on', 'exemple': 'example', 'ouvert': 'open',
  /* Messages */
  'Quelle tâche ?': 'Which task?', '(en retard)': '(late)', 'Quel supplément ?': 'Which change order?', 'Quelle facture ?': 'Which invoice?', 'Quel défaut ?': 'Which defect?', 'tâche': 'task', 'numéro': 'number', 'pièce, élément': 'room, item', 'description précise': 'detailed description', '- [réserve 1]\\n- [réserve 2]': '- [item 1]\\n- [item 2]',
  'À quelle entreprise ?': 'To which company?', 'Objet': 'Subject', 'Message (vous pouvez le modifier)': 'Message (you can edit it)', 'Ensuite :': 'Next:', 'Ouvrir dans ma messagerie': 'Open in my email app', 'Copier le message': 'Copy the message', 'Copié': 'Copied', 'Texte sélectionné, copiez-le': 'Text selected, copy it',
  /* Planning préparé */
  'Préparer le planning': 'Build the schedule', 'Vos lots, dans l’ordre habituel d’un chantier. Indiquez les durées données par les entreprises, week-ends compris : les étapes se suivent. Sans durée, l’étape est ajoutée sans dates. Vous pourrez tout modifier ensuite.': 'Your trades, in the usual order of a remodel. Enter the durations your contractors gave you, weekends included: the steps follow one another. A step with no duration is added without dates. You can change everything later.',
  'Début du chantier': 'Project start', 'Durée en jours :': 'Duration in days:', 'Ajouter au planning': 'Add to the schedule', 'Fin le': 'Ends on', 'sans compter': 'not counting', 'étape sans durée': 'step with no duration', 'étapes sans durée': 'steps with no duration', 'C’est après la fin prévue du projet (': 'That’s after the planned end of the project (', 'Cochez au moins une étape.': 'Check at least one step.', 'Écrivez un nombre de jours, par exemple 5.': 'Enter a number of days, for example 5.', 'Indiquez la date de début.': 'Enter the start date.', 'étape ajoutée': 'step added', 'étapes ajoutées': 'steps added', 'Faites confirmer les dates par écrit.': 'Get the dates confirmed in writing.',
  /* Agenda et devis ajouté à un chantier */
  'Mettre les dates dans mon agenda': 'Add the dates to my calendar', 'Factures à payer': 'Invoices to pay', 'rappel 3 jours avant': 'reminder 3 days before', 'Étapes du planning': 'Schedule steps', 'rappel la veille': 'reminder the day before', 'Défauts à signaler': 'Defects to report', 'rappel 7 jours avant': 'reminder 7 days before', 'Dernier jour pour signaler :': 'Last day to report:',
  'Aucune date à venir. Ajoutez une échéance à une facture ou des dates à une tâche.': 'No upcoming dates. Add a due date to an invoice or dates to a task.', 'Vous recevez un fichier à ouvrir avec l’agenda de votre téléphone ou de votre ordinateur. Rien ne nous est envoyé.': 'You get a file to open with the calendar on your phone or computer. Nothing is sent to us.',
  'Avec Google Agenda, importez le fichier depuis un ordinateur : Paramètres, puis « Importer et exporter ». Google peut ignorer les rappels du fichier.': 'With Google Calendar, import the file from a computer: Settings, then “Import & export”. Google may ignore the reminders in the file.', 'L’agenda ne suit pas vos changements tout seul. Si une date bouge, refaites un fichier et vérifiez que l’ancienne date a disparu.': 'Your calendar doesn’t follow your changes by itself. If a date moves, create a new file and check that the old date is gone.',
  'À payer :': 'To pay:', 'Créer le fichier': 'Create the file', 'Cochez au moins une ligne.': 'Check at least one line.', 'Fichier créé :': 'File created:', 'Ouvrez-le pour l’ajouter à votre agenda.': 'Open it to add it to your calendar.', 'N° de facture :': 'Invoice #:',
  'Un autre corps de métier à choisir ?': 'Another contractor to choose?', 'Comparez les devis avant de signer. Celui que vous retenez s’ajoute à ce chantier, sans toucher à ce que vous avez déjà noté.': 'Compare the quotes before you sign. The one you pick is added to this project, without touching what you already entered.', 'Comparer des devis': 'Compare quotes',
  'Où ranger ce devis ?': 'Where should this quote go?', 'ajouter à ce chantier': 'add to this project', 'les autres ne changent pas': 'the others don’t change', 'Les montants déjà notés ne sont pas remplacés.': 'Amounts you already entered are not replaced.', 'Ne pas le reprendre': 'Don’t import it', 'Ajouter le devis': 'Add the quote',
  /* Écran d'accueil */
  'Sur votre écran d’accueil': 'On your home screen', 'Dans Safari, touchez Partager, puis « Sur l’écran d’accueil ». L’application installée a sa propre mémoire : enregistrez d’abord une sauvegarde, puis importez-la dans l’application installée.': 'In Safari, tap Share, then “Add to Home Screen”. The installed app has its own storage: save a backup first, then import it into the installed app.', 'Le suivi s’ouvre alors comme une application, avec les mêmes données.': 'The tracker then opens like an app, with the same data.', 'Dans le menu de votre navigateur, choisissez « Installer » ou « Ajouter à l’écran d’accueil », si c’est proposé.': 'In your browser menu, choose “Install” or “Add to Home screen”, if available.', 'Une fois ouvert, le suivi fonctionne aussi sans réseau, à la cave comme sur le chantier.': 'Once opened, the tracker also works offline, in the basement or on site.', 'Installer': 'Install',
  /* Réglages, fichiers */
  'Nom du projet': 'Project name', 'Ex. : rénovation de la salle de bain': 'E.g. bathroom remodel', 'Ce que vous pouvez dépenser, TVA comprise.': 'What you can spend, sales tax included.', '10 % pour un logement récent, 15 à 20 % pour un ancien.': '10% for a newer home, 15 to 20% for an older one.', 'Début prévu': 'Planned start', 'Fin prévue': 'Planned end', 'Adresse du chantier': 'Project address', 'Vous, le plus souvent.': 'Usually you.', 'Créer le chantier': 'Create the project', 'Chantier créé. Commencez par le budget : un montant signé par lot.': 'Project created. Start with the budget: one signed amount per trade.',
  'Sauvegarde créée. Rangez le fichier hors de cet appareil (e-mail, disque, nuage).': 'Backup created. Keep the file somewhere other than this device (email, drive, cloud).', 'Ce fichier n’est pas une sauvegarde renokito.': 'This file isn’t a renokito backup.', 'Cette sauvegarde vient de l’édition États-Unis. Ouvrez-la sur renokito.com/us/app/.': 'This backup comes from the Swiss or French edition. Open it at renokito.com/app/.', 'Ce fichier est trop lourd.': 'This file is too large.', 'Lecture du fichier…': 'Reading the file…', 'Chantier restauré.': 'Project restored.', 'Kit importé :': 'Tracker imported:', 'Ce fichier n’a pas pu être lu.': 'This file couldn’t be read.',
  'Supprimer ce chantier ?': 'Delete this project?', '« ': '“', ' », ses factures, son carnet et ses photos seront effacés de cet appareil. Sans sauvegarde, vous ne pourrez pas les retrouver.': '”, with its invoices, log and photos, will be erased from this device. Without a backup, you won’t be able to get them back.', 'Garder': 'Keep', 'Chantier supprimé.': 'Project deleted.',
  'état au': 'as of', 'TVA comprise': 'sales tax included', 'Prévu': 'Planned', 'Signé': 'Signed', 'Suppl.': 'Changes', 'Reste': 'Left', 'Facture du': 'Invoice date', 'Échéance': 'Due date', 'Suivi': 'Follow-up', 'Demandé le': 'Requested on', 'Travail': 'Work', 'Jours': 'Days', 'Travaux': 'Work done', 'Décisions': 'Decisions', 'Problèmes': 'Issues', 'fait': 'done', 'Constaté': 'Found', 'À signaler avant': 'Report by',
  'Aller à': 'Go to', 'L’enregistrement a échoué. En navigation privée, ou si la mémoire est pleine, l’application ne peut pas garder vos données.': 'Saving failed. In private browsing, or if storage is full, the app can’t keep your data.', 'La sauvegarde a échoué.': 'The backup failed.', 'Fichier Excel créé.': 'Excel file created.', 'L’export a échoué.': 'The export failed.',
  /* excel.js */
  'Ce fichier n’est pas un fichier Excel (.xlsx).': 'This isn’t an Excel file (.xlsx).', 'Le fichier Excel est abîmé.': 'The Excel file is damaged.', 'Un onglet de ce fichier est trop lourd.': 'A tab in this file is too large.', 'Votre navigateur est trop ancien pour lire un fichier Excel. Mettez-le à jour, ou utilisez un ordinateur.': 'Your browser is too old to read an Excel file. Update it, or use a computer.',
  'Date facture': 'Invoice date', 'N° facture': 'Invoice #', 'Date demande': 'Request date', 'Date accord': 'Approval date', 'Signalé le': 'Reported on',
  'Ce fichier n’a pas les onglets du kit renokito (Projet, Budget, Paiements…). Le kit États-Unis s’importe sur renokito.com/us/app/.': 'This file doesn’t have the tabs of the renokito tracker (Project, Budget, Payments…). The Swiss and French files can be imported at renokito.com/app/.', 'Maître de l': 'Homeowner', 'Date de début': 'Planned start date', 'Date de fin': 'Planned end date', 'Monnaie': 'Currency', 'Réserve': 'Contingency', 'Date de réception': 'Completion date',
  'L’onglet « ': 'The “', ' » n’a pas les colonnes attendues. A-t-il été modifié ?': '” tab doesn’t have the expected columns. Was it changed?', 'Informations générales': 'General information', 'Date de début prévue': 'Planned start date', 'Date de fin prévue': 'Planned end date', 'Suppléments acceptés': 'Approved change orders', 'Durée (j)': 'Days', 'Situation au': 'Status on', 'Alerte': 'Alert', 'Date limite': 'Warranty ends'
};

exports.PAR_FICHIER = {
  'excel.js': { 'Accord écrit': 'Signed', 'Adresse': 'Project address', 'Type': 'Type' }
};
