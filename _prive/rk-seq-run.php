<?php
/*
 * renokito — envoi quotidien de la séquence après le guide (tâche planifiée Hostinger).
 *   php rk-seq-run.php            : envoie les e-mails du jour
 *   php rk-seq-run.php --dry      : affiche ce qui partirait, sans rien envoyer
 *   php rk-seq-run.php --test=ADR : envoie les 9 e-mails (3 éditions x 3 étapes) à ADR, pour relecture
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
// En ligne de commande, rk_home() a besoin du dossier racine du site.
$_SERVER['DOCUMENT_ROOT'] = dirname(__DIR__);
if (!getenv('HOME')) putenv('HOME=' . dirname(__DIR__, 4));
require __DIR__ . '/rk-lib.php';
require __DIR__ . '/rk-seq.php';

$opts = getopt('', ['dry', 'test:']);
$dir = rk_data_dir();
if (!$dir) { echo "Dossier de données introuvable\n"; exit(1); }

if (isset($opts['test'])) {
    $to = (string)$opts['test'];
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) { echo "Adresse invalide\n"; exit(1); }
    foreach (['fr', 'ch', 'us'] as $ed) foreach (RK_SEQ_STEPS as $step) {
        echo strtoupper($ed) . " $step : " . (rk_seq_send($to, $ed, $step) ? 'envoyé' : 'ÉCHEC') . "\n";
    }
    exit;
}
$dry = isset($opts['dry']);

// Personnes inscrites (case cochée), première demande uniquement.
$people = [];
$csv = $dir . '/guide-demandes.csv';
if (is_file($csv)) foreach (file($csv, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $i => $line) {
    if ($i === 0) continue;
    $p = explode(';', $line);
    if (count($p) < 4 || trim($p[2]) !== 'oui') continue;
    $m = mb_strtolower(ltrim(trim($p[1]), "'"));
    $ed = trim($p[3]);
    if (!filter_var($m, FILTER_VALIDATE_EMAIL) || !in_array($ed, ['fr', 'ch', 'us'], true)) continue;
    if (!isset($people[$m])) $people[$m] = ['date' => trim($p[0]), 'ed' => $ed];
}

$unsub = rk_unsubscribed();
$sentFile = $dir . '/seq-envoyes.csv';
$sent = [];
if (is_file($sentFile)) foreach (file($sentFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
    $p = explode(';', $l);
    if (!isset($p[2])) continue;
    $sent[$p[1] . '|' . $p[2]] = true;
    if (strpos($p[0], date('Y-m-d')) === 0) $sent[$p[1] . '|today'] = true;
}

$tz = new DateTimeZone('Europe/Zurich');
$today = new DateTime('today', $tz);
$n = 0;
foreach ($people as $m => $info) {
    if (isset($unsub[$m]) || isset($sent[$m . '|today'])) continue;
    $d0 = DateTime::createFromFormat('Y-m-d H:i', $info['date'], $tz);
    if (!$d0) continue;
    $d0->setTime(0, 0);
    $days = (int)$d0->diff($today)->format('%r%a');
    foreach (RK_SEQ_STEPS as $day => $step) {
        if (isset($sent[$m . '|' . $step]) || $days < $day || $days > $day + RK_SEQ_WINDOW) continue;
        if ($dry) { echo "[test] $m ({$info['ed']}, J+$days) : $step\n"; $n++; break; }
        $ok = rk_seq_send($m, $info['ed'], $step);
        if ($ok) {
            file_put_contents($sentFile, date('Y-m-d H:i') . ';' . rk_csv_safe($m) . ';' . $step . "\n", FILE_APPEND | LOCK_EX);
            $n++;
        }
        echo date('Y-m-d H:i') . " $m ({$info['ed']}) $step : " . ($ok ? 'envoyé' : 'ÉCHEC') . "\n";
        break; // au plus un e-mail par personne et par jour
    }
}
echo date('Y-m-d H:i') . " — " . count($people) . " inscrit(s), $n e-mail(s)" . ($dry ? ' à envoyer' : ' envoyé(s)') . "\n";
