<?php
/* renokito — formulaire de contact : envoie le message par e-mail à la boîte du site. */
require __DIR__ . '/../_prive/rk-lib.php';
rk_post_guard();

$name    = rk_clean_line((string)($_POST['name'] ?? ''), 120);
$email   = rk_clean_line((string)($_POST['email'] ?? ''), 200);
$topic   = rk_clean_line((string)($_POST['topic'] ?? ''), 120);
$message = trim(mb_substr((string)($_POST['message'] ?? ''), 0, 5000));

if (mb_strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($message) < 2) rk_json(false, 422);
if (!rk_rate_ok('contact', 5, 3600)) rk_json(false, 429);

$subject = '=?UTF-8?B?' . base64_encode('[renokito ' . strtoupper(rk_edition()) . '] ' . ($topic ?: 'Message') . ' – ' . $name) . '?=';
$body = "Nouveau message depuis le formulaire de contact\n\n"
      . "Nom : $name\nE-mail : $email\nSujet : $topic\n"
      . "Édition : " . strtoupper(rk_edition()) . "\nDate : " . date('d.m.Y H:i') . "\n\n"
      . "------------------------------\n$message\n------------------------------\n\n"
      . "Répondez directement à cet e-mail pour écrire à $name.\n";
$headers = implode("\r\n", [
    'From: renokito <' . RK_CONTACT_EMAIL . '>',
    'Reply-To: ' . $name . ' <' . $email . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);
$sent = @mail(RK_CONTACT_EMAIL, $subject, $body, $headers, '-f' . RK_CONTACT_EMAIL);
rk_json($sent, 500);
