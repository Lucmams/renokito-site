<?php
/*
 * renokito — comparateur de devis (moteur).
 * Les devis sont envoyés à l'API Claude (Anthropic), puis supprimés du serveur.
 * Seul le résultat de l'analyse est gardé 30 jours, pour que le lien reste valable.
 *
 * Réglages dans le dossier de données (hors du site public) :
 *   anthropic.key           la clé API (saisie par le propriétaire, jamais dans le code)
 *   comparateur-modele.txt  (facultatif) nom du modèle à utiliser
 */

const RKC_MODEL_DEFAULT   = 'claude-sonnet-5-5';
const RKC_MAX_FILES       = 5;
const RKC_MAX_FILE_BYTES  = 15 * 1024 * 1024;   // par fichier, avant réduction des photos
const RKC_MAX_TOTAL_BYTES = 30 * 1024 * 1024;
const RKC_IMG_MAX_SIDE    = 2000;               // px, les photos sont réduites avant l'envoi
const RKC_KEEP_DAYS       = 30;                 // durée de conservation des résultats
const RKC_PER_EMAIL_30D   = 3;                  // analyses gratuites par adresse et par 30 jours
const RKC_PER_IP_DAY      = 6;
const RKC_GLOBAL_DAY      = 60;                 // plafond de coût : analyses par jour, tout le site

function rkc_dir(string $sub = ''): string {
    $base = rk_data_dir();
    if (!$base) throw new RuntimeException('data dir missing');
    $d = $base . '/comparateur' . ($sub !== '' ? '/' . $sub : '');
    if (!is_dir($d)) @mkdir($d, 0700, true);
    return $d;
}
function rkc_key(): string { $f = rk_data_dir() . '/anthropic.key'; return is_file($f) ? trim((string)file_get_contents($f)) : ''; }
function rkc_model(): string { $f = rk_data_dir() . '/comparateur-modele.txt'; $m = is_file($f) ? trim((string)file_get_contents($f)) : ''; return $m !== '' ? $m : RKC_MODEL_DEFAULT; }
function rkc_json($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function rkc_valid_id(string $id): bool { return (bool)preg_match('/^[a-f0-9]{16}$/', $id); }
function rkc_job_dir(string $id): string { return rkc_dir('jobs') . '/' . $id; }
function rkc_meta(string $id): ?array { $f = rkc_job_dir($id) . '/meta.json'; return is_file($f) ? json_decode((string)file_get_contents($f), true) : null; }
/* Écriture en deux temps (fichier temporaire puis renommage) : la page interroge l'état pendant l'analyse et ne doit jamais lire un fichier à moitié écrit. */
function rkc_save_meta(string $id, array $m): void {
    $f = rkc_job_dir($id) . '/meta.json'; $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (file_put_contents($tmp, json_encode($m, JSON_UNESCAPED_UNICODE)) !== false) rename($tmp, $f);
}
function rkc_check_token(array $m, string $t): bool { return isset($m['token']) && hash_equals($m['token'], $t); }

/* ---------- Journal et limites ---------- */
function rkc_log_path(): string { return rkc_dir() . '/journal.csv'; }
function rkc_log_rows(): array {
    $f = rkc_log_path(); $rows = [];
    if (is_file($f)) foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $i => $l) {
        if ($i === 0) continue;
        $p = explode(';', $l);
        if (count($p) >= 5) $rows[] = ['t' => strtotime($p[0]), 'email' => $p[1], 'ip' => $p[2], 'ed' => $p[3], 'n' => (int)$p[4], 'id' => $p[6] ?? ''];
    }
    return $rows;
}
function rkc_log_add(string $email, string $ip, string $ed, int $n, string $lettre, string $id = ''): void {
    $f = rkc_log_path(); $new = !is_file($f);
    if ($fh = fopen($f, 'a')) {
        flock($fh, LOCK_EX);
        if ($new) fwrite($fh, "date;email;ip;edition;nb_devis;conseils;analyse\n");
        fwrite($fh, date('Y-m-d H:i:s') . ';' . str_replace(';', '', $email) . ';' . hash('sha256', $ip . '|rk') . ';' . $ed . ';' . $n . ';' . $lettre . ';' . $id . "\n");
        flock($fh, LOCK_UN); fclose($fh);
    }
}
/* Analyses qui n'ont pas abouti : elles ne consomment pas la comparaison gratuite (les plafonds par jour et par adresse restent). */
function rkc_failed_add(string $id): void { file_put_contents(rkc_dir() . '/echecs.txt', $id . "\n", FILE_APPEND | LOCK_EX); }
function rkc_failed_ids(): array { $f = rkc_dir() . '/echecs.txt'; return is_file($f) ? array_flip(file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES)) : []; }
function rkc_limit_reason(string $email, string $ip): ?string {
    $now = time(); $iph = hash('sha256', $ip . '|rk'); $e = 0; $i = 0; $g = 0;
    foreach (rkc_log_rows() as $r) {
        if ($r['email'] === $email && $r['t'] > $now - 30 * 86400) $e++;
        if ($r['ip'] === $iph && $r['t'] > $now - 86400) $i++;
        if ($r['t'] > $now - 86400) $g++;
    }
    if ($g >= RKC_GLOBAL_DAY) return 'global';
    if ($e >= RKC_PER_EMAIL_30D) return 'email';
    if ($i >= RKC_PER_IP_DAY) return 'ip';
    return null;
}

/* ---------- Nettoyage : fichiers > 1 jour, résultats > 30 jours ---------- */
function rkc_cleanup(): void {
    foreach (glob(rkc_dir('jobs') . '/*', GLOB_ONLYDIR) ?: [] as $d) {
        $age = time() - (int)@filemtime($d . '/meta.json');
        foreach (glob($d . '/f*') ?: [] as $f) if ($age > 86400) @unlink($f);
        if ($age > RKC_KEEP_DAYS * 86400) { foreach (glob($d . '/*') ?: [] as $f) @unlink($f); @rmdir($d); }
    }
}

/* ---------- Réception des fichiers ---------- */
function rkc_sniff(string $path): ?string {
    $h = (string)@file_get_contents($path, false, null, 0, 16);
    if (strncmp($h, '%PDF', 4) === 0) return 'application/pdf';
    if (strncmp($h, "\xFF\xD8\xFF", 3) === 0) return 'image/jpeg';
    if (strncmp($h, "\x89PNG", 4) === 0) return 'image/png';
    if (substr($h, 0, 4) === 'RIFF' && substr($h, 8, 4) === 'WEBP') return 'image/webp';
    if (strncmp($h, "PK\x03\x04", 4) === 0) return 'application/zip';            // peut-être un document Word (.docx) : vérifié ensuite
    if (strncmp($h, "\xD0\xCF\x11\xE0", 4) === 0) return 'application/msword';   // ancien format .doc : non lu
    if (substr($h, 4, 4) === 'ftyp' && preg_match('/heic|heix|mif1|hevc/', substr($h, 8, 8))) return 'image/heic';
    return null;
}
/* Texte d'un devis Word (.docx), tableaux compris : une ligne de tableau devient « a | b | c ». null si ce n'est pas un .docx. */
function rkc_docx_text(string $path): ?string {
    if (!class_exists('ZipArchive')) return null;
    $z = new ZipArchive();
    if ($z->open($path) !== true) return null;
    $parts = [];
    for ($i = 0; $i < min($z->numFiles, 2000); $i++) {
        $s = $z->statIndex($i); $n = (string)($s['name'] ?? '');
        if (preg_match('#^word/(header|footer|document)\d*\.xml$#', $n, $k)) {
            if ($s['size'] > 10 * 1024 * 1024) { $z->close(); return null; }
            $parts[['header' => 0, 'document' => 1, 'footer' => 2][$k[1]] . $n] = (string)$z->getFromIndex($i);
        }
    }
    $z->close();
    if (!isset($parts['1word/document.xml'])) return null;
    ksort($parts);
    $out = [];
    foreach ($parts as $xml) {
        $d = new DOMDocument();
        if (!@$d->loadXML($xml, LIBXML_NONET | LIBXML_COMPACT)) return null;
        $t = trim(rkc_docx_node($d->documentElement));
        if ($t !== '' && !in_array($t, $out, true)) $out[] = $t;   // un même en-tête est souvent répété
    }
    $t = preg_replace(["/[ \t]+/u", "/ ?\n ?/u", "/\n{3,}/u"], [' ', "\n", "\n\n"], implode("\n\n", $out));
    return mb_substr(trim((string)$t), 0, 120000);
}
function rkc_docx_node(DOMNode $n): string {
    $r = '';
    foreach ($n->childNodes as $c) {
        switch ($c->localName) {
            case 't': $r .= $c->textContent; break;
            case 'tab': $r .= $c->parentNode->localName === 'r' ? "\t" : ''; break;
            case 'br': case 'cr': $r .= "\n"; break;
            case 'p': $r .= rkc_docx_node($c) . "\n"; break;
            case 'tr':
                $cells = [];
                foreach ($c->childNodes as $tc) if ($tc->localName === 'tc') $cells[] = trim((string)preg_replace('/\s*\n\s*/u', ' / ', trim(rkc_docx_node($tc))));
                $r .= implode(' | ', $cells) . "\n"; break;
            case 'Fallback': break;   // copie d'une zone de texte déjà lue
            default: if ($c->hasChildNodes()) $r .= rkc_docx_node($c);
        }
    }
    return $r;
}
/* Réduit une photo (max RKC_IMG_MAX_SIDE px) et la redresse selon l'EXIF ; renvoie [chemin, type]. */
function rkc_shrink_image(string $path, string $type): array {
    if (!function_exists('imagecreatefromstring')) return [$path, $type];
    $info = @getimagesize($path);
    if (!$info) return [$path, $type];
    [$w, $h] = $info;
    $big = max($w, $h) > RKC_IMG_MAX_SIDE || filesize($path) > 4 * 1024 * 1024;
    $orient = 1;
    if ($type === 'image/jpeg' && function_exists('exif_read_data')) { $ex = @exif_read_data($path); $orient = (int)($ex['Orientation'] ?? 1); }
    if (!$big && $orient === 1) return [$path, $type];
    $src = @imagecreatefromstring((string)file_get_contents($path));
    if (!$src) return [$path, $type];
    if ($orient === 3) $src = imagerotate($src, 180, 0);
    elseif ($orient === 6) $src = imagerotate($src, -90, 0);
    elseif ($orient === 8) $src = imagerotate($src, 90, 0);
    $w = imagesx($src); $h = imagesy($src);
    $r = min(1, RKC_IMG_MAX_SIDE / max($w, $h));
    $dst = imagecreatetruecolor((int)round($w * $r), (int)round($h * $r));
    imagecopyresampled($dst, $src, 0, 0, 0, 0, imagesx($dst), imagesy($dst), $w, $h);
    $out = $path . '.jpg';
    imagejpeg($dst, $out, 85);
    imagedestroy($src); imagedestroy($dst);
    @unlink($path);
    return [$out, 'image/jpeg'];
}

/* ---------- Contexte par pays ---------- */
function rkc_country(string $ed): array {
    $C = [
      'ch' => ['pays' => 'Suisse romande', 'devise' => 'CHF', 'langue' => 'français (Suisse)',
        'regles' => "- TVA suisse : 8,1 % (taux normal). Une entreprise sans numéro TVA (CHE-…) ne facture normalement pas la TVA : le signaler si un devis ajoute de la TVA sans numéro, ou n'indique rien.\n- La norme SIA 118 (conditions générales pour les travaux de construction) est l'usage : la signaler si elle est mentionnée ou absente. Garantie usuelle : 2 ans pour les défauts apparents (avis des défauts), 5 ans pour les défauts cachés.\n- Régie : travaux payés à l'heure, sans plafond. Toujours signaler une ligne en régie sans estimation d'heures ni plafond.\n- Acompte : jusqu'à environ 30 % est courant ; 50 % ou plus à la signature est élevé et doit être signalé.\n- Validité courte (moins d'un mois) : à signaler (pression pour signer vite).\n- Écrire les montants au format suisse : CHF 12'345.50."],
      'fr' => ['pays' => 'France', 'devise' => 'EUR', 'langue' => 'français (France)',
        'regles' => "- TVA : 10 % pour la rénovation d'un logement de plus de 2 ans, 5,5 % pour les travaux de rénovation énergétique, 20 % sinon. Signaler un taux qui ne correspond pas aux travaux. Un même devis peut avoir plusieurs taux : c'est normal, chaque ligne garde le sien.\n- « TVA non applicable, art. 293 B du CGI » : l'entreprise est en franchise de TVA, le prix HT est le prix à payer. Ce n'est pas une erreur, mais le signaler pour que la comparaison se fasse sur le prix payé.\n- Mentions obligatoires : numéro SIRET, assurance décennale (nom de l'assureur, zone couverte) pour le gros œuvre et l'étanchéité, date de validité, détail des prix. Signaler toute mention absente.\n- Acompte : au-delà de 30 % à la signature, c'est élevé.\n- Écrire les montants au format français : 12 345,50 €."],
    ];
    return $C[$ed] ?? $C['ch'];
}

/* ---------- Consignes et schéma pour l'IA ---------- */
function rkc_system_prompt(string $ed): string {
    $c = rkc_country($ed);
    return <<<TXT
Tu aides un particulier qui fait des travaux chez lui ({$c['pays']}) à comparer les devis qu'il a reçus pour un même projet. Tu raisonnes comme un architecte expérimenté qui relit des devis pour un ami : précis, concret, neutre.

Ta tâche :
1. Lire chaque devis en entier, ligne par ligne : désignation, quantité, unité, prix unitaire, total, TVA, conditions (acompte, délai, validité, garanties, norme, exclusions). Les devis peuvent être des PDF, des photos de travers ou le texte d'un document Word (cellules d'un tableau séparées par « | ») : lis avec soin.
2. Construire une grille commune de postes (par exemple « Démolition et évacuation », « Sanitaire : alimentations et écoulements », « Appareils sanitaires (fourniture) », « Carrelage murs », « Électricité », « Peinture », « Nettoyage »…) et ranger chaque ligne de chaque devis dans le bon poste, pour que les devis soient comparables poste par poste. Entre 6 et 15 postes. Un même poste doit avoir le même sens pour tous les devis.
3. Pour chaque devis et chaque poste, donner le montant HT lu (ou la somme des lignes concernées) et un statut :
   - "inclus" : le poste est chiffré dans ce devis ;
   - "inclus_ailleurs" : compris dans une autre ligne ou un forfait global (montant null, expliquer dans le détail) ;
   - "absent" : le poste n'apparaît pas du tout (oubli possible) ;
   - "exclu" : le devis dit explicitement que ce n'est pas compris ou que c'est à la charge du client ;
   - "flou" : présent mais impossible à chiffrer ou à vérifier (régie sans plafond, « env. », « selon besoin », quantité manquante…).
4. Repérer les alertes : oublis par rapport aux autres devis, exclusions qui faussent la comparaison, mots flous (env., forfait sans détail, régie, selon besoin, à convenir), conditions défavorables, incohérences de calcul, lignes mal lues.
5. Préparer, pour chaque entreprise, les questions précises à lui poser, et un e-mail court, poli et prêt à envoyer, signé « [Votre nom] ».
6. Rédiger une synthèse courte : qui est le moins cher sur le papier, et pourquoi ce chiffre peut tromper (postes exclus ou absents, régie). Ne désigne jamais « la meilleure entreprise » et ne recommande pas d'en choisir une : tu donnes les éléments, le client décide. N'invente aucun prix de marché ; tu peux dire qu'un poste exclu « coûtera en plus » sans chiffrer, ou citer une fourchette uniquement si elle se déduit des autres devis (en le disant).

Règles pour ce pays :
{$c['regles']}

Règles générales :
- Montants en nombres (pas de texte), hors taxes quand c'est possible. Si un devis ne distingue pas HT et TTC, l'indiquer dans les alertes.
- Si une ligne ou un chiffre est difficile à lire, mets-le dans "a_verifier" en indiquant où regarder (ex. « Devis 2, ligne 4 : quantité illisible »). Mieux vaut signaler un doute que deviner.
- Données personnelles : ne recopie jamais le nom, l'adresse, le téléphone ou l'e-mail du client. Les noms des entreprises peuvent être cités.
- Si un fichier n'est pas un devis de travaux, dis-le dans les alertes et ignore-le pour la comparaison.
- Écris en {$c['langue']}, avec des phrases courtes et simples, sans jargon (ou en l'expliquant). Pas de majuscules d'emphase, pas d'emoji.
- Réponds uniquement en appelant l'outil rendre_comparaison, une seule fois, avec la comparaison complète. N'écris aucun texte en dehors de cet appel.
TXT;
}

function rkc_schema(): array {
    $s = fn($d = null) => $d ? ['type' => 'string', 'description' => $d] : ['type' => 'string'];
    $num = fn($d) => ['type' => ['number', 'null'], 'description' => $d];
    return [
      'type' => 'object',
      'required' => ['projet', 'devis', 'postes', 'alertes', 'questions', 'synthese', 'a_verifier'],
      'properties' => [
        'projet' => ['type' => 'object', 'required' => ['titre', 'resume'], 'properties' => [
            'titre' => $s('Ex. « Rénovation de salle de bain (6 m²) »'),
            'resume' => $s('1 phrase : ce que couvrent les devis')]],
        'devis' => ['type' => 'array', 'items' => ['type' => 'object',
            'required' => ['ref', 'entreprise', 'total_ht', 'tva_pct', 'total_ttc', 'lecture'],
            'properties' => [
              'ref' => $s('D1, D2… dans l\'ordre des fichiers'),
              'entreprise' => $s(), 'date' => $s(), 'validite' => $s(),
              'total_ht' => $num('Total hors taxes lu sur le devis'),
              'tva_pct' => $num('Taux de TVA en %, seulement si un seul taux s\'applique à tout le devis ; sinon null'),
              'tva_note' => $s('Si plusieurs taux : « 10 % et 20 % ». Si pas de TVA : « non applicable ». Sinon vide'),
              'total_ttc' => $num('Total TTC lu sur le devis'),
              'acompte' => $s('Conditions de paiement, en bref'),
              'delai' => $s(), 'garantie' => $s(), 'norme' => $s('Ex. SIA 118, ou vide'),
              'assurance' => $s('France : assurance décennale lue sur le devis (nom de l\'assureur), ou « non indiquée ». Suisse : vide'),
              'lecture' => ['type' => 'string', 'enum' => ['bonne', 'moyenne', 'difficile']]]]],
        'postes' => ['type' => 'array', 'items' => ['type' => 'object', 'required' => ['poste', 'valeurs'],
            'properties' => [
              'poste' => $s(),
              'valeurs' => ['type' => 'array', 'items' => ['type' => 'object', 'required' => ['ref', 'statut'],
                  'properties' => [
                    'ref' => $s(),
                    'montant' => $num('Montant HT de ce poste dans ce devis'),
                    'statut' => ['type' => 'string', 'enum' => ['inclus', 'inclus_ailleurs', 'absent', 'exclu', 'flou']],
                    'detail' => $s('Très court : ce qui est compris, ou pourquoi c\'est flou')]]],
              'remarque' => $s('Facultatif : ce qui rend ce poste difficile à comparer')]]],
        'alertes' => ['type' => 'array', 'items' => ['type' => 'object', 'required' => ['ref', 'type', 'gravite', 'titre', 'explication'],
            'properties' => [
              'ref' => $s('D1, D2… ou « tous »'),
              'type' => ['type' => 'string', 'enum' => ['oubli', 'exclusion', 'flou', 'condition', 'calcul', 'lecture']],
              'gravite' => ['type' => 'string', 'enum' => ['haute', 'moyenne', 'basse']],
              'titre' => $s('5 à 10 mots'),
              'explication' => $s('1 à 2 phrases, avec la citation exacte du devis entre guillemets si utile')]]],
        'questions' => ['type' => 'array', 'items' => ['type' => 'object', 'required' => ['ref', 'entreprise', 'questions', 'email'],
            'properties' => [
              'ref' => $s(), 'entreprise' => $s(),
              'questions' => ['type' => 'array', 'items' => $s()],
              'email' => $s('E-mail prêt à envoyer, avec une ligne d\'objet au début : « Objet : … »')]]],
        'synthese' => ['type' => 'object', 'required' => ['texte', 'moins_cher_papier', 'points_cles'], 'properties' => [
            'texte' => $s('3 à 5 phrases'),
            'moins_cher_papier' => $s('ref du devis le moins cher sur le papier'),
            'points_cles' => ['type' => 'array', 'items' => $s(), 'description' => '3 à 5 points à retenir']]],
        'a_verifier' => ['type' => 'array', 'items' => ['type' => 'object', 'required' => ['ref', 'detail'],
            'properties' => ['ref' => $s(), 'detail' => $s()]]],
      ],
    ];
}

/* ---------- Appel de l'API ---------- */
function rkc_call_api(array $meta, string $dir): array {
    $key = rkc_key();
    if ($key === '') return ['ok' => false, 'err' => 'nokey'];
    $content = [];
    foreach ($meta['files'] as $i => $f) {
        $raw = (string)file_get_contents($dir . '/' . $f['stored']);
        $content[] = ['type' => 'text', 'text' => 'Fichier ' . ($i + 1) . ' (D' . ($i + 1) . ') : ' . $f['name']];
        if ($f['type'] === 'text/plain') {
            $content[] = ['type' => 'document', 'source' => ['type' => 'text', 'media_type' => 'text/plain', 'data' => $raw]];
            continue;
        }
        $data = base64_encode($raw);
        if ($f['type'] === 'application/pdf')
            $content[] = ['type' => 'document', 'source' => ['type' => 'base64', 'media_type' => 'application/pdf', 'data' => $data]];
        else
            $content[] = ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $f['type'], 'data' => $data]];
    }
    $projet = trim((string)($meta['projet'] ?? ''));
    $content[] = ['type' => 'text', 'text' =>
        "Voici " . count($meta['files']) . " devis pour un même projet.\n" .
        ($projet !== '' ? "Description du projet par le client : « " . $projet . " »\n" : '') .
        "Compare-les et réponds avec l'outil rendre_comparaison."];
    $body = [
        'model' => rkc_model(),
        'max_tokens' => 24000,   // réflexion du modèle comprise
        'system' => rkc_system_prompt($meta['ed']),
        'tools' => [['name' => 'rendre_comparaison', 'description' => 'Renvoie la comparaison structurée des devis.', 'input_schema' => rkc_schema()]],
        // Les modèles récents refusent (erreur 400) un outil imposé : on le demande dans les consignes, puis on vérifie la réponse.
        'tool_choice' => ['type' => 'auto', 'disable_parallel_tool_use' => true],
        'messages' => [['role' => 'user', 'content' => $content]],
    ];
    if (preg_match('/^claude-(sonnet|opus|haiku|fable)-(5|4-[6-9])/', $body['model'])) $body['output_config'] = ['effort' => 'medium'];
    $payload = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $last = ['ok' => false, 'err' => 'api']; $t0 = time();
    for ($try = 0; $try < 3; $try++) {
        if ($try > 0) sleep(4 * $try);
        $ch = curl_init(getenv('RKC_API_URL') ?: 'https://api.anthropic.com/v1/messages');
        curl_setopt_array($ch, [
            CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 280, CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-api-key: ' . $key, 'anthropic-version: 2023-06-01'],
        ]);
        $raw = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $cerr = curl_error($ch);
        curl_close($ch);
        if ($raw === false) { $last = ['ok' => false, 'err' => 'reseau', 'detail' => $cerr]; continue; }
        $res = json_decode($raw, true);
        if ($code === 429 || $code >= 500) { $last = ['ok' => false, 'err' => 'surcharge', 'detail' => $code]; continue; }
        if ($code !== 200) return ['ok' => false, 'err' => rkc_api_err($code, (string)($res['error']['message'] ?? '')), 'detail' => $code . ' ' . substr((string)($res['error']['message'] ?? $raw), 0, 300)];
        $stop = (string)($res['stop_reason'] ?? '');
        if ($stop === 'tool_use') foreach ($res['content'] ?? [] as $blk)
            if (($blk['type'] ?? '') === 'tool_use' && ($blk['name'] ?? '') === 'rendre_comparaison' && rkc_result_ok($blk['input'] ?? null))
                return ['ok' => true, 'data' => $blk['input'], 'usage' => $res['usage'] ?? null, 'stop' => $stop];
        // Réponse incomplète ou sans tableau : un seul nouvel essai, et seulement s'il reste du temps.
        $last = ['ok' => false, 'err' => 'format', 'detail' => $stop];
        if ($stop === 'refusal' || $stop === 'max_tokens' || $try > 0 || time() - $t0 > 60) return $last;
    }
    return $last;
}
/* Nature d'un refus de l'API : clé, crédit épuisé, ou demande invalide. */
function rkc_api_err(int $code, string $msg): string {
    if ($code === 401 || $code === 403) return 'cle';
    if ($code === 402 || stripos($msg, 'credit balance') !== false) return 'credit';
    return 'api';
}
/* La réponse contient-elle tout ce que la page affiche ? */
function rkc_result_ok($d): bool {
    if (!is_array($d)) return false;
    foreach (['projet', 'devis', 'postes', 'alertes', 'questions', 'synthese', 'a_verifier'] as $k) if (!isset($d[$k]) || !is_array($d[$k])) return false;
    if (!$d['devis'] || !$d['postes']) return false;
    foreach ($d['devis'] as $x) if (!is_array($x) || empty($x['ref'])) return false;
    foreach ($d['postes'] as $x) if (!is_array($x) || !is_array($x['valeurs'] ?? null)) return false;
    return true;
}

/* ---------- Contrôles faits par le serveur (pas par l'IA) ---------- */
function rkc_checks(array $d, string $ed = 'ch'): array {
    $n2 = fn($x) => $ed === 'fr' ? number_format($x, 2, ',', ' ') . ' €' : number_format($x, 2, '.', "'");
    foreach ($d['devis'] ?? [] as $dv) {
        $ht = $dv['total_ht'] ?? null; $tva = $dv['tva_pct'] ?? null; $ttc = $dv['total_ttc'] ?? null;
        if (is_numeric($ht) && is_numeric($tva) && is_numeric($ttc) && $ht > 0) {
            $calc = $ht * (1 + $tva / 100);
            if (abs($calc - $ttc) > max(2, 0.005 * $ttc))
                $d['alertes'][] = ['ref' => $dv['ref'], 'type' => 'calcul', 'gravite' => 'moyenne', 'titre' => 'Le total TTC ne correspond pas',
                    'explication' => 'Total HT + TVA donne ' . $n2($calc) . ', mais le devis indique ' . $n2($ttc) . '. À faire vérifier, ou c\'est une erreur de lecture.', 'source' => 'calcul'];
        }
        $sum = 0; $n = 0;
        foreach ($d['postes'] ?? [] as $p) foreach ($p['valeurs'] ?? [] as $v)
            if (($v['ref'] ?? '') === $dv['ref'] && is_numeric($v['montant'] ?? null)) { $sum += $v['montant']; $n++; }
        if ($n && is_numeric($ht) && $ht > 0 && abs($sum - $ht) > max(5, 0.02 * $ht))
            $d['a_verifier'][] = ['ref' => $dv['ref'], 'detail' => 'La somme des postes de la grille (' . $n2($sum) . ') ne retombe pas sur le total HT (' . $n2($ht) . ') : une ligne a peut-être été mal rangée ou mal lue.'];
    }
    return $d;
}

/* ---------- Exécution d'une analyse ---------- */
function rkc_run(string $id): array {
    $dir = rkc_job_dir($id);
    $lock = fopen($dir . '/run.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return rkc_meta($id) ?? [];
    $m = rkc_meta($id);
    if (!$m || $m['status'] !== 'queued') { flock($lock, LOCK_UN); return $m ?? []; }
    $m['status'] = 'running'; $m['started'] = time(); rkc_save_meta($id, $m);
    $r = rkc_call_api($m, $dir);
    foreach ($m['files'] as $f) @unlink($dir . '/' . $f['stored']);   // les devis ne sont jamais gardés
    if ($r['ok']) {
        $data = rkc_checks($r['data'], $m['ed']);
        $data['_fichiers'] = array_map(fn($f) => $f['name'], $m['files']);
        $data['_date'] = date('c');
        file_put_contents($dir . '/result.json', json_encode($data, JSON_UNESCAPED_UNICODE), LOCK_EX);
        $m['status'] = 'done';
        $m['usage'] = $r['usage'];
    } else {
        $m['status'] = 'error'; $m['err'] = $r['err']; $m['detail'] = $r['detail'] ?? '';
        rkc_failed_add($id);
    }
    $m['ended'] = time();
    rkc_save_meta($id, $m);
    flock($lock, LOCK_UN);
    if ($m['status'] === 'done' && !empty($m['email'])) rkc_mail_result($m, $id);
    return $m;
}

function rkc_result_url(array $m, string $id): string {
    return 'https://renokito.com/' . $m['ed'] . '/comparateur.html#r=' . $id . '.' . $m['token'];
}
function rkc_mail_result(array $m, string $id): void {
    $url = rkc_result_url($m, $id);
    $subject = 'Votre comparaison de devis est prête';
    $body = "Bonjour,\n\nLa comparaison de vos " . count($m['files']) . " devis est prête :\n" . $url .
        "\n\nLe lien reste valable " . RKC_KEEP_DAYS . " jours. Vos fichiers ont déjà été supprimés de nos serveurs ; seul le résultat est gardé, puis effacé.\n\n" .
        "Rappel : c'est une aide à la lecture. Avant de signer, vérifiez les points signalés directement sur les devis.\n\nrenokito\nhttps://renokito.com/" . $m['ed'] . "/\n";
    $headers = "From: renokito <" . RK_CONTACT_EMAIL . ">\r\nReply-To: " . RK_CONTACT_EMAIL . "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit";
    @mail($m['email'], '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f' . RK_CONTACT_EMAIL);
}
