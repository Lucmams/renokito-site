<?php
require __DIR__ . '/../_prive/rk-lib.php';
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');
$rk_id = (string)($_GET['session_id'] ?? '');
$rk = rk_verify($rk_id);
?>
<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">

<title>Thank you for your purchase | renokito</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Download your renokito files.">
<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='-12%20-12%20218%20218'%3E%3Crect%20x='-12'%20y='-12'%20width='218'%20height='218'%20rx='28'%20fill='%231B304A'/%3E%3Crect%20x='9'%20y='9'%20width='176'%20height='176'%20fill='none'%20stroke='%23F4EFE6'%20stroke-width='18'/%3E%3Cpath%20d='M45%20156V55h28v25C78%2072%2090%2058%2099%2055h29v29H96C84%2085%2075%2095%2073%20107v49z'%20fill='%23F4EFE6'/%3E%3Crect%20x='77'%20y='123'%20width='33'%20height='33'%20fill='%23E8743B'/%3E%3C/svg%3E">
<link rel="preload" href="../assets/fonts/archivo-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/site.css?v=cd5227d6">
</head>
<body>
<header class="site-header">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="renokito, home"><svg width="30" height="30" viewBox="0 0 194 194" aria-hidden="true"><rect class="lg-fr" x="9" y="9" width="176" height="176" fill="none" stroke-width="18"/><path class="lg-r" d="M45 156V55h28v25C78 72 90 58 99 55h29v29H96C84 85 75 95 73 107v49z"/><rect class="lg-dot" x="77" y="123" width="33" height="33"/></svg>renokito</a>
    <nav class="menu" id="menu" aria-label="Main navigation"><a href="index.html">Home</a><a href="guides.html" aria-current="page">Guides</a><a href="gallery.html">Gallery</a><a href="contact.html">Contact</a></nav>
    <div class="head-tools">
      <a class="btn btn-mark btn-cart" href="guides.html" data-cart aria-label="Open cart" title="Open cart"><svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 3h2.2l2 9.2a1.2 1.2 0 0 0 1.2.9h7.7a1.2 1.2 0 0 0 1.2-.9L17.6 6H5.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="16.6" r="1.4" fill="currentColor"/><circle cx="14.6" cy="16.6" r="1.4" fill="currentColor"/></svg><span class="cart-count" hidden>1</span></a>
      <button class="burger" type="button" aria-controls="menu" aria-expanded="false" aria-label="Open menu"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>
<main id="contenu">
<?php if ($rk['ok']): $prod = rk_catalog()[$rk['edition']][$rk['produit']]; ?>
<section class="band page-hero" aria-labelledby="h-merci">
  <div class="wrap">
    <script>try { localStorage.removeItem('rk-cart-' + document.documentElement.lang); } catch (e) {}</script>
    <span class="kicker on-band">Payment confirmed</span>
    <h1 id="h-merci">Thank you for your purchase!</h1>
    <p class="lede">Your <?= h($prod['nom']) ?> is ready. Download your files below<?php if ($rk['email']): ?>; your receipt was sent to <strong><?= h($rk['email']) ?></strong><?php endif; ?>.</p>
  </div>
</section>
<section class="section" aria-labelledby="h-dl">
  <div class="wrap">
    <h2 id="h-dl" class="sr">Your files</h2>
    <ul class="dl-list">
      <?php foreach ($prod['fichiers'] as $key => $f): $ext = strtolower(pathinfo($f[0], PATHINFO_EXTENSION)); ?>
      <li class="dl-item">
        <span class="dl-ico dl-<?= h($ext) ?>" aria-hidden="true"><?= $ext === 'xlsx' ? 'XLSX' : 'PDF' ?></span>
        <span class="dl-name"><?= h($f[1]) ?></span>
        <a class="btn btn-mark" href="telecharger.php?session_id=<?= h($rk_id) ?>&amp;f=<?= h($key) ?>">Download</a>
      </li>
      <?php endforeach; ?>
    </ul>
    <div class="dl-note">
      <p><strong>Bookmark this page:</strong> this link lets you download your files again later.</p>
      <p>Trouble with a file? <a class="link" href="contact.html">Email us</a> from the address you used at checkout.</p>
    </div>
  </div>
</section>
<?php else: ?>
<section class="band page-hero" aria-labelledby="h-merci">
  <div class="wrap">
    <?php if ($rk['raison'] === 'impaye'): ?>
      <h1 id="h-merci">Confirming your payment</h1>
      <p class="lede">Your bank hasn’t confirmed the payment yet. Refresh this page in a minute: your downloads will appear here.</p>
    <?php elseif (in_array($rk['raison'], ['config', 'stripe', 'limite'], true)): ?>
      <h1 id="h-merci">Thank you for your purchase!</h1>
      <p class="lede">We can’t show your downloads right now. Your payment is recorded: refresh the page in a few minutes, or email us and we’ll send you your files.</p>
    <?php else: ?>
      <h1 id="h-merci">Order not found</h1>
      <p class="lede">This link doesn’t match any purchase. If you paid, email us from the address you used at checkout and we’ll send you your files.</p>
    <?php endif; ?>
    <div class="cta-row"><a class="btn btn-mark" href="contact.html">Contact us</a><a class="btn btn-line" href="guides.html">See the guides</a></div>
  </div>
</section>
<?php endif; ?>
</main>
<footer class="site-footer">
  <div class="wrap">
    <div>
      <a class="logo" href="index.html"><svg width="30" height="30" viewBox="0 0 194 194" aria-hidden="true"><rect class="lg-fr" x="9" y="9" width="176" height="176" fill="none" stroke-width="18"/><path class="lg-r" d="M45 156V55h28v25C78 72 90 58 99 55h29v29H96C84 85 75 95 73 107v49z"/><rect class="lg-dot" x="77" y="123" width="33" height="33"/></svg>renokito</a>
      <p>Simple tools to compare contractor quotes and keep your remodel on track, designed by an architect.</p>
      <div class="foot-country"><span>Country</span><div class="country" role="group" aria-label="Choose your country"><a href="../ch/guides.html" title="Suisse romande" hreflang="fr-CH" lang="fr-CH">CH</a><a href="../fr/guides.html" title="France" hreflang="fr-FR" lang="fr-FR">FR</a><a href="index.html" aria-current="true" title="United States">US</a></div></div>
    </div>
    <div><h3>Products</h3><ul>
      <li><a href="guide-3-quotes.html">“I Got 3 Quotes” guide (free)</a></li>
      <li><a href="renovation-tracker.html">Renovation Project Tracker</a></li></ul></div>
    <div><h3>Help</h3><ul>
      <li><a href="resources.html">Free resources</a></li>
      <li><a href="guides.html#questions">FAQ</a></li>
      <li><a href="contact.html">Contact</a></li></ul></div>
    <div><h3>Information</h3><ul>
      <li><a href="legal-notice.html">Legal notice</a></li>
      <li><a href="terms.html">Terms of sale</a></li>
      <li><a href="privacy.html">Privacy</a></li></ul></div>
    <div class="legal"><span>© <span data-year>2026</span> renokito · U.S. Edition</span><span>Prices in US dollars</span></div>
  </div>
</footer>
<div class="scrim" hidden></div>
<aside class="drawer" hidden aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="dr-title">
  <header><h2 id="dr-title">Your cart</h2><button class="x" type="button" aria-label="Close">×</button></header>
  <div class="cart-empty" hidden>
    <p><strong>Your cart is empty.</strong><br>Add the Renovation Project Tracker:</p>
    <div class="cart-picks"><button class="cart-pick" type="button" data-pick="kit"><span>Renovation Project Tracker<small>Excel workbook</small></span><b class="num">$49</b></button></div>
    <a class="link" href="guide-3-quotes.html#gratuit" style="margin-top:14px">The “I Got 3 Quotes” guide is free <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 6l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
  </div>
  <div class="cart-full">
  <div class="line-item"><div data-li-cover></div><div><strong data-li-name></strong><br><small data-li-kind style="color:var(--ink-soft)"></small><br><button class="li-remove" type="button" data-remove>Remove</button></div><strong class="num" data-li-price></strong></div>
  <div class="offer-pack">
    <span class="hand">A tip from the architect</span>
    <strong>Got the free guide?</strong>
    <p>Enter the code printed in the guide at checkout: 20% off the tracker.</p>
    <a class="btn btn-ink btn-sm" href="guide-3-quotes.html#gratuit">Get the free guide</a>
  </div>
  <div class="totals">
    <div class="t big"><span>Total</span><span class="num" data-total></span></div>
    <small>Download your files right after payment.</small>
    <button class="btn btn-mark btn-block" type="button" data-pay>Pay securely</button>
    <p class="pay-msg" hidden role="status"></p>
    <p class="pay-note">Secure card payment. No subscription.</p>
  </div>
  </div>
</aside>
<script>window.RENOKITO={"currency": "$", "vat": 0, "thousands": ",", "decimal": ".", "dash": false, "tight": true, "round05": false, "products": {"kit": {"name": "Renovation Project Tracker", "kind": "Excel workbook", "price": 49, "cover": "<div class=\"cover cover--img \" aria-hidden=\"true\"><img src=\"../assets/covers/kit-us-420.webp\" srcset=\"../assets/covers/kit-us-420.webp 420w, ../assets/covers/kit-us-840.webp 840w\" sizes=\"(max-width: 640px) 70vw, 320px\" width=\"420\" height=\"594\" alt=\"\" decoding=\"async\"></div>", "checkout": "https://buy.stripe.com/fZudRa0gv42XeMX1ER43S0b"}}, "payPending": "Taking you to the secure checkout…", "copied": "Copied", "demoText": {"start": "On paper, contractor B is the cheapest, {x} below A. Check the items missing from B’s quote.", "mid": "B is still ahead, but only by {x} now. Keep going…", "flip": "Plot twist: {n} is now the cheapest, {x} less than B."}};</script>
<script src="../assets/site.js?v=3d22117e" defer></script>
</body>
</html>
