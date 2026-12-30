<?php
/*
 * renokito — séquence d'e-mails après le guide gratuit (J+2, J+5, J+9).
 * Envoyée uniquement aux personnes qui ont coché la case « conseils par e-mail ».
 * Utilisé par rk-seq-run.php (tâche planifiée) et desinscription.php.
 */

const RK_SEQ_STEPS  = [2 => 'j2', 5 => 'j5', 9 => 'j9'];  // jour => étape
const RK_SEQ_WINDOW = 3;                                  // jours de rattrapage si une exécution est manquée

function rk_seq_secret(): string {
    $dir = rk_data_dir();
    $f = $dir . '/seq-secret.txt';
    if (!is_file($f)) @file_put_contents($f, bin2hex(random_bytes(32)), LOCK_EX);
    return trim((string)@file_get_contents($f));
}

function rk_b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function rk_b64u_dec(string $s): string { return (string)base64_decode(strtr($s, '-_', '+/')); }

function rk_seq_key(string $email_lc): string {
    return substr(hash_hmac('sha256', 'desabo|' . $email_lc, rk_seq_secret()), 0, 20);
}

function rk_unsub_url(string $email_lc, string $ed): string {
    return 'https://renokito.com/' . $ed . '/desinscription.php?m=' . rk_b64u($email_lc) . '&k=' . rk_seq_key($email_lc);
}

function rk_unsubscribed(): array {
    $f = rk_data_dir() . '/desinscrits.csv';
    $out = [];
    if (is_file($f)) foreach (file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
        $p = explode(';', $l);
        if (isset($p[1]) && strpos($p[1], '@') !== false) $out[mb_strtolower(trim($p[1]))] = true;
    }
    return $out;
}

function rk_unsub_add(string $email_lc, string $ed): void {
    if (isset(rk_unsubscribed()[$email_lc])) return;
    $f = rk_data_dir() . '/desinscrits.csv';
    $new = !is_file($f);
    if ($fh = fopen($f, 'a')) {
        flock($fh, LOCK_EX);
        if ($new) fwrite($fh, "date;email;edition\n");
        fwrite($fh, date('Y-m-d H:i') . ';' . rk_csv_safe($email_lc) . ';' . $ed . "\n");
        flock($fh, LOCK_UN);
        fclose($fh);
    }
}

/* Textes des e-mails. Renvoie [sujet, corps] ; {DESABO} est remplacé par le lien de désinscription. */
function rk_seq_mail(string $ed, string $step): array {
    $b = 'https://renokito.com/' . $ed . '/';
    $M = [];

    /* ---------------- France ---------------- */
    $M['fr']['j2'] = ['Les 3 lignes à vérifier en premier sur un devis',
"Bonjour,

Vous avez reçu le guide « J'ai reçu 3 devis » il y a deux jours. Si vous n'avez pas encore trouvé la soirée pour le lire, voici l'essentiel en trois minutes : les trois lignes à regarder en premier sur chaque devis.

1. Les quantités.
Un devis sérieux indique des m², des mètres ou un nombre de pièces. Des mentions comme « env. », « 1 ens. » ou « forfait » sans détail sont impossibles à comparer. Si un artisan compte 9 m² de carrelage et les deux autres 12 m², ce n'est pas le même chantier.

2. Ce qui n'est pas compris.
Cherchez « non compris », « hors lot », « à la charge du client ». Dépose, évacuation des gravats, raccordements, peinture : ce sont les oublis les plus fréquents, et on les découvre sur la facture finale.

3. La TVA.
Comparez toujours HT contre HT, puis vérifiez le taux : 5,5, 10 ou 20 % selon les travaux. Un mauvais taux peut changer le total de plusieurs centaines d'euros.

Si l'une de ces lignes est floue, posez la question par écrit avant de signer. Le modèle d'e-mail de l'étape 5 du guide est fait pour ça.

Vous avez déjà vos devis sous la main ? Le comparateur fait ce premier tri pour vous. Déposez 2 ou 3 devis, en PDF, en Word ou en photo : il les met sur la même grille, signale les oublis et les mots flous, et prépare les questions à poser à chaque artisan. La première comparaison est gratuite, sans compte à créer, et vos devis sont supprimés après l'analyse :
{$b}comparateur.html

Pour aller plus loin :
« Env. » sur un devis de travaux : ce que ça veut dire
{$b}blog/env-devis-travaux.html

Bon projet,
renokito"];

    $M['fr']['j5'] = ['« Il y a un petit supplément » : comment réagir',
"Bonjour,

C'est la phrase que tout le monde entend un jour sur un chantier : « On a découvert un problème, il va y avoir un supplément. »

Ce n'est pas forcément de la mauvaise foi. Un mur abîmé derrière le carrelage, une canalisation à refaire : les imprévus existent. Ce qui coûte cher, c'est d'accepter oralement, sans prix.

La règle à garder en tête :
aucun travail en plus sans un devis complémentaire (un avenant) écrit, chiffré et signé AVANT qu'il soit fait.

Concrètement :
1. Demandez le prix et l'impact sur le délai, par écrit (un e-mail suffit).
2. Répondez par écrit : « D'accord pour X € TTC », ou non.
3. Notez chaque supplément accepté au même endroit, avec la date et le montant.
4. Comparez régulièrement le total au budget prévu, réserve pour imprévus comprise.

Sur la facture finale, vous n'aurez plus de surprise : chaque ligne aura sa trace écrite.

Les oublis les plus fréquents sur un devis de salle de bain :
{$b}blog/devis-salle-de-bain-oublis.html

Bon projet,
renokito"];

    $M['fr']['j9'] = ['Votre chantier, sans tableau bricolé',
"Bonjour,

Dernier e-mail de cette petite série.

Une fois le devis signé, tout se joue sur le chantier : les acomptes, les factures qui arrivent de partout, les suppléments, les réserves à la réception. C'est là que les budgets dérapent, rarement par malhonnêteté, surtout parce que personne ne tient les comptes.

Le kit de suivi de chantier fait ce travail pour vous. C'est un fichier Excel prêt à remplir, avec un exemple complet :
- un tableau de bord qui compare budget prévu, montant signé et montant payé ;
- le planning, étape par étape ;
- chaque paiement lié à une étape : vous voyez ce qui est fait avant de payer ;
- les suppléments, avec leur prix et votre accord écrit ;
- un carnet de chantier et la liste des réserves à la réception.

Il s'ouvre aussi dans Numbers et Google Sheets, et il suffit de 5 minutes par semaine.

Le kit coûte 44 €. Avec le code GUIDE10, il vous revient à 39,60 € :
{$b}kit-chantier.html

Rien ne vous oblige à l'acheter. Le guide reste à vous, et nous continuerons à vous envoyer, au plus une fois par mois, un conseil travaux.

Bon projet,
renokito"];

    /* ---------------- Suisse ---------------- */
    $M['ch']['j2'] = ['Les 3 lignes à vérifier en premier sur un devis',
"Bonjour,

Vous avez reçu le guide « J'ai reçu 3 devis » il y a deux jours. Si vous n'avez pas encore trouvé la soirée pour le lire, voici l'essentiel en trois minutes : les trois lignes à regarder en premier sur chaque devis.

1. Les quantités.
Un devis sérieux indique des m², des mètres ou un nombre de pièces. Des mentions comme « env. », « 1 ens. » ou « forfait » sans détail sont impossibles à comparer. Si une entreprise compte 9 m² de carrelage et les deux autres 12 m², ce n'est pas le même chantier.

2. Ce qui n'est pas compris.
Cherchez « non compris », « hors offre », « à la charge du maître d'ouvrage ». Démontage, évacuation des déchets, raccordements, peinture : ce sont les oublis les plus fréquents, et on les découvre sur la facture finale.

3. La TVA.
Comparez toujours hors TVA contre hors TVA. Le taux normal est de 8.1 %, mais une petite entreprise qui réalise moins de CHF 100'000 de chiffre d'affaires par an peut ne pas en facturer. Deux devis, l'un hors TVA, l'autre TVA comprise, ne se comparent pas tels quels.

Si l'une de ces lignes est floue, posez la question par écrit avant de signer. Le modèle d'e-mail de l'étape 5 du guide est fait pour ça.

Vous avez déjà vos devis sous la main ? Le comparateur fait ce premier tri pour vous. Déposez 2 à 3 devis, en PDF ou en photo : il les met sur la même grille, signale les oublis et les mots flous, et prépare les questions à poser à chaque entreprise. La première comparaison est gratuite, sans compte à créer, et vos devis sont supprimés après l'analyse :
{$b}comparateur.html

Pour aller plus loin :
« Env. » sur un devis de travaux : ce que ça veut dire
{$b}blog/env-devis-travaux.html

Bon projet,
renokito"];

    $M['ch']['j5'] = ['« Il y a un petit supplément » : comment réagir',
"Bonjour,

C'est la phrase que tout le monde entend un jour sur un chantier : « On a découvert un problème, il va y avoir un supplément. »

Ce n'est pas forcément de la mauvaise foi. Un mur abîmé derrière le carrelage, une conduite à refaire : les imprévus existent. Ce qui coûte cher, c'est d'accepter oralement, sans prix.

La règle à garder en tête :
aucun travail en plus sans une offre complémentaire écrite, chiffrée et acceptée AVANT qu'il soit fait.

Concrètement :
1. Demandez le prix et l'impact sur le délai, par écrit (un e-mail suffit).
2. Répondez par écrit : « D'accord pour CHF X TTC », ou non.
3. Notez chaque supplément accepté au même endroit, avec la date et le montant.
4. Comparez régulièrement le total au budget prévu, réserve pour imprévus comprise.

Sur la facture finale, vous n'aurez plus de surprise : chaque ligne aura sa trace écrite.

Les oublis les plus fréquents sur un devis de salle de bain :
{$b}blog/devis-salle-de-bain-oublis.html

Bon projet,
renokito"];

    $M['ch']['j9'] = ['Votre chantier, sans tableau bricolé',
"Bonjour,

Dernier e-mail de cette petite série.

Une fois le devis signé, tout se joue sur le chantier : les acomptes, les factures qui arrivent de partout, les suppléments, les défauts à la réception. C'est là que les budgets dérapent, rarement par malhonnêteté, surtout parce que personne ne tient les comptes.

Le kit de suivi de chantier fait ce travail pour vous. C'est un fichier Excel prêt à remplir, avec un exemple complet :
- un tableau de bord qui compare budget prévu, montant signé et montant payé ;
- le planning, étape par étape ;
- chaque paiement lié à une étape : vous voyez ce qui est fait avant de payer ;
- les suppléments, avec leur prix et votre accord écrit ;
- un journal de chantier et la liste des défauts à la réception.

Il s'ouvre aussi dans Numbers et Google Sheets, et il suffit de 5 minutes par semaine.

Le kit coûte CHF 44. Avec le code GUIDE10, il vous revient à CHF 39.60 :
{$b}kit-chantier.html

Rien ne vous oblige à l'acheter. Le guide reste à vous, et nous continuerons à vous envoyer, au plus une fois par mois, un conseil travaux.

Bon projet,
renokito"];

    /* ---------------- United States ---------------- */
    $M['us']['j2'] = ['The 3 lines to check first on any contractor quote',
"Hi,

You got the \"I Got 3 Quotes\" guide two days ago. If you haven't found the evening to read it yet, here's the short version: the three lines to look at first on every quote.

1. Quantities.
A solid quote lists square feet, linear feet or a number of items. Words like \"approx.\", \"1 lot\" or \"lump sum\" with no detail can't be compared. If one contractor prices 90 sq ft of tile and the other two price 120, they're not quoting the same job.

2. What's excluded.
Look for \"not included\", \"by owner\", \"excludes\", and for low allowances. Demo, debris hauling, permits, hookups and paint are the usual gaps, and they show up on the final bill.

3. Sales tax and permits.
Check whether tax on materials and permit fees are in the price or extra. Two quotes, one with tax and permits, one without, can't be compared as is.

If any of these lines is fuzzy, ask in writing before you sign. The email template in step 5 of the guide is made for exactly that.

Already have your quotes? The online comparison does this first pass for you. Upload 2 or 3 quotes (PDF, Word or photo) and it lines them up, flags what's missing or vague, and prepares the questions to ask each contractor. The first comparison is free, there's no account to create, and your quotes are deleted afterwards:
{$b}compare-quotes.html

Go further:
\"Approx.\" on a contractor quote: what it means
{$b}blog/approx-quantities-contractor-quote.html

Good luck with your project,
renokito"];

    $M['us']['j5'] = ['"There\'s going to be an extra charge": what to do',
"Hi,

It's the sentence everyone hears at some point: \"We found a problem. There's going to be an extra charge.\"

It isn't necessarily bad faith. Rotten subfloor under the tile, a pipe that has to be replaced: surprises happen. What gets expensive is saying yes out loud, with no price.

The rule to remember:
no extra work without a written, priced and signed change order BEFORE the work is done.

In practice:
1. Ask for the price and the impact on the schedule, in writing (an email is fine).
2. Answer in writing: \"Approved for \$X\", or not.
3. Log every approved change in one place, with the date and the amount.
4. Compare the running total with your budget, contingency included, every week or two.

On the final bill there are no surprises: every line has a paper trail.

The items most often missing from a bathroom remodel quote:
{$b}blog/bathroom-remodel-quote-missing-items.html

Good luck with your project,
renokito"];

    $M['us']['j9'] = ['Your project, without a homemade spreadsheet',
"Hi,

Last email in this short series.

Once the contract is signed, it all happens on site: deposits, invoices coming from everywhere, change orders, the punch list at the end. That's where budgets slip, rarely through dishonesty, mostly because nobody is keeping score.

The Renovation Project Tracker does that for you. It's a ready-to-fill Excel workbook, with a complete example:
- a dashboard comparing budget, contract amount and amount paid;
- the schedule, step by step;
- every payment tied to a milestone, so you see the work before you pay;
- change orders, with their price and your written approval;
- a job log and the punch list for the final walkthrough.

It also opens in Numbers and Google Sheets, and it takes about 5 minutes a week.

The tracker is \$49. With code GUIDE10 it comes to \$44.10:
{$b}renovation-tracker.html

There's no obligation to buy it. The guide is yours to keep, and we'll keep sending you a renovation tip, at most once a month.

Good luck with your project,
renokito"];

    [$subject, $body] = $M[$ed][$step];
    $foot = $ed === 'us'
        ? "\n\n--\nYou're receiving this because you requested the \"I Got 3 Quotes\" guide and checked the box for tips by email.\nUnsubscribe in one click: {DESABO}\n"
        : "\n\n--\nVous recevez cet e-mail parce que vous avez demandé le guide « J'ai reçu 3 devis » et coché la case des conseils par e-mail.\nVous désinscrire en un clic : {DESABO}\n";
    return [$subject, $body . $foot];
}

/* Envoie une étape à une adresse. */
function rk_seq_send(string $to, string $ed, string $step, string $email_for_link = ''): bool {
    [$subject, $body] = rk_seq_mail($ed, $step);
    $unsub = rk_unsub_url($email_for_link !== '' ? $email_for_link : $to, $ed);
    $body = str_replace('{DESABO}', $unsub, $body);
    $headers = implode("\r\n", [
        'From: renokito <' . RK_CONTACT_EMAIL . '>',
        'Reply-To: ' . RK_CONTACT_EMAIL,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
        'List-Unsubscribe: <' . $unsub . '>, <mailto:' . RK_CONTACT_EMAIL . '?subject=unsubscribe>',
        'List-Unsubscribe-Post: List-Unsubscribe=One-Click',
    ]);
    return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f' . RK_CONTACT_EMAIL);
}
