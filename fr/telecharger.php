<?php
/* renokito — sert un fichier acheté après vérification du paiement Stripe. */
require __DIR__ . '/../_prive/rk-lib.php';

$id = $_GET['session_id'] ?? '';
$f  = $_GET['f'] ?? '';

function rk_fail(int $code, string $msg) {
    http_response_code($code);
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: noindex');
    echo '<!doctype html><meta charset="utf-8"><title>' . rk_t('Téléchargement', 'Download') . '</title>'
       . '<p style="font:16px/1.5 sans-serif;max-width:36rem;margin:3rem auto;padding:0 16px">' . h($msg)
       . '<br><br><a href="' . rk_t('merci.php', 'thank-you.php') . '?session_id=' . h($_GET['session_id'] ?? '') . '">' . rk_t('Retour à vos téléchargements', 'Back to your downloads') . '</a>'
       . ' · <a href="contact.html">Contact</a></p>';
    exit;
}

$v = rk_verify($id);
if (!$v['ok']) rk_fail(403, rk_t('Ce lien de téléchargement n’est pas valable. Si vous avez payé, écrivez-nous avec l’adresse e-mail utilisée pour l’achat.', 'This download link isn’t valid. If you paid, email us from the address you used at checkout.'));

$files = rk_catalog()[$v['edition']][$v['produit']]['fichiers'];
if (!is_string($f) || !isset($files[$f])) rk_fail(404, rk_t('Ce fichier ne fait pas partie de votre achat.', 'This file isn’t part of your purchase.'));

$path = rk_products_dir() . $files[$f][0];
if (!is_file($path)) rk_fail(500, rk_t('Le fichier est momentanément indisponible. Écrivez-nous, nous vous l’envoyons par e-mail.', 'This file is temporarily unavailable. Email us and we’ll send it to you.'));

if (!rk_count_download($id, $f)) rk_fail(429, rk_t('Ce fichier a déjà été téléchargé de nombreuses fois avec ce lien. Écrivez-nous si vous avez besoin d’un nouvel accès.', 'This file has already been downloaded many times with this link. Email us if you need new access.'));

$types = ['pdf' => 'application/pdf', 'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
$ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
header('Content-Disposition: attachment; filename="' . basename($path) . '"');
header('Content-Length: ' . filesize($path));
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex');
readfile($path);
