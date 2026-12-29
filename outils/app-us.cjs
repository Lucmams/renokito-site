/* Fabrique us/app/ (version anglaise du suivi de chantier) à partir de app/.
     node outils/app-us.cjs            écrit us/app/modele.js, excel.js, app.js et sw.js
     node outils/app-us.cjs --verifie  dit seulement si ces fichiers sont à jour
   Les 4 fichiers générés ne se modifient jamais à la main. Restent écrits à la main dans us/app/ :
   index.html, exemple.js, messages.js, manifest.webmanifest.
   Le script s'arrête si un texte français de app/ n'a pas de traduction dans outils/app-us-textes.cjs.
   Les valeurs enregistrées sont anglaises aussi (« Paid », « Done ») : ce sont celles du kit Excel États-Unis. */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const { BLOCS, ENTIERS, PHRASES, PAR_FICHIER } = require('./app-us-textes.cjs');

/* Chaînes entre guillemets d'un fichier JS, sans les commentaires ni les expressions régulières. */
function chaines(s) {
  const out = []; let i = 0, prec = '';
  while (i < s.length) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; continue; }
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (s[j] !== c) j += s[j] === '\\' ? 2 : 1; out.push([i + 1, j, c]); i = j + 1; prec = 'x'; continue; }
    if (c === '/' && (/[(,=:\[!&|?{};]/.test(prec) || /\breturn\s*$/.test(s.slice(Math.max(0, i - 12), i)))) {
      let j = i + 1, cl = false;
      while (s[j] !== '/' || cl) { if (s[j] === '\\') j++; else if (s[j] === '[') cl = true; else if (s[j] === ']') cl = false; j++; }
      i = j + 1; prec = 'x'; continue;
    }
    if (!/\s/.test(c)) prec = c;
    i++;
  }
  return out;
}
const echappe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FRANCAIS = /[àâçèéêëîïôùûœÀÇÈÉÊÎÔŒ«»]|(?:^|[\s>(])(?:le|la|les|des|du|de|une?|est|pas|avec|pour|sur|dont|vos|votre|avant|sans|jours?|par|et|ou|au|aux|dans|cette?|entreprises?|chantier|lots?|factures?|réserve|suivi|prix|devis|note[rz]|ajouter)(?=[\s<.,:;)?!]|$)/i;

let faux = 0;
const utilises = new Set(), verifie = process.argv.includes('--verifie');
for (const f of ['modele.js', 'excel.js', 'app.js', 'sw.js']) {
  let s = fs.readFileSync(path.join(R, 'app', f), 'utf8');
  for (const [de, vers] of BLOCS[f] || []) {
    if (s.split(de).length !== 2) { console.error(`${f} : ce passage doit exister une seule fois :\n  ${de.slice(0, 160)}`); faux++; continue; }
    s = s.split(de).join('\u0001' + vers + '\u0002');
  }
  const entiers = { ...ENTIERS, ...(PAR_FICHIER[f] || {}) }, phrases = { ...PHRASES, ...(PAR_FICHIER[f] || {}) };
  const cles = Object.keys(phrases).sort((a, b) => b.length - a.length), re = new RegExp('(?<![\\p{L}\\p{N}_-])(?:' + cles.map(echappe).join('|') + ')(?![\\p{L}\\p{N}_])', 'gu');
  /* Un passage déjà remplacé par BLOCS est en anglais : on n'y touche plus. */
  const morceaux = s.split(/(\u0001[^\u0002]*\u0002)/), plat = morceaux.map((m) => m.replace(/[\u0001\u0002]/g, '')).join('');
  const gardes = []; let pos = 0;
  morceaux.forEach((m) => { const n = m.replace(/[\u0001\u0002]/g, '').length; if (m[0] === '\u0001') gardes.push([pos, pos + n]); pos += n; });
  let out = '', der = 0;
  for (const [a, b, q] of chaines(plat)) {
    if (gardes.some((g) => a >= g[0] && b <= g[1])) continue;
    const v = plat.slice(a, b); let t;
    if (Object.prototype.hasOwnProperty.call(entiers, v)) { t = entiers[v]; utilises.add(v); }
    else if (/^[a-z][\w.:-]*$/.test(v) || v === 'use strict') t = v;
    /* Les attributs HTML (data-edite="lots:…", class="…") ne sont pas du texte, sauf ceux qui se lisent. */
    else t = v.split(/((?<![\w-])(?!aria-label=|placeholder=|alt=)[a-z][\w-]*="[^"]*"?)/).map((m, i) => i % 2 ? m : m.replace(re, (x) => { utilises.add(x); return phrases[x]; })).join('');
    t = t.replace(new RegExp('(?<!\\\\)' + q, 'g'), '\\' + q);
    if (!/^[a-z][\w.:-]*$/.test(v) && FRANCAIS.test(t.replace(/<[^>]*>/g, (x) => ' ' + (x.match(/(?:label|placeholder)="[^"]*/) || [''])[0].replace(/.*"/, '') + ' ').replace(/ (?:id|name|for|class|data-[\w-]+|aria-describedby|aria-labelledby)="[^"]*"?/g, ' '))) { console.error(`${f} : pas de traduction pour « ${v} »${t !== v ? ' → « ' + t + ' »' : ''}`); faux++; }
    out += plat.slice(der, a) + t; der = b;
  }
  out += plat.slice(der);
  out = '/* FICHIER GÉNÉRÉ par outils/app-us.cjs à partir de app/' + f + ' : ne pas modifier ici. */\n' + out;
  const dest = path.join(R, 'us/app', f);
  if (verifie) { if (!fs.existsSync(dest) || fs.readFileSync(dest, 'utf8') !== out) { console.error('us/app/' + f + ' n’est pas à jour.'); faux++; } }
  else if (!faux) fs.writeFileSync(dest, out);
}
Object.keys({ ...ENTIERS, ...PHRASES }).filter((k) => !utilises.has(k)).forEach((k) => console.warn('traduction inutilisée : ' + k));
if (faux) { console.error(faux + ' problème(s).'); process.exit(1); }
console.log(verifie ? 'us/app/ est à jour.' : 'us/app/ écrit.');
