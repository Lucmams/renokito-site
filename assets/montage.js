/* renokito — maquettes de chantier en 3D pilotées par le défilement.
   Nécessite three.js (r128, chargé avant ce fichier). */
(function () {
  'use strict';
  var sections = document.querySelectorAll('[data-montage]');
  if (!sections.length) return;

  function hasGL() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }
  if (!window.THREE || !hasGL()) { sections.forEach(function (s) { s.classList.add('no3d'); }); return; }

  var T = window.THREE;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 860px)').matches;
  var EDGE = new T.LineBasicMaterial({ color: 0x16233F, transparent: true, opacity: 0.28 });

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function back(t) { t = clamp(t, 0, 1); var c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  /* ------------------------------------------------ constructeur de maquette */
  function Kit(group) { this.g = group; this.items = []; }
  Kit.prototype.mat = function (color, extra) {
    var o = { color: color, roughness: 0.82, metalness: 0 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new T.MeshStandardMaterial(o);
  };
  Kit.prototype.finish = function (mesh, geo, o) {
    mesh.castShadow = !(o && o.cast === false);
    mesh.receiveShadow = true;
    if (!(o && o.edges === false)) mesh.add(new T.LineSegments(new T.EdgesGeometry(geo), EDGE));
    ((o && o.parent) || this.g).add(mesh);
    return mesh;
  };
  // Boîte posée sur sa base (pivot en bas au centre).
  Kit.prototype.box = function (w, h, d, color, x, y, z, o) {
    var geo = new T.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0);
    var m = new T.Mesh(geo, (o && o.material) || this.mat(color, o && o.mat));
    m.position.set(x, y, z);
    return this.finish(m, geo, o);
  };
  Kit.prototype.cyl = function (r, h, color, x, y, z, o) {
    var geo = new T.CylinderGeometry(r, r, h, 20); geo.translate(0, h / 2, 0);
    var m = new T.Mesh(geo, (o && o.material) || this.mat(color, o && o.mat));
    m.position.set(x, y, z);
    return this.finish(m, geo, o || { edges: false });
  };
  // Conduite : une suite de segments qui « poussent » l'un après l'autre.
  Kit.prototype.pipe = function (pts, r, color, stage, delay, span) {
    var mat = this.mat(color, { roughness: 0.5 });
    var total = 0, lens = [];
    for (var i = 1; i < pts.length; i++) { var l = new T.Vector3().fromArray(pts[i]).distanceTo(new T.Vector3().fromArray(pts[i - 1])); lens.push(l); total += l; }
    var acc = 0;
    for (var j = 1; j < pts.length; j++) {
      var a = new T.Vector3().fromArray(pts[j - 1]), b = new T.Vector3().fromArray(pts[j]);
      var dir = b.clone().sub(a); var len = dir.length(); dir.normalize();
      var geo = new T.CylinderGeometry(r, r, len, 12); geo.translate(0, len / 2, 0);
      var m = new T.Mesh(geo, mat);
      m.position.copy(a);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      m.castShadow = true;
      this.g.add(m);
      var d = delay + (acc / total) * span;
      this.add(m, stage, d, 'grow', { dur: Math.max(0.12, (lens[j - 1] / total) * span + 0.05) });
      acc += len;
    }
  };
  Kit.prototype.add = function (obj, stage, delay, type, o) {
    var it = { o: obj, s: stage, d: delay || 0, type: type, dur: (o && o.dur) || 0.42,
      base: obj.position ? obj.position.clone() : null, off: o && o.off ? new T.Vector3().fromArray(o.off) : null,
      mat: o && o.mat, c0: o && o.c0 !== undefined ? new T.Color(o.c0) : null, c1: o && o.c1 !== undefined ? new T.Color(o.c1) : null,
      light: o && o.light, max: o && o.max };
    this.items.push(it);
    return obj;
  };
  Kit.prototype.update = function (p) {
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i], o = it.o;
      var t = (p - it.s - it.d) / it.dur, e;
      switch (it.type) {
        case 'out':
          e = ease(t); o.visible = e < 0.98;
          o.scale.setScalar(Math.max(1 - e, 0.001));
          o.position.y = it.base.y - e * 0.25;
          break;
        case 'grow':
        case 'rise':
          e = ease(t); o.visible = e > 0.002; o.scale.y = Math.max(e, 0.001);
          break;
        case 'drop':
          e = ease(t); o.visible = t > 0; o.position.y = it.base.y + (1 - e) * 2.4;
          break;
        case 'pop':
          e = back(t); o.visible = t > 0; o.scale.setScalar(Math.max(e, 0.001));
          break;
        case 'slide':
          e = ease(t); o.visible = t > 0; o.position.copy(it.base).addScaledVector(it.off, 1 - e);
          break;
        case 'paint':
          it.mat.color.copy(it.c0).lerp(it.c1, ease(t));
          break;
        case 'light':
          e = ease(t); it.light.intensity = e * it.max;
          if (it.mat) it.mat.emissiveIntensity = e;
          break;
      }
    }
  };

  /* ------------------------------------------------ la pièce commune */
  function room(k, wallColor) {
    k.box(3.24, 0.15, 2.64, 0xC4C9D0, 0, -0.15, 0);
    var wb = k.mat(wallColor), wl = k.mat(wallColor);
    k.box(3.24, 2.5, 0.12, null, 0, 0, -1.26, { material: wb });
    k.box(0.12, 2.5, 2.52, null, -1.56, 0, 0.06, { material: wl });
    return { back: wb, left: wl };
  }

  /* ------------------------------------------------ montage 1 : salle de bains */
  function bathroom(k) {
    var walls = room(k, 0xD3D6DB);
    var OLD = 0xE4D5B4;
    // État existant, démoli à l'étape 1
    k.add(k.box(3, 0.02, 2.4, 0x9A775A, 0, 0, 0, { edges: false }), 1, 0.3, 'out');
    k.add(k.box(3, 1.4, 0.03, 0xAE8462, 0, 0, -1.185), 1, 0.2, 'out');
    k.add(k.box(1.6, 0.55, 0.75, OLD, -0.7, 0.02, -0.825), 1, 0, 'out');
    k.add(k.box(0.14, 0.72, 0.14, OLD, 0.9, 0.02, -1.0), 1, 0.08, 'out');
    k.add(k.box(0.5, 0.16, 0.4, OLD, 0.9, 0.72, -1.0), 1, 0.05, 'out');
    k.add(k.box(0.6, 0.42, 0.38, OLD, -1.2, 0.02, 0.6), 1, 0.1, 'out');
    k.add(k.box(0.16, 0.36, 0.38, OLD, -1.42, 0.44, 0.6), 1, 0.12, 'out');

    // Étape 2 : réseaux
    var BLUE = 0x2F7FD1, RED = 0xD5483B, GREY = 0x8A94A6, ORANGE = 0xE8611A;
    k.pipe([[-1.44, 0.07, -1.1], [1.0, 0.07, -1.1]], 0.045, GREY, 2, 0, 0.3);
    k.pipe([[-1.44, 0.07, -1.1], [-1.44, 0.07, 0.6]], 0.045, GREY, 2, 0.1, 0.25);
    k.pipe([[-1.47, 0.25, 0.6], [-1.47, 0.25, -1.17], [1.3, 0.25, -1.17]], 0.024, BLUE, 2, 0.05, 0.45);
    k.pipe([[0.82, 0.25, -1.17], [0.82, 0.66, -1.17]], 0.024, BLUE, 2, 0.4, 0.12);
    k.pipe([[-0.3, 0.25, -1.17], [-0.3, 0.68, -1.17]], 0.024, BLUE, 2, 0.35, 0.12);
    k.pipe([[1.3, 0.34, -1.14], [-0.2, 0.34, -1.14]], 0.024, RED, 2, 0.1, 0.35);
    k.pipe([[0.92, 0.34, -1.14], [0.92, 0.66, -1.14]], 0.024, RED, 2, 0.42, 0.12);
    k.pipe([[-0.2, 0.34, -1.14], [-0.2, 0.68, -1.14]], 0.024, RED, 2, 0.45, 0.12);
    k.pipe([[1.4, 0.3, -1.17], [1.4, 2.05, -1.17], [0.85, 2.05, -1.17], [0.85, 1.92, -1.17]], 0.016, ORANGE, 2, 0.15, 0.4);
    k.pipe([[-1.47, 1.1, 1.05], [-1.47, 2.3, 1.05], [-1.47, 2.3, -0.1]], 0.016, ORANGE, 2, 0.2, 0.35);
    k.add(k.box(0.09, 0.09, 0.03, ORANGE, 1.4, 1.05, -1.18), 2, 0.4, 'pop');
    k.add(k.box(0.03, 0.12, 0.09, ORANGE, -1.48, 1.05, 1.05), 2, 0.45, 'pop');

    // Étape 3 : carrelage
    var i, j, n;
    for (i = 0; i < 10; i++) for (j = 0; j < 8; j++) {
      k.add(k.box(0.286, 0.02, 0.286, (i + j) % 2 ? 0xCFC9C0 : 0xD8D2C9, -1.35 + i * 0.3, 0, -1.05 + j * 0.3, { edges: false, cast: false }), 3, (i + j) / 16 * 0.32, 'drop', { dur: 0.3 });
    }
    for (n = 0; n < 40; n++) {
      var r = Math.floor(n / 10), c = n % 10;
      k.add(k.box(0.286, 0.286, 0.02, 0xF2F0EC, -1.35 + c * 0.3, 0.007 + r * 0.3, -1.19, { edges: false, cast: false }), 3, 0.3 + n / 40 * 0.3, 'pop', { dur: 0.22 });
    }
    for (n = 0; n < 32; n++) {
      var r2 = Math.floor(n / 8), c2 = n % 8;
      k.add(k.box(0.02, 0.286, 0.286, 0xF2F0EC, -1.49, 0.007 + r2 * 0.3, -1.05 + c2 * 0.3, { edges: false, cast: false }), 3, 0.35 + n / 32 * 0.3, 'pop', { dur: 0.22 });
    }

    // Étape 4 : équipements
    var WHITE = 0xFAFAF8, CHROME = 0xB8C2CC;
    k.add(k.box(1.7, 0.56, 0.75, WHITE, -0.65, 0.02, -0.825), 4, 0, 'drop');
    k.add(k.box(1.5, 0.012, 0.55, 0x9CC9E3, -0.65, 0.58, -0.825, { edges: false, cast: false }), 4, 0.05, 'drop');
    k.add(k.box(0.04, 0.22, 0.04, CHROME, -0.65, 0.58, -1.15), 4, 0.25, 'pop');
    k.add(k.box(0.02, 1.4, 0.7, null, 0.21, 0.58, -0.85, { material: k.mat(0xCFE6F2, { transparent: true, opacity: 0.35 }), cast: false }), 4, 0.15, 'rise');
    k.add(k.box(0.9, 0.45, 0.45, 0x9E6E47, 0.85, 0.4, -0.975), 4, 0.2, 'slide', { off: [0, 0, 1.2] });
    k.add(k.box(0.94, 0.07, 0.48, WHITE, 0.85, 0.85, -0.96), 4, 0.3, 'drop');
    k.add(k.box(0.04, 0.18, 0.04, CHROME, 0.85, 0.92, -1.12), 4, 0.42, 'pop');
    k.add(k.box(0.8, 0.75, 0.02, 0xCFE0EA, 0.85, 1.15, -1.185, { mat: { roughness: 0.2, metalness: 0.3 } }), 4, 0.35, 'rise');
    k.add(k.box(0.55, 0.34, 0.38, WHITE, -1.22, 0.3, 0.6), 4, 0.3, 'slide', { off: [0.9, 0, 0] });
    k.add(k.box(0.02, 0.16, 0.24, CHROME, -1.485, 0.95, 0.6), 4, 0.45, 'pop');
    k.add(k.box(0.04, 0.9, 0.5, 0x2A3C63, -1.47, 0.4, -0.12), 4, 0.4, 'rise');

    // Étape 5 : peinture et finitions
    k.add({}, 5, 0, 'paint', { mat: walls.back, c0: 0xD3D6DB, c1: 0xB4C6B0, dur: 0.5 });
    k.add({}, 5, 0.05, 'paint', { mat: walls.left, c0: 0xD3D6DB, c1: 0xC2D0BE, dur: 0.5 });
    var barMat = k.mat(0xFFF4E2, { emissive: 0xFFD9A8, emissiveIntensity: 0 });
    k.add(k.box(0.6, 0.05, 0.07, null, 0.85, 1.95, -1.16, { material: barMat }), 5, 0.1, 'pop');
    var lamp = new T.PointLight(0xFFD9A8, 0, 4.5); lamp.position.set(0.85, 1.8, -0.6); k.g.add(lamp);
    k.add({}, 5, 0.2, 'light', { light: lamp, max: 1.1, mat: barMat });
    var plant = new T.Group(); plant.position.set(1.25, 0.02, 0.85);
    k.cyl(0.12, 0.28, 0xC8613A, 0, 0, 0, { parent: plant, edges: false });
    var leaves = new T.Mesh(new T.IcosahedronGeometry(0.22, 1), k.mat(0x5E8F5A, { flatShading: true })); leaves.position.y = 0.46; leaves.castShadow = true; plant.add(leaves);
    k.g.add(plant); k.add(plant, 5, 0.25, 'drop');
    k.add(k.box(0.7, 0.015, 0.45, 0xF0B48A, -0.6, 0.022, -0.2, { edges: false }), 5, 0.3, 'drop');
    k.add(k.box(0.07, 0.42, 0.44, 0xFFFFFF, -1.43, 0.85, -0.12), 5, 0.35, 'drop');
  }

  /* ------------------------------------------------ montage 2 : cuisine */
  function kitchen(k) {
    var walls = room(k, 0xC5C8CC);
    k.box(3, 0.02, 2.4, 0xD9C3A5, 0, 0, 0, { edges: false });
    var BLUE = 0x2F7FD1, RED = 0xD5483B, GREY = 0x8A94A6, ORANGE = 0xE8611A;
    var NAVY = 0x2A3C63, OAK = 0xC9A27A, STEEL = 0xB8C2CC, DARK = 0x1E2430;

    // Étape 1 : réseaux
    k.pipe([[-1.44, 0.07, -1.12], [-0.6, 0.07, -1.12]], 0.04, GREY, 1, 0, 0.25);
    k.pipe([[-1.47, 0.28, -1.17], [-0.65, 0.28, -1.17], [-0.65, 0.6, -1.17]], 0.022, BLUE, 1, 0.05, 0.35);
    k.pipe([[-1.47, 0.36, -1.14], [-0.55, 0.36, -1.14], [-0.55, 0.6, -1.14]], 0.022, RED, 1, 0.1, 0.35);
    k.pipe([[1.45, 0.3, -1.17], [1.45, 1.1, -1.17], [-1.2, 1.1, -1.17]], 0.016, ORANGE, 1, 0.1, 0.4);
    k.pipe([[0, 0.3, -1.17], [0, 0.5, -1.17]], 0.016, ORANGE, 1, 0.3, 0.12);
    k.pipe([[0.15, 1.1, -1.17], [0.15, 2.3, -1.17]], 0.016, ORANGE, 1, 0.35, 0.2);
    [-1.0, -0.2, 0.5].forEach(function (x, i) { k.add(k.box(0.09, 0.09, 0.03, ORANGE, x, 1.05, -1.18), 1, 0.4 + i * 0.05, 'pop'); });

    // Étape 2 : meubles bas
    [-1.2, -0.6, 0, 0.6].forEach(function (x, i) {
      k.add(k.box(0.52, 0.1, 0.52, 0x1C2741, x, 0, -0.9), 2, i * 0.08, 'drop');
      k.add(k.box(0.58, 0.72, 0.58, NAVY, x, 0.1, -0.91), 2, 0.05 + i * 0.08, 'drop');
    });
    [-0.32, 0.28].forEach(function (z, i) {
      k.add(k.box(0.52, 0.1, 0.52, 0x1C2741, -1.21, 0, z), 2, 0.35 + i * 0.08, 'drop');
      k.add(k.box(0.58, 0.72, 0.58, NAVY, -1.21, 0.1, z), 2, 0.4 + i * 0.08, 'drop');
    });
    k.add(k.box(1.3, 0.82, 0.68, NAVY, 0.45, 0.02, 0.62), 2, 0.5, 'slide', { off: [0, 0, 1.5] });

    // Étape 3 : plan de travail et crédence
    k.add(k.box(2.44, 0.04, 0.62, OAK, -0.3, 0.82, -0.91), 3, 0, 'drop');
    k.add(k.box(0.62, 0.04, 1.2, OAK, -1.21, 0.82, -0.02), 3, 0.08, 'drop');
    k.add(k.box(1.42, 0.04, 0.8, OAK, 0.45, 0.84, 0.62), 3, 0.15, 'drop');
    for (var n = 0; n < 48; n++) {
      var r = Math.floor(n / 8), c = n % 8;
      k.add(k.box(0.29, 0.09, 0.015, r % 2 ? 0xF3F1EC : 0xEAE7E0, -1.35 + c * 0.3 + (r % 2 ? 0.0 : 0.0), 0.87 + r * 0.1, -1.19, { edges: false, cast: false }), 3, 0.25 + n / 48 * 0.35, 'pop', { dur: 0.2 });
    }

    // Étape 4 : meubles hauts et appareils
    [-1.2, -0.6, 0.6].forEach(function (x, i) { k.add(k.box(0.58, 0.7, 0.35, 0xEDEFF2, x, 1.5, -1.025), 4, i * 0.08, 'drop'); });
    k.add(k.box(0.6, 0.12, 0.48, STEEL, 0, 1.62, -0.96), 4, 0.25, 'drop');
    k.add(k.box(0.26, 0.76, 0.26, STEEL, 0, 1.74, -1.07), 4, 0.3, 'rise');
    k.add(k.box(0.55, 0.012, 0.5, DARK, 0, 0.86, -0.9, { edges: false }), 4, 0.2, 'pop');
    k.add(k.box(0.54, 0.46, 0.02, DARK, 0, 0.24, -0.61), 4, 0.3, 'pop');
    k.add(k.box(0.46, 0.014, 0.38, STEEL, -0.6, 0.86, -0.9, { edges: false }), 4, 0.35, 'pop');
    k.add(k.box(0.03, 0.26, 0.03, STEEL, -0.6, 0.86, -1.12), 4, 0.4, 'pop');
    k.add(k.box(0.6, 2.1, 0.62, 0xE3E6EA, 1.2, 0, -0.91), 4, 0.15, 'slide', { off: [0, 0, 1.6] });

    // Étape 5 : peinture, luminaires, tabourets
    k.add({}, 5, 0, 'paint', { mat: walls.back, c0: 0xC5C8CC, c1: 0xEDE4D6, dur: 0.5 });
    k.add({}, 5, 0.05, 'paint', { mat: walls.left, c0: 0xC5C8CC, c1: 0xE4DACB, dur: 0.5 });
    var bulb = k.mat(0xFFF4E2, { emissive: 0xFFD9A8, emissiveIntensity: 0 });
    [0.15, 0.75].forEach(function (x, i) {
      var lampG = new T.Group(); lampG.position.set(x, 1.55, 0.62);
      k.box(0.008, 0.95, 0.008, 0x16233F, 0, 0.18, 0, { parent: lampG, edges: false });
      var shade = new T.Mesh(new T.ConeGeometry(0.15, 0.18, 24, 1, true), k.mat(0xE8611A, { side: T.DoubleSide }));
      shade.position.y = 0.09; shade.castShadow = true; lampG.add(shade);
      var b = new T.Mesh(new T.SphereGeometry(0.05, 16, 12), bulb); b.position.y = 0.02; lampG.add(b);
      k.g.add(lampG); k.add(lampG, 5, 0.1 + i * 0.08, 'drop');
    });
    var pl = new T.PointLight(0xFFD9A8, 0, 4); pl.position.set(0.45, 1.4, 0.62); k.g.add(pl);
    k.add({}, 5, 0.3, 'light', { light: pl, max: 1.0, mat: bulb });
    [0.15, 0.75].forEach(function (x, i) {
      var st = new T.Group(); st.position.set(x, 0.02, 1.15);
      k.cyl(0.17, 0.05, OAK, 0, 0.62, 0, { parent: st, edges: false });
      [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].forEach(function (l) { k.box(0.03, 0.62, 0.03, 0x16233F, l[0], 0, l[1], { parent: st, edges: false }); });
      k.g.add(st); k.add(st, 5, 0.35 + i * 0.08, 'drop');
    });
    var bowl = k.cyl(0.13, 0.07, 0xF2F0EC, 0.45, 0.88, 0.62); k.add(bowl, 5, 0.45, 'drop');
  }

  var BUILDERS = { sdb: bathroom, cuisine: kitchen };

  /* ------------------------------------------------ une section = une maquette */
  function Montage(section) {
    this.sec = section;
    this.sticky = section.querySelector('.m-sticky');
    this.box = section.querySelector('.m-canvas');
    this.canvas = this.box.querySelector('canvas');
    this.steps = section.querySelectorAll('.m-steps > li');
    this.dots = section.querySelectorAll('.m-dots i');
    this.rows = section.querySelectorAll('[data-at]');
    this.total = section.querySelector('.m-total');
    this.N = this.steps.length;
    this.p = 0; this.target = 0; this.rot = 0; this.rotTarget = 0; this.active = -1;
    this.visible = false;

    var r = this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;

    var sc = this.scene = new T.Scene();
    this.cam = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 60);
    this.cam.position.set(6.5, 5.6, 7.5); this.cam.lookAt(0, 0.95, 0);

    sc.add(new T.HemisphereLight(0xFFFFFF, 0xAEB6C4, 0.78));
    var sun = new T.DirectionalLight(0xFFFFFF, 0.72);
    sun.position.set(4.5, 8, 5); sun.castShadow = true;
    sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    var sh = sun.shadow.camera; sh.left = -5; sh.right = 5; sh.top = 5; sh.bottom = -5; sh.near = 1; sh.far = 20;
    sun.shadow.bias = -0.0008;
    sc.add(sun);
    var ground = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ opacity: 0.14 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.15; ground.receiveShadow = true; sc.add(ground);

    this.model = new T.Group(); sc.add(this.model);
    this.kit = new Kit(this.model);
    BUILDERS[section.dataset.montage](this.kit);
    this.kit.update(0);

    this.resize();
    this.bind();
  }
  Montage.prototype.resize = function () {
    var w = this.box.clientWidth, h = this.box.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    var aspect = w / h;
    var H = Math.max(5.2, 6.6 / aspect);
    this.cam.left = -H * aspect / 2; this.cam.right = H * aspect / 2; this.cam.top = H / 2; this.cam.bottom = -H / 2;
    this.cam.updateProjectionMatrix();
    this.dirty = true;
  };
  Montage.prototype.measure = function () {
    var rect = this.sec.getBoundingClientRect();
    var dist = this.sec.offsetHeight - this.sticky.offsetHeight;
    var prog = dist > 0 ? clamp(-rect.top / dist, 0, 1) : 0;
    this.target = prog * (this.N - 1 + 0.9);
  };
  Montage.prototype.bind = function () {
    var self = this, dragging = false, lastX = 0;
    this.canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; self.canvas.classList.add('grabbing'); });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      self.rotTarget = clamp(self.rotTarget + (e.clientX - lastX) * 0.008, -1.1, 1.1); lastX = e.clientX;
    });
    window.addEventListener('pointerup', function () { dragging = false; self.canvas.classList.remove('grabbing'); });
    this.canvas.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { self.rotTarget = clamp(self.rotTarget - 0.2, -1.1, 1.1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { self.rotTarget = clamp(self.rotTarget + 0.2, -1.1, 1.1); e.preventDefault(); }
    });
    if ('ResizeObserver' in window) new ResizeObserver(function () { self.resize(); }).observe(this.box);
    else window.addEventListener('resize', function () { self.resize(); });
  };
  Montage.prototype.ui = function () {
    var a = clamp(Math.floor(this.p + 0.1), 0, this.N - 1);
    if (a !== this.active) {
      this.active = a;
      this.steps.forEach(function (li, i) { li.classList.toggle('on', i === a); li.setAttribute('aria-hidden', String(i !== a)); });
      this.dots.forEach(function (d, i) { d.classList.toggle('on', i <= a); });
    }
    var p = this.p;
    this.rows.forEach(function (row) { row.classList.toggle('is-done', p >= Number(row.dataset.at) + 0.55); });
    if (this.total) this.total.classList.toggle('is-done', p >= this.N - 1 + 0.55);
  };
  Montage.prototype.frame = function () {
    this.measure();
    var dp = this.target - this.p;
    this.p = reduce ? this.target : this.p + dp * 0.14;
    if (Math.abs(dp) < 0.0005) this.p = this.target;
    var dr = this.rotTarget - this.rot;
    this.rot += dr * 0.12;
    var moving = Math.abs(dp) > 0.0005 || Math.abs(dr) > 0.0005;
    if (moving || this.dirty) {
      this.kit.update(this.p);
      this.model.rotation.y = -0.12 - this.p * 0.035 + this.rot;
      this.renderer.render(this.scene, this.cam);
      this.ui();
      this.dirty = false;
    }
  };

  var list = [];
  sections.forEach(function (s) {
    try { list.push(new Montage(s)); }
    catch (e) { s.classList.add('no3d'); }
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        list.forEach(function (m) { if (m.sec === en.target) { m.visible = en.isIntersecting; m.dirty = true; } });
      });
    }, { rootMargin: '200px 0px' });
    list.forEach(function (m) { io.observe(m.sec); });
  } else { list.forEach(function (m) { m.visible = true; }); }
  function loop() {
    for (var i = 0; i < list.length; i++) if (list[i].visible) list[i].frame();
    requestAnimationFrame(loop);
  }
  list.forEach(function (m) { m.dirty = true; m.frame(); });
  requestAnimationFrame(loop);
})();
