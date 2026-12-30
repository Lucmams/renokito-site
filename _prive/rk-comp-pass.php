<?php
/* renokito — comparateur : 1re comparaison gratuite (3 devis), puis « pass projet ».
 * Le pass est payé par un lien de paiement Stripe (métadonnée produit = pass-comparateur),
 * vérifié ici avec la clé Stripe du site (lecture seule), puis remis sous forme de code. */

const RKC_FREE_FILES   = 3;
const RKC_PASS_FILES   = 8;
const RKC_PASS_DAYS    = 92;   // environ 3 mois
const RKC_PASS_MAX     = 20;   // analyses par pass (usage raisonnable)
const RKC_FREE_DAYS    = 365;  // une comparaison gratuite par adresse et par an

function rkc_cfg(): array { $f = __DIR__ . '/rk-comp-config.php'; $c = is_file($f) ? include $f : []; return is_array($c) ? $c : []; }
function rkc_pass_link(string $ed, string $email = ''): string {
    $l = (string)(rkc_cfg()['pass_link'][$ed] ?? '');
    if ($l !== '' && $email !== '') $l .= (strpos($l, '?') === false ? '?' : '&') . 'prefilled_email=' . rawurlencode($email);
    return $l;
}
function rkc_pass_price(string $ed): string { return (string)(rkc_cfg()['pass_prix'][$ed] ?? 'CHF 14.–'); }

function rkc_passes_path(): string { return rkc_dir() . '/passes.json'; }
function rkc_passes_edit(callable $fn) {
    $fh = fopen(rkc_passes_path(), 'c+'); if (!$fh) return null;
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh); $all = $raw ? (json_decode($raw, true) ?: []) : [];
    $res = $fn($all);
    ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($all, JSON_UNESCAPED_UNICODE));
    flock($fh, LOCK_UN); fclose($fh);
    return $res;
}
function rkc_passes_all(): array { $f = rkc_passes_path(); return is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : []; }

function rkc_pass_valid(string $code): ?array {
    if (!preg_match('/^[A-Z0-9]{10}$/', $code)) return null;
    $p = rkc_passes_all()[$code] ?? null;
    if (!$p || $p['until'] < time() || $p['used'] >= RKC_PASS_MAX) return null;
    return $p + ['code' => $code];
}
function rkc_pass_info(string $code): ?array {
    $p = rkc_pass_valid($code);
    return $p ? ['jusqua' => date('Y-m-d', $p['until']), 'restant' => RKC_PASS_MAX - $p['used'], 'max_devis' => RKC_PASS_FILES] : null;
}
function rkc_pass_use(string $code): void {
    rkc_passes_edit(function (&$all) use ($code) { if (isset($all[$code])) $all[$code]['used']++; });
}
/* Crée le pass d'une session Stripe payée (idempotent : la même session donne le même code). */
function rkc_pass_create(string $sid, string $email, string $ed): array {
    return rkc_passes_edit(function (&$all) use ($sid, $email, $ed) {
        foreach ($all as $c => $p) if (($p['session'] ?? '') === $sid) return ['code' => $c, 'neuf' => false] + $p;
        do { $c = ''; for ($i = 0; $i < 10; $i++) $c .= 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random_int(0, 31)]; } while (isset($all[$c]));
        $all[$c] = ['email' => $email, 'session' => $sid, 'ed' => $ed, 'created' => time(), 'until' => time() + RKC_PASS_DAYS * 86400, 'used' => 0];
        return ['code' => $c, 'neuf' => true] + $all[$c];
    });
}
function rkc_pass_from_session(string $sid, string $ed): array {
    if (!rk_valid_session_id($sid)) return ['ok' => false, 'err' => 'session'];
    foreach (rkc_passes_all() as $c => $p) if (($p['session'] ?? '') === $sid) return ['ok' => true, 'code' => $c];
    if (!rk_rate_ok('pass', 20, 600)) return ['ok' => false, 'err' => 'limite'];
    $cfg = rk_config();
    if (!$cfg) return ['ok' => false, 'err' => 'config'];
    $s = rk_fetch_session($sid, $cfg['stripe_key']);
    if (!$s) return ['ok' => false, 'err' => 'session'];
    $paid = ($s['status'] ?? '') === 'complete' && in_array($s['payment_status'] ?? '', ['paid', 'no_payment_required'], true);
    if (!$paid) return ['ok' => false, 'err' => 'impaye'];
    if (($s['metadata']['produit'] ?? '') !== 'pass-comparateur') return ['ok' => false, 'err' => 'produit'];
    $email = mb_strtolower((string)($s['customer_details']['email'] ?? ''));
    $p = rkc_pass_create($sid, $email, $s['metadata']['edition'] ?? $ed);
    if ($p['neuf'] && $email) rkc_mail_pass($p['code'], $email, $p['ed'], $p['until']);
    return ['ok' => true, 'code' => $p['code']];
}
function rkc_mail_pass(string $code, string $email, string $ed, int $until): void {
    $url = rkc_page_url($ed) . '#pass=' . $code; $subject = 'Votre pass projet renokito';
    $body = "Bonjour,\n\nMerci pour votre achat. Votre pass projet est actif jusqu'au " . date('d.m.Y', $until) . ".\n\n" .
        "Votre code : " . $code . "\n\nPour l'utiliser sur un autre appareil, ouvrez ce lien :\n" . $url . "\n\n" .
        "Vous pouvez comparer jusqu'à " . RKC_PASS_FILES . " devis à la fois, et refaire la comparaison chaque fois que vous recevez un devis corrigé ou une nouvelle offre (jusqu'à " . RKC_PASS_MAX . " analyses).\n\nrenokito\n";
    if ($ed === 'us') {
        $subject = 'Your renokito project pass';
        $body = "Hi,\n\nThanks for your purchase. Your project pass is active until " . date('F j, Y', $until) . ".\n\n" .
            "Your code: " . $code . "\n\nTo use it on another device, open this link:\n" . $url . "\n\n" .
            "You can compare up to " . RKC_PASS_FILES . " quotes at a time, and run the comparison again whenever you get a revised quote or a new bid (up to " . RKC_PASS_MAX . " comparisons).\n\nrenokito\n";
    }
    $headers = "From: renokito <" . RK_CONTACT_EMAIL . ">\r\nReply-To: " . RK_CONTACT_EMAIL . "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit";
    @mail($email, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f' . RK_CONTACT_EMAIL);
}
/* L'adresse a-t-elle déjà utilisé sa comparaison gratuite ? */
function rkc_email_used_free(string $email): bool {
    $lim = time() - RKC_FREE_DAYS * 86400;
    $ko = rkc_failed_ids();
    // Les lignes sans numéro d'analyse datent d'avant le 22.12.2026, quand aucune analyse n'aboutissait : elles ne comptent pas.
    foreach (rkc_log_rows() as $r) if ($r['email'] === $email && $r['t'] > $lim && $r['id'] !== '' && !isset($ko[$r['id']])) return true;
    return false;
}
