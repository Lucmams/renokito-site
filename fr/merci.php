<?php
require __DIR__ . '/../_prive/rk-lib.php';
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
$rk_id = (string)($_GET['session_id'] ?? '');
$rk = rk_verify($rk_id);
?>
<!doctype html>
<html lang="fr-FR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">

<title>Merci pour votre achat | renokito</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Téléchargez vos fichiers renokito.">
<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='-12%20-12%20218%20218'%3E%3Crect%20x='-12'%20y='-12'%20width='218'%20height='218'%20rx='28'%20fill='%231B304A'/%3E%3Crect%20x='9'%20y='9'%20width='176'%20height='176'%20fill='none'%20stroke='%23F4EFE6'%20stroke-width='18'/%3E%3Cpath%20d='M45%20156V55h28v25C78%2072%2090%2058%2099%2055h29v29H96C84%2085%2075%2095%2073%20107v49z'%20fill='%23F4EFE6'/%3E%3Crect%20x='77'%20y='123'%20width='33'%20height='33'%20fill='%23E8743B'/%3E%3C/svg%3E">
<link rel="preload" href="../assets/fonts/archivo-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/site.css?v=cffdbfea">
</head>
<body>
<header class="site-header">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="renokito, accueil"><svg width="30" height="30" viewBox="0 0 194 194" aria-hidden="true"><rect class="lg-fr" x="9" y="9" width="176" height="176" fill="none" stroke-width="18"/><path class="lg-r" d="M45 156V55h28v25C78 72 90 58 99 55h29v29H96C84 85 75 95 73 107v49z"/><rect class="lg-dot" x="77" y="123" width="33" height="33"/></svg>renokito</a>
    <nav class="menu" id="menu" aria-label="Navigation principale"><a href="index.html">Accueil</a><a href="guides.html" aria-current="page">Guides</a><a href="galerie.html">Galerie</a><a href="contact.html">Contact</a></nav>
    <div class="head-tools">
      <a class="btn btn-mark btn-cart" href="guides.html" data-cart aria-label="Ouvrir le panier" title="Ouvrir le panier"><svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 3h2.2l2 9.2a1.2 1.2 0 0 0 1.2.9h7.7a1.2 1.2 0 0 0 1.2-.9L17.6 6H5.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="16.6" r="1.4" fill="currentColor"/><circle cx="14.6" cy="16.6" r="1.4" fill="currentColor"/></svg><span class="cart-count" hidden>1</span></a>
      <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>
<main id="contenu">
<?php if ($rk['ok']): $prod = rk_catalog()[$rk['edition']][$rk['produit']]; ?>
<section class="band page-hero" aria-labelledby="h-merci">
  <div class="wrap">
    <script>try { localStorage.removeItem('rk-cart-' + document.documentElement.lang); } catch (e) {}</script>
    <span class="kicker on-band">Paiement confirmé</span>
    <h1 id="h-merci">Merci pour votre achat&nbsp;!</h1>
    <p class="lede">Votre <?= h($prod['nom']) ?> est prêt. Téléchargez vos fichiers ci-dessous<?php if ($rk['email']): ?>&nbsp;; votre reçu a été envoyé à <strong><?= h($rk['email']) ?></strong><?php endif; ?>.</p>
  </div>
</section>
<section class="section" aria-labelledby="h-dl">
  <div class="wrap">
    <h2 id="h-dl" class="sr">Vos fichiers</h2>
    <ul class="dl-list">
      <?php foreach ($prod['fichiers'] as $key => $f): $ext = strtolower(pathinfo($f[0], PATHINFO_EXTENSION)); ?>
      <li class="dl-item">
        <span class="dl-ico dl-<?= h($ext) ?>" aria-hidden="true"><?= $ext === 'xlsx' ? 'XLSX' : 'PDF' ?></span>
        <span class="dl-name"><?= h($f[1]) ?></span>
        <a class="btn btn-mark" href="telecharger.php?session_id=<?= h($rk_id) ?>&amp;f=<?= h($key) ?>">Télécharger</a>
      </li>
      <?php endforeach; ?>
    </ul>
    <div class="dl-note">
      <p><strong>Gardez cette page dans vos favoris&nbsp;:</strong> ce lien vous permet de retélécharger vos fichiers plus tard.</p>
      <p>Un souci avec un fichier&nbsp;? <a class="link" href="contact.html">Écrivez-nous</a> avec l’adresse e-mail utilisée pour l’achat.</p>
    </div>
  </div>
</section>
<?php else: ?>
<section class="band page-hero" aria-labelledby="h-merci">
  <div class="wrap">
    <?php if ($rk['raison'] === 'impaye'): ?>
      <h1 id="h-merci">Paiement en cours de confirmation</h1>
      <p class="lede">Votre banque n’a pas encore confirmé le paiement. Actualisez cette page dans une minute&nbsp;: vos téléchargements apparaîtront ici.</p>
    <?php elseif (in_array($rk['raison'], ['config', 'stripe', 'limite'], true)): ?>
      <h1 id="h-merci">Merci pour votre achat&nbsp;!</h1>
      <p class="lede">Nous n’arrivons pas à afficher vos téléchargements pour le moment. Votre paiement est enregistré&nbsp;: actualisez la page dans quelques minutes, ou écrivez-nous et nous vous envoyons vos fichiers par e-mail.</p>
    <?php else: ?>
      <h1 id="h-merci">Commande introuvable</h1>
      <p class="lede">Ce lien ne correspond à aucun achat. Si vous avez payé, écrivez-nous avec l’adresse e-mail utilisée&nbsp;: nous vous envoyons vos fichiers.</p>
    <?php endif; ?>
    <div class="cta-row"><a class="btn btn-mark" href="contact.html">Nous contacter</a><a class="btn btn-line" href="guides.html">Voir les guides</a></div>
  </div>
</section>
<?php endif; ?>
</main>
<footer class="site-footer">
  <div class="wrap">
    <div>
      <a class="logo" href="index.html"><svg width="30" height="30" viewBox="0 0 194 194" aria-hidden="true"><rect class="lg-fr" x="9" y="9" width="176" height="176" fill="none" stroke-width="18"/><path class="lg-r" d="M45 156V55h28v25C78 72 90 58 99 55h29v29H96C84 85 75 95 73 107v49z"/><rect class="lg-dot" x="77" y="123" width="33" height="33"/></svg>renokito</a>
      <p>Des outils simples pour comparer vos devis et suivre vos travaux, conçus par un architecte.</p>
      <div class="foot-country"><span>Pays</span><div class="country" role="group" aria-label="Choisir le pays"><a href="../ch/guides.html" title="Suisse romande" hreflang="fr-CH" lang="fr-CH">CH</a><a href="index.html" aria-current="true" title="France">FR</a><a href="../us/guides.html" title="United States" hreflang="en-US" lang="en-US">US</a></div></div>
    </div>
    <div><h3>Produits</h3><ul>
      <li><a href="guide-3-devis.html">Guide « J’ai reçu 3 devis » (gratuit)</a></li>
      <li><a href="kit-chantier.html">Kit de suivi de chantier</a></li></ul></div>
    <div><h3>Aide</h3><ul>
      <li><a href="ressources.html">Ressources gratuites</a></li>
      <li><a href="guides.html#questions">Questions fréquentes</a></li>
      <li><a href="contact.html">Contact</a></li></ul></div>
    <div><h3>Informations</h3><ul>
      <li><a href="mentions-legales.html">Mentions légales</a></li>
      <li><a href="conditions-de-vente.html">Conditions de vente</a></li>
      <li><a href="confidentialite.html">Confidentialité</a></li></ul></div>
    <div class="legal"><span>© <span data-year>2026</span> renokito · Édition France</span><span>Prix en euros</span></div>
  </div>
</footer>
<div class="scrim" hidden></div>
<aside class="drawer" hidden aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="dr-title">
  <header><h2 id="dr-title">Votre panier</h2><button class="x" type="button" aria-label="Fermer">×</button></header>
  <div class="cart-empty" hidden>
    <p><strong>Votre panier est vide.</strong><br>Ajoutez le kit de suivi de chantier :</p>
    <div class="cart-picks"><button class="cart-pick" type="button" data-pick="kit"><span>Kit de suivi de chantier<small>Tableur Excel</small></span><b class="num">44 €</b></button></div>
    <a class="link" href="guide-3-devis.html#gratuit" style="margin-top:14px">Le guide « J’ai reçu 3 devis » est gratuit <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 6l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
  </div>
  <div class="cart-full">
  <div class="line-item"><div data-li-cover></div><div><strong data-li-name></strong><br><small data-li-kind style="color:var(--ink-soft)"></small><br><button class="li-remove" type="button" data-remove>Retirer</button></div><strong class="num" data-li-price></strong></div>
  <div class="offer-pack">
    <span class="hand">Petit conseil d’architecte</span>
    <strong>Vous avez le guide gratuit ?</strong>
    <p>Entrez le code imprimé dans le guide sur la page de paiement : −20 % sur le kit.</p>
    <a class="btn btn-ink btn-sm" href="guide-3-devis.html#gratuit">Recevoir le guide gratuit</a>
  </div>
  <div class="totals">
    <div class="t big"><span>Total</span><span class="num" data-total></span></div>
    <small>Fichiers à télécharger immédiatement après le paiement.</small>
    <button class="btn btn-mark btn-block" type="button" data-pay>Payer en toute sécurité</button>
    <p class="pay-msg" hidden role="status"></p>
    <p class="pay-note">Paiement sécurisé par carte. Aucun abonnement.</p>
  </div>
  </div>
</aside>
<div class="cookie-note" role="region" aria-label="Cookies" hidden><p><strong>Cookies.</strong> Ce site n’utilise aucun cookie publicitaire ni outil de mesure d’audience. Seuls votre pays et votre panier sont mémorisés dans votre navigateur, pour le bon fonctionnement du site. <a href="confidentialite.html#cookies">En savoir plus</a></p><button class="btn btn-ink btn-sm" type="button" data-cookie-ok>J’ai compris</button></div>
<script>window.RENOKITO={"currency": "€", "vat": 0.1, "thousands": " ", "decimal": ",", "dash": false, "symbolAfter": true, "round05": false, "products": {"kit": {"name": "Kit de suivi de chantier", "kind": "Tableur Excel", "price": 44, "cover": "<div class=\"cover cover--img \" aria-hidden=\"true\"><img src=\"../assets/covers/kit-fr-420.webp\" srcset=\"../assets/covers/kit-fr-420.webp 420w, ../assets/covers/kit-fr-840.webp 840w\" sizes=\"(max-width: 640px) 70vw, 320px\" width=\"420\" height=\"594\" alt=\"\" decoding=\"async\"></div>", "checkout": "https://buy.stripe.com/4gM3cw5APczt5cnabn43S0a"}}, "payPending": "Redirection vers la page de paiement sécurisée…", "copied": "Copié", "demoText": {"start": "Sur le papier, l’artisan B est le moins cher, avec {x} d’écart avec A. Cochez les postes qui manquent dans son devis.", "mid": "B reste devant, mais l’écart avec A n’est plus que de {x}. Continuez…", "flip": "Retournement : c’est maintenant {n} le moins cher, avec {x} de moins que B."}};</script>
<script src="../assets/site.js?v=3d22117e" defer></script>
</body>
</html>
