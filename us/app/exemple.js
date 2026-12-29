/* renokito — project tracker: the example from the US Excel tracker (made-up project). Dates are offsets in days from today. */
(function () {
  'use strict';
  var GC = 'Example Remodeling LLC', EL = 'Example Electric Inc.', PL = 'Example Plumbing Co.', TI = 'Example Tile & Floor', EN = 'Example Environmental', OWN = 'Own purchases';
  var D = {
    entreprises: [
      [GC, 'General contractor', 'Mr. Brown', '(503) 555-0101', 'office@example-remodeling.com', 'CCB #000001', 'Yes'],
      [EL, 'Electrician', 'Ms. Lee', '(503) 555-0102', 'info@example-electric.com', 'EL #000002', 'Yes'],
      [PL, 'Plumber', 'Mr. Garcia', '(503) 555-0103', 'hello@example-plumbing.com', 'PL #000003', 'Yes'],
      [TI, 'Tile installer', 'Mr. Nguyen', '(503) 555-0104', 'tile@example.com', 'CCB #000004', 'No'],
      [EN, 'Lead & asbestos testing', 'Ms. Weber', '(503) 555-0105', 'lab@example.com', 'EPA #000005', 'Yes'],
      [OWN, 'Supplies', 'Mike and Julia', '', '', '', '']
    ],
    lots: [
      ['Site prep & protection', GC, 1600, 1500], ['Demolition & haul-away', GC, 5000, 5200], ['Framing & drywall', GC, 4400, 4200], ['Electrical', EL, 6000, 5600],
      ['Plumbing', PL, 13000, 12800], ['HVAC', PL, 2000, 1900], ['Tile & flooring', TI, 18000, 17800], ['Cabinets & carpentry', '', null, null],
      ['Painting', GC, 4800, 4600], ['Materials & fixtures', OWN, 6000, 5400], ['Permits & design fees', EN, 3000, 3000], ['Miscellaneous', '', 1200, null]
    ],
    taches: [
      ['Protect floors and stairs', 'Site prep & protection', GC, -37, -36, 'Done', 1],
      ['Demo existing bathroom', 'Demolition & haul-away', GC, -35, -29, 'Done', 1],
      ['Haul away debris', 'Demolition & haul-away', GC, -30, -28, 'Done', 1],
      ['Plumbing rough-in', 'Plumbing', PL, -28, -21, 'Done', 1],
      ['Electrical rough-in', 'Electrical', EL, -27, -22, 'Done', 1],
      ['Drywall patch and floor prep', 'Framing & drywall', GC, -20, -12, 'Done', 1],
      ['Shower waterproofing', 'Tile & flooring', TI, -9, -7, 'Done', 1],
      ['Bathroom tile install', 'Tile & flooring', TI, -6, 7, 'In progress', 0.6],
      ['Set plumbing fixtures', 'Plumbing', PL, 12, 15, 'Not started', 0],
      ['Install devices and light fixtures', 'Electrical', EL, 12, 14, 'Not started', 0],
      ['Sand and refinish hardwood floors', 'Tile & flooring', TI, 19, 30, 'Not started', 0],
      ['Paint bathroom and living room', 'Painting', GC, 33, 37, 'Not started', 0],
      ['Final cleanup', 'Miscellaneous', GC, 40, 41, 'Not started', 0],
      ['Final walkthrough', 'Miscellaneous', '', 43, 43, 'Not started', 0]
    ],
    paiements: [
      [-43, GC, 'Site prep & protection', 'Deposit', 'F-101', 'Site prep and protection', 1500, -29, -34, 'Yes'],
      [-29, EN, 'Permits & design fees', 'Final payment', 'A-12', 'Lead & asbestos testing', 2000, -14, -19, ''],
      [-24, GC, 'Demolition & haul-away', 'Progress payment', 'F-108', 'Demo and haul-away', 5200, -9, -12, 'Yes'],
      [-19, PL, 'Plumbing', 'Deposit', 'S-2231', '30% deposit', 3840, -9, -13, 'Yes'],
      [-16, EL, 'Electrical', 'Progress payment', 'E-554', 'Electrical rough-in', 2800, -2, -5, 'Yes'],
      [-12, OWN, 'Materials & fixtures', 'Final payment', '—', 'Faucets and light fixtures', 3700, -12, -12, ''],
      [-9, GC, 'Framing & drywall', 'Progress payment', 'F-115', 'Drywall patch and floor prep', 4200, 6, '', 'No'],
      [-8, PL, 'Plumbing', 'Change order', 'S-2240', 'Corroded water line replaced', 6400, -1, '', 'No'],
      [-6, TI, 'Tile & flooring', 'Deposit', 'C-77', '30% deposit', 5340, 1, 0, 'No']
    ],
    supplements: [
      [-22, 'Replace outdated electrical panel', 'Electrical', EL, 3000, 'Unforeseen', 'Approved', 'Yes', -21, 'Written price received by email'],
      [-13, 'Corroded water line behind the shower', 'Plumbing', PL, 6400, 'Unforeseen', 'Approved', 'Yes', -13, 'Photos in the project log'],
      [-5, 'Two extra outlets in the bathroom', 'Electrical', EL, 900, 'Owner request', 'Pending', 'No', '', 'Wait for written price'],
      [-2, 'Recessed niche in the shower', 'Tile & flooring', TI, 1800, 'Owner request', 'Rejected', 'No', '', '']
    ],
    carnet: [
      [-37, 'Mr. Brown, Mike', 'Protect floors and stairs', 'Dumpster in the driveway, not on the street', '', 'Photos of the house before work', 'Mike'],
      [-22, 'Ms. Lee, Julia', 'Electrical rough-in', 'OK to replace the electrical panel ($3,000)', 'Original panel outdated', 'Sign the change order', 'Julia'],
      [-13, 'Mr. Garcia, Mike', 'Plumbing rough-in', 'Replace the corroded water line ($6,400)', 'Found when the wall was opened', 'Before/after photos of the pipe', 'Mike'],
      [0, 'Mr. Nguyen, Julia', 'Bathroom tile install', 'Shower niche rejected (budget)', 'Grout darker than the sample?', 'Check the grout color code', 'Julia']
    ]
  };
  window.RKE = function () {
    var M = window.RKM, t = M.auj(), c = M.nouveau('us'), noms = { entreprises: {}, lots: {} };
    function j(n) { return n === '' ? '' : M.plus(t, n); }
    function objet(l, k) { var o = { id: M.id() }; k.forEach(function (x, i) { o[x] = l[i]; }); return o; }
    function lies(o) { if (o.ent) o.ent = noms.entreprises[o.ent] || ''; if (o.lot) o.lot = noms.lots[o.lot] || ''; ['date', 'debut', 'fin', 'echeance', 'paye', 'dateAccord'].forEach(function (k) { if (o[k] !== undefined) o[k] = j(o[k]); }); return o; }
    c.nom = 'Example: bathroom and floors remodel'; c.adresse = '123 Example Street, Portland, OR 97201'; c.mo = 'Mike and Julia Example';
    c.debut = j(-37); c.fin = j(44); c.budget = 76000; c.exemple = true;
    c.entreprises = D.entreprises.map(function (l) { var o = objet(l, ['nom', 'role', 'contact', 'tel', 'email', 'reg', 'assur']); noms.entreprises[o.nom] = o.id; return o; });
    c.lots = D.lots.map(function (l) { var o = objet(l, ['nom', 'ent', 'prevu', 'signe']); noms.lots[o.nom] = o.id; return lies(o); });
    c.taches = D.taches.map(function (l) { return lies(objet(l, ['nom', 'lot', 'ent', 'debut', 'fin', 'statut', 'avance'])); });
    c.paiements = D.paiements.map(function (l) { return lies(objet(l, ['date', 'ent', 'lot', 'type', 'num', 'desc', 'montant', 'echeance', 'paye', 'preuve'])); });
    c.supplements = D.supplements.map(function (l) { return lies(objet(l, ['date', 'desc', 'lot', 'ent', 'montant', 'raison', 'statut', 'accord', 'dateAccord', 'notes'])); });
    c.carnet = D.carnet.map(function (l, i) { var o = lies(objet(l, ['date', 'presents', 'travaux', 'decisions', 'problemes', 'action', 'qui'])); o.fait = i < 3 ? 'Yes' : 'No'; return o; });
    return M.nettoie(c);
  };
})();
