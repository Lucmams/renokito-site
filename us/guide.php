<?php
/*
 * renokito — guide « J'ai reçu 3 devis » gratuit, contre une adresse e-mail.
 *   POST email (+ news=oui facultatif) : enregistre la demande, envoie le lien par e-mail, renvoie {ok, url}.
 *   GET  ?t=<jeton>                    : sert le PDF de l'édition (20 téléchargements par jeton).
 */
require __DIR__ . '/../_prive/rk-lib.php';

const RK_GUIDE_MAX = 20;

function rk_guide_file(string $ed): ?string {
    $f = rk_catalog()[$ed]['guide']['fichiers']['guide'][0] ?? null;
    return $f ? rk_products_dir() . $f : null;
}

/* ---------- téléchargement ---------- */
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $t = (string)($_GET['t'] ?? '');
    $dir = rk_data_dir();
    $tok = ($dir && preg_match('/^[a-f0-9]{32}$/', $t)) ? $dir . '/g_' . $t . '.json' : null;
    $info = ($tok && is_file($tok)) ? json_decode((string)file_get_contents($tok), true) : null;
    if (!is_array($info) || !rk_rate_ok('guide-dl', 60, 3600)) {
        http_response_code(404);
        header('Content-Type: text/html; charset=utf-8');
        header('X-Robots-Tag: noindex');
        $g = rk_edition() === 'us' ? 'guide-3-quotes.html#gratuit' : 'guide-3-devis.html#gratuit';
        echo '<!doctype html><meta charset="utf-8"><title>' . rk_t('Guide', 'Guide') . '</title>'
           . '<p style="font:16px/1.5 sans-serif;max-width:36rem;margin:3rem auto;padding:0 16px">'
           . h(rk_t('Ce lien n’est pas valable. Demandez à nouveau le guide gratuit : il arrive tout de suite.', 'This link isn’t valid. Request the free guide again: it arrives right away.'))
           . '<br><br><a href="' . $g . '">' . h(rk_t('Recevoir le guide gratuit', 'Get the free guide')) . '</a></p>';
        exit;
    }
    $ed = in_array($info['e'] ?? '', ['ch', 'fr', 'us'], true) ? $info['e'] : rk_edition();
    $path = rk_guide_file($ed);
    if (!$path || !is_file($path)) { http_response_code(500); exit('Fichier indisponible.'); }
    if ((int)($info['n'] ?? 0) >= RK_GUIDE_MAX) {
        http_response_code(429);
        header('Content-Type: text/plain; charset=utf-8');
        exit(rk_t('Ce lien a déjà servi de nombreuses fois. Demandez à nouveau le guide sur le site.', 'This link has been used many times. Request the guide again on the site.'));
    }
    $info['n'] = (int)($info['n'] ?? 0) + 1;
    @file_put_contents($tok, json_encode($info), LOCK_EX);
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="' . basename($path) . '"');
    header('Content-Length: ' . filesize($path));
    header('Cache-Control: private, no-store');
    header('X-Robots-Tag: noindex');
    readfile($path);
    exit;
}

/* ---------- demande du guide ---------- */
rk_post_guard();
$email = rk_clean_line((string)($_POST['email'] ?? ''), 200);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) rk_json(false, 422);
if (!rk_rate_ok('guide', 6, 3600)) rk_json(false, 429);
$dir = rk_data_dir();
if (!$dir) rk_json(false, 500);

$ed = rk_edition();
$email_lc = mb_strtolower($email);
$news = ($_POST['news'] ?? '') === 'oui';
$token = bin2hex(random_bytes(16));
@file_put_contents($dir . '/g_' . $token . '.json', json_encode(['e' => $ed, 'm' => $email_lc, 't' => time(), 'n' => 0]), LOCK_EX);

// Liste des demandes (pour le suivi), et lettre d'information seulement si la case a été cochée.
$file = $dir . '/guide-demandes.csv';
$new = !is_file($file);
if ($fh = fopen($file, 'a')) {
    flock($fh, LOCK_EX);
    if ($new) fwrite($fh, "date;email;lettre;edition\n");
    fwrite($fh, date('Y-m-d H:i') . ';' . rk_csv_safe($email_lc) . ';' . ($news ? 'oui' : 'non') . ';' . $ed . "\n");
    flock($fh, LOCK_UN);
    fclose($fh);
}
if ($news) rk_newsletter_add($email_lc, $ed . '-guide');

$host = 'https://renokito.com/' . $ed . '/';
$link = $host . 'guide.php?t=' . $token;
$kit = $host . ($ed === 'us' ? 'renovation-tracker.html' : 'kit-chantier.html');
if ($ed === 'us') {
    $subject = 'Your free guide “I Got 3 Quotes”';
    $body = "Hello,\n\nThanks for your interest. Here is your guide:\n$link\n\n"
          . "Set aside an evening, print the worksheets and follow the 8 steps.\n\n"
          . "Once you’ve signed, the Renovation Project Tracker keeps your budget, payments and change orders on track.\n"
          . "Code GUIDE10 gives you 10% off: $kit\n\n"
          . "Good luck with your project,\nrenokito\n";
} else {
    $subject = 'Votre guide gratuit « J’ai reçu 3 devis »';
    $body = "Bonjour,\n\nMerci pour votre intérêt. Voici votre guide :\n$link\n\n"
          . "Prévoyez une soirée, imprimez les tableaux et suivez les 8 étapes.\n\n"
          . "Une fois le devis signé, le kit de suivi de chantier tient votre budget, vos paiements et vos suppléments à jour.\n"
          . "Le code GUIDE10 vous donne −10 % : $kit\n\n"
          . "Bon projet,\nrenokito\n";
}
if ($news) {
    $sig = $ed === 'us' ? 'Good luck with your project,' : 'Bon projet,';
    $tz = $ed === 'us' ? "In two days, you'll get the 3 lines to check first on any quote.\n\n" : "Dans deux jours, vous recevrez les 3 lignes à vérifier en premier sur chaque devis.\n\n";
    $body = str_replace($sig, $tz . $sig, $body);
}
@mail($email, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body,
      implode("\r\n", ['From: renokito <' . RK_CONTACT_EMAIL . '>', 'MIME-Version: 1.0',
                       'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit']),
      '-f' . RK_CONTACT_EMAIL);

rk_json(true, 200, ['url' => 'guide.php?t=' . $token]);
