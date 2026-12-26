<?php
/* renokito — comparateur de devis : point d'entrée appelé par la page (envoyer, analyser, etat). */
require_once __DIR__ . '/rk-lib.php';
require_once __DIR__ . '/rk-comp.php';
require_once __DIR__ . '/rk-comp-pass.php';

$ed = rk_edition();
$action = $_GET['action'] ?? $_POST['action'] ?? '';

try {
    if ($action === 'envoyer' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        if (!empty($_POST['site_web'])) rkc_json(['ok' => false, 'err' => 'robot'], 400);
        $email = mb_strtolower(trim((string)($_POST['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 160) rkc_json(['ok' => false, 'err' => 'email'], 400);
        if (($_POST['accord'] ?? '') !== 'oui') rkc_json(['ok' => false, 'err' => 'accord'], 400);
        if (rkc_key() === '') rkc_json(['ok' => false, 'err' => 'nokey'], 503);
        $ip = $_SERVER['REMOTE_ADDR'] ?? '';
        $code = strtoupper(trim((string)($_POST['pass'] ?? '')));
        $pass = $code !== '' ? rkc_pass_valid($code) : null;
        if ($code !== '' && !$pass) rkc_json(['ok' => false, 'err' => 'passinvalide', 'lien' => rkc_pass_link($ed, $email), 'prix' => rkc_pass_price($ed)], 402);

        $F = $_FILES['devis'] ?? null;
        if (!$F || !is_array($F['name'])) rkc_json(['ok' => false, 'err' => 'fichiers'], 400);
        $n = count($F['name']);
        if ($n < 2) rkc_json(['ok' => false, 'err' => 'deux'], 400);
        if ($n > RKC_PASS_FILES) rkc_json(['ok' => false, 'err' => 'trop'], 400);
        if ($pass) {
            if (rkc_limit_reason('', '') === 'global') rkc_json(['ok' => false, 'err' => 'limite', 'detail' => 'global'], 429);
        } else {
            if ($n > RKC_FREE_FILES) rkc_json(['ok' => false, 'err' => 'pass', 'detail' => 'fichiers', 'lien' => rkc_pass_link($ed, $email), 'prix' => rkc_pass_price($ed)], 402);
            if (rkc_email_used_free($email)) rkc_json(['ok' => false, 'err' => 'pass', 'detail' => 'deja', 'lien' => rkc_pass_link($ed, $email), 'prix' => rkc_pass_price($ed)], 402);
            if ($why = rkc_limit_reason($email, $ip)) rkc_json(['ok' => false, 'err' => 'limite', 'detail' => $why], 429);
        }

        rkc_cleanup();
        $id = bin2hex(random_bytes(8));
        $dir = rkc_job_dir($id);
        mkdir($dir, 0700, true);
        $files = []; $total = 0;
        for ($i = 0; $i < $n; $i++) {
            if ($F['error'][$i] !== UPLOAD_ERR_OK || !is_uploaded_file($F['tmp_name'][$i])) { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'envoi', 'detail' => $F['error'][$i]], 400); }
            $size = (int)$F['size'][$i]; $total += $size;
            if ($size > RKC_MAX_FILE_BYTES || $total > RKC_MAX_TOTAL_BYTES) { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'taille'], 400); }
            $type = rkc_sniff($F['tmp_name'][$i]);
            if ($type === 'image/heic') { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'heic'], 400); }
            if ($type === 'application/msword') { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'doc'], 400); }
            if (!$type) { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'type', 'detail' => $F['name'][$i]], 400); }
            $stored = 'f' . $i;
            move_uploaded_file($F['tmp_name'][$i], $dir . '/' . $stored);
            if ($type === 'application/zip') {
                $txt = rkc_docx_text($dir . '/' . $stored);
                if ($txt === null) { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'type', 'detail' => $F['name'][$i]], 400); }
                if (mb_strlen($txt) < 80) { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'wordvide'], 400); }
                file_put_contents($dir . '/' . $stored, $txt); $type = 'text/plain';
            }
            elseif ($type !== 'application/pdf') { [$p, $type] = rkc_shrink_image($dir . '/' . $stored, $type); $stored = basename($p); }
            if ($type === 'application/pdf' && filesize($dir . '/' . $stored) > 25 * 1024 * 1024) { rkc_abort($dir); rkc_json(['ok' => false, 'err' => 'taille'], 400); }
            $name = mb_substr(preg_replace('/[^\p{L}\p{N} ._()\-]/u', '_', (string)$F['name'][$i]), 0, 80);
            $files[] = ['name' => $name, 'stored' => $stored, 'type' => $type];
        }
        $projet = mb_substr(trim((string)($_POST['projet'] ?? '')), 0, 600);
        $lettre = ($_POST['conseils'] ?? '') === 'oui' ? 'oui' : 'non';
        $token = bin2hex(random_bytes(12));
        rkc_save_meta($id, ['ed' => $ed, 'email' => $email, 'projet' => $projet, 'files' => $files, 'token' => $token,
                            'status' => 'queued', 'created' => time(), 'conseils' => $lettre]);
        rkc_log_add($email, $ip, $ed, $n, $lettre, $id);
        if ($pass) rkc_pass_use($pass['code']);
        if ($lettre === 'oui' && function_exists('rk_newsletter_add')) rk_newsletter_add($email, 'comparateur-' . $ed);
        rkc_json(['ok' => true, 'id' => $id, 't' => $token]);
    }

    if ($action === 'pass') {
        $r = rkc_pass_from_session((string)($_GET['s'] ?? ''), $ed);
        if ($r['ok']) $r += ['info' => rkc_pass_info($r['code'])];
        rkc_json($r, $r['ok'] ? 200 : 400);
    }
    if ($action === 'passinfo') {
        $info = rkc_pass_info(strtoupper((string)($_GET['code'] ?? '')));
        rkc_json(['ok' => (bool)$info, 'info' => $info, 'lien' => rkc_pass_link($ed), 'prix' => rkc_pass_price($ed)]);
    }

    $id = (string)($_REQUEST['id'] ?? ''); $t = (string)($_REQUEST['t'] ?? '');
    if (!rkc_valid_id($id)) rkc_json(['ok' => false, 'err' => 'id'], 404);
    $m = rkc_meta($id);
    if (!$m || !rkc_check_token($m, $t)) rkc_json(['ok' => false, 'err' => 'id'], 404);

    if ($action === 'analyser' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        ignore_user_abort(true);
        @set_time_limit(320);
        $m = rkc_run($id);
    }
    if ($action === 'analyser' || $action === 'etat') {
        // Une analyse bloquée (serveur interrompu) est relancée une fois après 6 minutes.
        if (($m['status'] ?? '') === 'running' && time() - (int)($m['started'] ?? 0) > 360 && empty($m['retried'])) {
            $m['status'] = 'error'; $m['err'] = 'bloque'; rkc_save_meta($id, $m);
        }
        $out = ['ok' => true, 'status' => $m['status'] ?? 'queued', 'ed' => $m['ed'], 'n' => count($m['files'] ?? [])];
        if (($m['status'] ?? '') === 'done') $out['result'] = json_decode((string)file_get_contents(rkc_job_dir($id) . '/result.json'), true);
        if (($m['status'] ?? '') === 'error') $out['err'] = $m['err'] ?? 'api';
        rkc_json($out);
    }
    rkc_json(['ok' => false, 'err' => 'action'], 400);
} catch (Throwable $e) {
    error_log('rk-comp: ' . $e->getMessage());
    rkc_json(['ok' => false, 'err' => 'serveur'], 500);
}

function rkc_abort(string $dir): void { foreach (glob($dir . '/*') ?: [] as $f) @unlink($f); @rmdir($dir); }
