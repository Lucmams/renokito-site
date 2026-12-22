<?php
/* renokito — inscription à la lettre d'information : enregistre l'adresse et prévient la boîte du site. */
require __DIR__ . '/../_prive/rk-lib.php';
rk_post_guard();

$email = rk_clean_line((string)($_POST['email'] ?? ''), 200);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || ($_POST['consent'] ?? '') !== 'oui') rk_json(false, 422);
if (!rk_rate_ok('inscription', 5, 3600)) rk_json(false, 429);

$email_lc = mb_strtolower($email);
if (rk_newsletter_add($email_lc, rk_edition())) {
    @mail(RK_CONTACT_EMAIL, '=?UTF-8?B?' . base64_encode('[renokito] Nouvelle inscription à la lettre') . '?=',
          "Nouvelle inscription (" . strtoupper(rk_edition()) . ") : $email_lc\nListe complète : dossier renokito/data/newsletter.csv de l'hébergement.\n",
          "From: renokito <" . RK_CONTACT_EMAIL . ">\r\nContent-Type: text/plain; charset=UTF-8", '-f' . RK_CONTACT_EMAIL);
}
rk_json(true);
