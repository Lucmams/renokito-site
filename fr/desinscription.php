<?php
/* renokito — désinscription des conseils par e-mail (lien en bas de chaque e-mail). */
require __DIR__ . '/../_prive/rk-lib.php';
require __DIR__ . '/../_prive/rk-seq.php';

$ed = rk_edition();
$m = mb_strtolower(rk_b64u_dec((string)($_REQUEST['m'] ?? '')));
$k = (string)($_REQUEST['k'] ?? '');
$valid = filter_var($m, FILTER_VALIDATE_EMAIL) && hash_equals(rk_seq_key($m), $k);
$done = false;
if ($valid && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    rk_unsub_add($m, $ed);
    $done = true;
}
// Désinscription « en un clic » depuis la messagerie (Gmail, Apple Mail…) : pas de page à afficher.
if ($done && ($_POST['List-Unsubscribe'] ?? '') === 'One-Click') { http_response_code(200); exit; }

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
$home = 'index.html';
if (!$valid) {
    $title = rk_t('Lien non valable', 'Invalid link');
    $msg = rk_t('Ce lien de désinscription n’est pas valable. Écrivez-nous à contact@renokito.com et nous vous désinscrirons.',
                'This unsubscribe link isn’t valid. Email us at contact@renokito.com and we’ll unsubscribe you.');
    $form = '';
} elseif ($done) {
    $title = rk_t('C’est fait', 'Done');
    $msg = rk_t('Vous ne recevrez plus nos conseils par e-mail. Le guide reste à vous.',
                'You won’t receive our tips by email anymore. The guide is yours to keep.');
    $form = '';
} else {
    $title = rk_t('Se désinscrire', 'Unsubscribe');
    $msg = rk_t('Vous ne voulez plus recevoir nos conseils travaux à l’adresse ' . h($m) . ' ?',
                'Stop receiving our renovation tips at ' . h($m) . '?');
    $form = '<form method="post"><input type="hidden" name="m" value="' . h(rk_b64u($m)) . '"><input type="hidden" name="k" value="' . h($k) . '">'
          . '<button type="submit" style="font:inherit;background:#E8743B;color:#fff;border:0;border-radius:8px;padding:12px 20px;cursor:pointer">'
          . h(rk_t('Oui, me désinscrire', 'Yes, unsubscribe me')) . '</button></form>';
}
echo '<!doctype html><html lang="' . rk_t('fr', 'en') . '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
   . '<meta name="robots" content="noindex"><title>' . h($title) . ' | renokito</title>'
   . '<body style="margin:0;background:#F4EFE6;color:#1B304A;font:17px/1.55 system-ui,-apple-system,Segoe UI,sans-serif">'
   . '<main style="max-width:34rem;margin:12vh auto;padding:0 20px"><p style="font-weight:700;letter-spacing:.02em">renokito</p>'
   . '<h1 style="font-size:1.6rem;margin:.2em 0 .6em">' . h($title) . '</h1><p>' . $msg . '</p>' . $form
   . '<p style="margin-top:2em"><a style="color:#1B304A" href="' . $home . '">' . h(rk_t('Retour au site', 'Back to the site')) . '</a></p></main></body></html>';
