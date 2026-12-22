<?php
/*
 * renokito — vérification des achats Stripe et livraison des fichiers.
 *
 * La clé Stripe n'est jamais dans le site : elle est lue dans un fichier
 * hors de public_html, que le propriétaire crée lui-même :
 *   /home/<utilisateur>/renokito/config.php
 *   <?php return ['stripe_key' => 'rk_live_...'];
 * Clé restreinte conseillée : « Checkout Sessions : lecture » uniquement.
 */

date_default_timezone_set('Europe/Zurich');

const RK_MAX_DOWNLOADS = 20;          // téléchargements par fichier et par achat
const RK_CACHE_TTL     = 86400 * 30;  // un achat vérifié reste en cache 30 jours

/* Fichiers livrés, par édition puis par produit. Chemins relatifs à _prive/produits/. */
function rk_catalog(): array {
    $guide_ch = ['guide' => ['ch/Guide-3-devis_Suisse.pdf', 'Guide « J’ai reçu 3 devis » (PDF)']];
    $kit_ch = [
        'kit-vierge'  => ['ch/Kit-suivi-chantier_Suisse_vierge.xlsx', 'Kit de suivi de chantier – version vierge (Excel)'],
        'kit-exemple' => ['ch/Kit-suivi-chantier_Suisse_exemple.xlsx', 'Kit de suivi de chantier – exemple rempli (Excel)'],
        'kit-mode'    => ['ch/Guide-utilisation_Kit-suivi-chantier.pdf', 'Guide d’utilisation du kit (PDF)'],
    ];
    $guide_fr = ['guide' => ['fr/Guide-3-devis_France.pdf', 'Guide « J’ai reçu 3 devis » – édition France (PDF)']];
    $kit_fr = [
        'kit-vierge'  => ['fr/Kit-suivi-chantier_France_vierge.xlsx', 'Kit de suivi de chantier – version vierge (Excel)'],
        'kit-exemple' => ['fr/Kit-suivi-chantier_France_exemple.xlsx', 'Kit de suivi de chantier – exemple rempli (Excel)'],
        'kit-mode'    => ['fr/Guide-utilisation_Kit-suivi-chantier.pdf', 'Guide d’utilisation du kit (PDF)'],
    ];
    $guide_us = ['guide' => ['us/Guide-3-quotes_USA.pdf', '“I Got 3 Quotes” guide (PDF)']];
    $kit_us = [
        'kit-vierge'  => ['us/Renovation-Tracker_USA_blank.xlsx', 'Renovation Project Tracker – blank workbook (Excel)'],
        'kit-exemple' => ['us/Renovation-Tracker_USA_example.xlsx', 'Renovation Project Tracker – filled-in example (Excel)'],
        'kit-mode'    => ['us/User-Guide_Renovation-Project-Tracker_USA.pdf', 'Tracker user guide (PDF)'],
    ];
    return [
        'ch' => [
            'guide' => ['nom' => 'Guide « J’ai reçu 3 devis »', 'fichiers' => $guide_ch],
            'kit'   => ['nom' => 'Kit de suivi de chantier', 'fichiers' => $kit_ch],
            'pack'  => ['nom' => 'Pack rénovation (guide + kit)', 'fichiers' => $guide_ch + $kit_ch],
        ],
        'fr' => [
            'guide' => ['nom' => 'Guide « J’ai reçu 3 devis »', 'fichiers' => $guide_fr],
            'kit'   => ['nom' => 'Kit de suivi de chantier', 'fichiers' => $kit_fr],
            'pack'  => ['nom' => 'Pack rénovation (guide + kit)', 'fichiers' => $guide_fr + $kit_fr],
        ],
        'us' => [
            'guide' => ['nom' => '“I Got 3 Quotes” guide', 'fichiers' => $guide_us],
            'kit'   => ['nom' => 'Renovation Project Tracker', 'fichiers' => $kit_us],
            'pack'  => ['nom' => 'Renovation Bundle (guide + tracker)', 'fichiers' => $guide_us + $kit_us],
        ],
    ];
}

/* Édition du script appelant, d'après son dossier (/ch/, /fr/, /us/). */
function rk_edition(): string {
    $d = basename(dirname($_SERVER['SCRIPT_FILENAME'] ?? ''));
    return in_array($d, ['ch', 'fr', 'us'], true) ? $d : 'ch';
}

/* Texte selon la langue de l'édition : français (ch, fr) ou anglais (us). */
function rk_t(string $fr, string $en): string {
    return rk_edition() === 'us' ? $en : $fr;
}

function rk_home(): string {
    $home = getenv('HOME');
    if ($home && is_dir($home)) return rtrim($home, '/');
    // /home/<user>/domains/<domaine>/public_html -> /home/<user>
    return dirname(rtrim($_SERVER['DOCUMENT_ROOT'] ?? __DIR__, '/'), 3);
}

function rk_config(): ?array {
    $file = rk_home() . '/renokito/config.php';
    if (!is_file($file)) return null;
    $cfg = include $file;
    return (is_array($cfg) && !empty($cfg['stripe_key'])) ? $cfg : null;
}

function rk_data_dir(): ?string {
    $dir = rk_home() . '/renokito/data';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    return is_dir($dir) && is_writable($dir) ? $dir : null;
}

function rk_valid_session_id($id): bool {
    return is_string($id) && preg_match('/^cs_(live|test)_[A-Za-z0-9]{10,250}$/', $id) === 1;
}

/* Appelle Stripe ; renvoie la session décodée ou null. */
function rk_fetch_session(string $id, string $key): ?array {
    $ch = curl_init('https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($id));
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => ['Authorization: Bearer ' . $key],
        CURLOPT_TIMEOUT        => 15,
    ]);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    if ($code !== 200 || !$body) return null;
    $data = json_decode($body, true);
    return is_array($data) ? $data : null;
}

/*
 * Vérifie un achat. Renvoie ['ok' => true, 'edition', 'produit', 'email']
 * ou ['ok' => false, 'raison' => 'config'|'id'|'stripe'|'impaye'|'produit'].
 */
function rk_verify(string $id): array {
    if (!rk_valid_session_id($id)) return ['ok' => false, 'raison' => 'id'];
    $data_dir = rk_data_dir();
    $cache = $data_dir ? $data_dir . '/s_' . hash('sha256', $id) . '.json' : null;
    if ($cache && is_file($cache) && filemtime($cache) > time() - RK_CACHE_TTL) {
        $c = json_decode((string)file_get_contents($cache), true);
        if (!empty($c['ok'])) return $c;
    }
    // Limite les vérifications auprès de Stripe par adresse IP (liens inventés, robots).
    if (!rk_rate_ok('verify', 30, 600)) return ['ok' => false, 'raison' => 'limite'];
    $cfg = rk_config();
    if (!$cfg) return ['ok' => false, 'raison' => 'config'];
    $s = rk_fetch_session($id, $cfg['stripe_key']);
    if (!$s) return ['ok' => false, 'raison' => 'stripe'];
    $paid = ($s['status'] ?? '') === 'complete'
         && in_array($s['payment_status'] ?? '', ['paid', 'no_payment_required'], true);
    if (!$paid) return ['ok' => false, 'raison' => 'impaye'];
    $edition = $s['metadata']['edition'] ?? '';
    $produit = $s['metadata']['produit'] ?? '';
    $cat = rk_catalog();
    if (!isset($cat[$edition][$produit])) return ['ok' => false, 'raison' => 'produit'];
    $res = ['ok' => true, 'edition' => $edition, 'produit' => $produit,
            'email' => $s['customer_details']['email'] ?? ''];
    if ($cache) @file_put_contents($cache, json_encode($res), LOCK_EX);
    return $res;
}

/* Compte les téléchargements ; false si la limite est atteinte. */
function rk_count_download(string $id, string $f): bool {
    $dir = rk_data_dir();
    if (!$dir) return true;
    $file = $dir . '/d_' . hash('sha256', $id . '|' . $f) . '.txt';
    $n = is_file($file) ? (int)file_get_contents($file) : 0;
    if ($n >= RK_MAX_DOWNLOADS) return false;
    @file_put_contents($file, (string)($n + 1), LOCK_EX);
    return true;
}

function rk_products_dir(): string {
    return dirname(__FILE__) . '/produits/';
}

function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

/* ---------- Formulaires (contact, lettre d'information) ---------- */

const RK_CONTACT_EMAIL = 'contact@renokito.com';

function rk_json(bool $ok, int $code = 200, array $extra = []) {
    http_response_code($ok ? 200 : $code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['ok' => $ok] + $extra);
    exit;
}

/* Ajoute une adresse à la lettre d'information (consentement donné). Renvoie false si déjà inscrite. */
function rk_newsletter_add(string $email_lc, string $source): bool {
    $dir = rk_data_dir();
    if (!$dir) return false;
    $file = $dir . '/newsletter.csv';
    if (is_file($file) && stripos((string)file_get_contents($file), ';' . rk_csv_safe($email_lc) . ';') !== false) return false;
    $new = !is_file($file);
    $fh = fopen($file, 'a');
    if (!$fh) return false;
    flock($fh, LOCK_EX);
    if ($new) fwrite($fh, "date;email;consentement;source\n");
    fwrite($fh, date('Y-m-d H:i') . ';' . rk_csv_safe($email_lc) . ';oui;' . $source . "\n");
    flock($fh, LOCK_UN);
    fclose($fh);
    return true;
}

/* Limite le nombre d'envois par adresse IP sur une fenêtre de temps. */
function rk_rate_ok(string $bucket, int $max, int $window): bool {
    $dir = rk_data_dir();
    if (!$dir) return true;
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0';
    $file = $dir . '/r_' . $bucket . '_' . hash('sha256', $ip . '|' . $bucket) . '.json';
    $now = time();
    $hits = is_file($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
    $hits = array_values(array_filter($hits, function ($t) use ($now, $window) { return $t > $now - $window; }));
    if (count($hits) >= $max) return false;
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits), LOCK_EX);
    return true;
}

/* Empêche une valeur d'être interprétée comme une formule à l'ouverture du CSV dans Excel. */
function rk_csv_safe(string $s): string {
    return preg_match('/^[=+\-@]/', $s) ? "'" . $s : $s;
}

function rk_clean_line(string $s, int $max): string {
    $s = trim(preg_replace('/[\r\n\t]+/', ' ', $s));
    return mb_substr($s, 0, $max);
}

function rk_post_guard() {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') rk_json(false, 405);
    // Champ piège : rempli uniquement par les robots. On répond « ok » sans rien faire.
    if (!empty($_POST['site_web'])) rk_json(true);
}
