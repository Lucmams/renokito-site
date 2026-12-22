<?php
/* renokito — ajoute le comparateur au site suisse : menu, pied de page, page confidentialité.
 * rkc_patch_site(true) = simulation ; false = écrit (avec sauvegarde). Rejouable sans doublon. */
function rkc_patch_site(bool $dry): array {
    $root = dirname(__DIR__);
    $log = [];
    $bk = __DIR__ . '/backup-comp-' . date('Ymd-His');
    $files = array_merge(glob($root . '/ch/*.html') ?: [], glob($root . '/ch/blog/*.html') ?: [], glob($root . '/ch/blog/*/*.html') ?: []);
    foreach ($files as $f) {
        $rel = substr($f, strlen($root) + 1);
        if (basename($f) === 'comparateur.html') continue;
        $s = (string)file_get_contents($f); $o = $s; $did = [];
        // Menu : « Comparateur » après « Guides »
        if (strpos($s, 'comparateur.html">Comparateur</a>') === false) {
            $s = preg_replace('~(<nav class="menu"[^>]*>.*?<a href="((?:\.\./)*)guides\.html"(?: aria-current="page")?>Guides</a>)~s', '$1<a href="$2comparateur.html">Comparateur</a>', $s, 1, $n);
            if ($n) $did[] = 'menu';
        }
        // Pied de page : lien en tête de la liste Produits
        if (strpos($s, '>Comparateur de devis</a></li>') === false) {
            $s = preg_replace('~<li><a href="((?:\.\./)*)guide-3-devis\.html">Guide « J’ai reçu 3 devis » \(gratuit\)</a></li>~u', '<li><a href="$1comparateur.html">Comparateur de devis</a></li>' . "\n      " . '$0', $s, 1, $n);
            if ($n) $did[] = 'pied';
        }
        if ($rel === 'ch/confidentialite.html' && strpos($s, 'id="comparateur"') === false) {
            $r = [
              ["\n\n<h2 id=\"cookies\">", "\n<p id=\"comparateur\"><strong>Quand vous utilisez le comparateur de devis</strong>, nous recevons votre adresse e-mail, la description de votre projet si vous l’indiquez, et les devis que vous déposez. Les devis sont transmis à Anthropic, l’entreprise qui fournit l’intelligence artificielle qui les lit, puis supprimés de notre serveur dès la fin de l’analyse (au plus tard après 24&nbsp;heures). Anthropic n’utilise pas ces données pour entraîner ses modèles. Le résultat de l’analyse, sans les nom, adresse et téléphone du client, est gardé 30&nbsp;jours pour que votre lien reste valable, puis effacé.</p>\n\n<h2 id=\"cookies\">"],
              ["<li><strong>Messages</strong>&nbsp;: vous répondre.</li>", "<li><strong>Comparateur de devis</strong>&nbsp;: lire et comparer vos devis, vous envoyer le lien vers le résultat et limiter le nombre d’analyses gratuites par adresse. Nous ne vous envoyons pas d’autres e-mails, sauf si vous avez coché la case des conseils travaux.</li>\n  <li><strong>Messages</strong>&nbsp;: vous répondre.</li>"],
              ["<li><strong>Stripe</strong> (paiements)&nbsp;: Irlande et États-Unis.</li>", "<li><strong>Stripe</strong> (paiements)&nbsp;: Irlande et États-Unis.</li>\n  <li><strong>Anthropic</strong> (lecture des devis par intelligence artificielle, pour le comparateur)&nbsp;: États-Unis.</li>"],
            ];
            foreach ($r as [$a, $b]) { if (substr_count($s, $a) === 1) { $s = str_replace($a, $b, $s); $did[] = 'confidentialite'; } else $log[] = "ATTENTION $rel : passage introuvable « " . mb_substr(strip_tags($a), 0, 40) . " »"; }
        }
        if ($s !== $o) {
            $log[] = ($dry ? '[simulation] ' : '') . $rel . ' : ' . implode(', ', array_unique($did));
            if (!$dry) {
                @mkdir(dirname($bk . '/' . $rel), 0700, true);
                copy($f, $bk . '/' . $rel);
                file_put_contents($f, $s, LOCK_EX);
            }
        }
    }
    return $log;
}
