// r2 a2-boss-mampfen · Krümel-Regie (window.FOOD): Kau-Kurve, Bilder vorwärmen und fliegende Krümel mit Schwerkraft,
// Abprallen (Lippe/Kinn) und Drehen. Alle Zahlen in js/config.js CONFIG.food. Wird von js/app.js benutzt (Boss, Kauen, Putzen).
// „Weniger Bewegung“: keine fliegenden Krümel (burst tut dann nichts).
(function () {
  'use strict';
  const C = () => (window.CONFIG && CONFIG.food) || {};
  const NS = 'http://www.w3.org/2000/svg';
  const f = (v) => (Math.abs(v) < 10 ? Math.round(v * 1e4) / 1e4 : Math.round(v * 100) / 100);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const art = () => window.BOSS_ART || {};
  // Kau-Kurve: weich auf (45 %), hart zu (25 %), kurz mahlen (30 %) → 0 = zu, 1 = auf
  const chewK = (r) => (r < 0.45 ? Math.sin((r / 0.45) * Math.PI / 2) : r < 0.7 ? 1 - Math.pow((r - 0.45) / 0.25, 3) : 0);
  // Backe der Kau-Seite: bläht langsam (bis 0,4), beim Zubeißen springt sie voll auf (mit kleinem Überschwingen)
  const outBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const bulgeK = (r) => (r < 0.7 ? 0.4 * Math.sin((r / 0.7) * Math.PI / 2) : 0.4 + 0.6 * outBack(Math.min(1, (r - 0.7) / 0.3)));
  // Bilder (Daten-Adressen aus js/boss-art.js) einmal entpacken, damit das erste Zeigen im Boss nicht ruckelt
  const warmed = new Set();
  function warm(names) {
    const A = art(); prewarm();
    (names || Object.keys(A)).forEach((n) => {
      const a = A[n]; if (!a || warmed.has(n)) return; warmed.add(n);
      try { const im = new Image(); im.src = a.src; if (im.decode) im.decode().catch(() => { /* egal */ }); } catch (e) { /* egal */ }
    });
  }
  // ---------- fliegende Krümel ----------
  const layers = { out: null, in: null }; // out = Bühne (Bildschirm-Punkte), in = im Mund (Mund-Punkte, verschwindet hinter dem Mundrand)
  const live = [];
  const pool = { out: [], in: [] };
  const CRUMB_IMGS = ['kruemelSchoko', 'kruemelKeks', 'zucker', 'streusel', 'splitter'];
  function attach(outLayer, inLayer) { layers.out = outLayer; if (inLayer) layers.in = inLayer; }
  // Pool vorbauen: so viele Knoten wie Krümel gleichzeitig fliegen dürfen, schon mit den Krümel-Bildern belegt (unsichtbar) –
  // so wird beim ersten „HAPPS!“ nichts neu gebaut oder entpackt (vorher ein langes Bild genau in diesem Moment)
  function prewarm() {
    if (!layers.out || pool.out.length + live.length >= 12) return;
    const A = art(), n = Math.min(C().crumbsMax || 24, 24);
    for (let i = pool.out.length; i < n; i++) { const nd = make(), a = A[CRUMB_IMGS[i % CRUMB_IMGS.length]]; layers.out.appendChild(nd.g); if (a) { nd.im.setAttribute('href', a.src); nd.href = a.src; nd.im.setAttribute('width', 16); nd.im.setAttribute('height', 16); }
      nd.g.setAttribute('opacity', 0); nd.g.setAttribute('transform', 'translate(-50,-50)'); pool.out.push(nd); }
  }
  const make = () => { const g = document.createElementNS(NS, 'g'); const im = document.createElementNS(NS, 'image'); im.setAttribute('preserveAspectRatio', 'none');
    const pa = document.createElementNS(NS, 'path'); g.appendChild(im); g.appendChild(pa); return { g, im, pa, href: null }; };
  function node(where) {
    const P = pool[where];
    const n = P.pop() || make();
    if (n.g.parentNode !== layers[where]) layers[where].appendChild(n.g);
    return n;
  }
  function free(p) { p.n.g.setAttribute('opacity', 0); p.n.g.setAttribute('transform', 'translate(-50,-50)'); pool[p.where].push(p.n); } // unsichtbar, aber nicht ausgehängt (kein Neu-Aufbau beim nächsten Krümel)
  // ein Krümel: { x, y, vx, vy, g, vr, r, life, img | fill, w, floor, rest, fric, where }
  function add(o) {
    const where = o.where === 'in' && layers.in ? 'in' : 'out';
    if (!layers[where]) return null;
    const cap = Math.min(C().crumbsMax || 24, (window.CONFIG && CONFIG.particlesMax) || 40);
    while (live.length >= cap) free(live.shift());
    const n = node(where), A = art(), a = o.img && A[o.img];
    if (a) {
      const w = o.w || a.w, h = (a.h * w) / a.w;
      if (n.href !== a.src) { n.im.setAttribute('href', a.src); n.href = a.src; }
      n.im.setAttribute('x', f(-w / 2)); n.im.setAttribute('y', f(-h / 2)); n.im.setAttribute('width', f(w)); n.im.setAttribute('height', f(h));
      n.im.removeAttribute('display'); n.pa.setAttribute('display', 'none');
    } else {
      const s = o.s || 3;
      n.pa.setAttribute('d', `M0,${f(-s)} L${f(s * 0.9)},${f(s * 0.6)} L${f(-s * 0.8)},${f(s * 0.7)} Z`);
      n.pa.setAttribute('fill', o.fill || '#F6EFE2'); n.pa.setAttribute('stroke', o.stroke || 'none'); n.pa.setAttribute('stroke-width', 0.8);
      n.pa.removeAttribute('display'); n.im.setAttribute('display', 'none');
    }
    const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: C().gravity || 1500, vr: 0, r: 0, t: 0, life: 900, floor: 1e9, rest: C().bounce || 0.38, fric: C().friction || 0.75, bounces: 0, k: 1, fadeIn: 0 }, o, { n, where });
    live.push(p); draw(p); return p;
  }
  // mehrere Krümel an einer Stelle: dir = −1 links, 1 rechts, 0 beide; o.imgs = Bilder (sonst Krümel-Bilder), o.fill = Dreiecke in dieser Farbe
  function burst(x, y, o = {}) {
    if (window.G && G.reduced && G.reduced()) return [];
    const out = [], n = o.n == null ? 4 : o.n, imgs = o.imgs || CRUMB_IMGS;
    for (let i = 0; i < n; i++) {
      const d = o.dir ? o.dir : (i % 2 ? 1 : -1), pw = o.power || 1;
      const sp = o.speed || [40, 130], up = o.up || [260, 420];
      out.push(add({ x: x + rnd(-3, 3), y: y + rnd(-3, 3), vx: d * rnd(sp[0], sp[1]) * pw, vy: -rnd(up[0], up[1]) * pw, vr: d * rnd(300, 800), r: rnd(0, 360),
        img: o.fill ? null : imgs[Math.floor(Math.random() * imgs.length)], fill: o.fill ? o.fill[i % o.fill.length] : null, stroke: o.stroke, s: o.fill ? rnd(2.4, 4.6) : 0,
        w: rnd((o.w || [13, 21])[0], (o.w || [13, 21])[1]), life: rnd((o.life || [900, 1200])[0], (o.life || [900, 1200])[1]), floor: o.floor == null ? 1e9 : o.floor,
        g: o.g || C().gravity || 1500, where: o.where || 'out', fadeIn: o.fadeIn || 0 }));
    }
    return out.filter(Boolean);
  }
  function draw(p) {
    const u = p.t / p.life, op = (p.fadeIn ? Math.min(1, p.t / p.fadeIn) : 1) * (u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3));
    p.n.g.setAttribute('transform', `translate(${f(p.x)},${f(p.y)}) rotate(${f(p.r)}) scale(${f(p.k)})`);
    p.n.g.setAttribute('opacity', f(op));
  }
  function step(dt) {
    if (!live.length) return;
    const s = Math.min(dt, 50) / 1000;
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i]; p.t += dt;
      if (p.t >= p.life) { free(p); live.splice(i, 1); continue; }
      p.vy += p.g * s; p.x += p.vx * s; p.y += p.vy * s; p.r += p.vr * s;
      if (p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy = -p.vy * p.rest; p.vx *= p.fric; p.vr *= 0.6; p.bounces++; if (p.bounces > 1) p.floor = 1e9; } // einmal (zweimal) abprallen, dann fällt er aus dem Bild
      draw(p);
    }
  }
  // ---------- Nachbesserung A2K-02/04: Krümel, die irgendwo LANDEN und KLEBEN bleiben (Unterlippe, Mundrand) ----------
  // Statt frei durchs Bild zu fliegen: kommt aus dem Mundwinkel, fliegt einen kurzen Bogen auf seinen Landeplatz, staucht beim Aufsetzen,
  // bekommt einen Kontakt-Schatten und bleibt dort kleben – der Landeplatz wird jedes Bild neu gefragt (at()), so reitet der Krümel mit,
  // wenn sich Lippe/Mund bewegen. Weg geht er erst mit release(): „suck“ = wird zurück in den Mund gesaugt, „fall“ = fällt herunter.
  // o = { img, w, r (Drehung am Ende), from: {x,y}, at: () => ({x,y}), ms (Flug), arc (Bogenhöhe), layer (SVG-Gruppe) }
  const riders = [];
  function stick(o) {
    if ((window.G && G.reduced && G.reduced()) || !o.layer) return null;
    const A = art(), a = A[o.img]; if (!a) return null;
    const w = o.w || a.w, h = (a.h * w) / a.w;
    const g = document.createElementNS(NS, 'g'), sh = document.createElementNS(NS, 'ellipse'), im = document.createElementNS(NS, 'image');
    sh.setAttribute('cx', 0); sh.setAttribute('cy', f(h * 0.42)); sh.setAttribute('rx', f(w * 0.46)); sh.setAttribute('ry', f(Math.max(2.2, h * 0.16))); sh.setAttribute('fill', '#1A060C'); sh.setAttribute('opacity', 0);
    im.setAttribute('href', a.src); im.setAttribute('preserveAspectRatio', 'none');
    im.setAttribute('x', f(-w / 2)); im.setAttribute('y', f(-h / 2)); im.setAttribute('width', f(w)); im.setAttribute('height', f(h));
    const ig = document.createElementNS(NS, 'g'); ig.appendChild(im);
    g.appendChild(sh); g.appendChild(ig); g.setAttribute('opacity', 0); o.layer.appendChild(g);
    const p = { g, ig, sh, from: o.from, at: o.at, t: 0, ms: o.ms || 220, arc: o.arc == null ? 22 : o.arc, r: o.r || 0, spin: o.spin == null ? 260 : o.spin, state: 'fly', x: o.from.x, y: o.from.y, h };
    riders.push(p); drawRider(p, 0); return p;
  }
  function drawRider(p, dt) {
    p.t += dt;
    let x, y, rot, sx = 1, sy = 1, op = 1, sho = 0.5;
    const q = p.at ? p.at() : { x: p.x, y: p.y };
    if (p.state === 'fly') {
      const e = Math.min(1, p.t / p.ms), u = 1 - e;
      x = p.from.x + (q.x - p.from.x) * e; y = p.from.y + (q.y - p.from.y) * e - p.arc * 4 * e * u; // Wurf-Bogen (Parabel)
      rot = p.r - p.spin * u; op = Math.min(1, e * 4); sho = 0;
      if (e >= 1) { p.state = 'land'; p.t = 0; }
    } else if (p.state === 'land') { // Aufsetzen: kurz breit gestaucht, federt in 140 ms zurück
      const e = Math.min(1, p.t / 140), k = Math.sin(Math.PI * Math.min(1, e * 1.4)) * (1 - e);
      x = q.x; y = q.y; rot = p.r; sx = 1 + 0.28 * k; sy = 1 - 0.3 * k; sho = 0.5 * Math.min(1, e * 3);
      if (e >= 1) p.state = 'stay';
    } else if (p.state === 'stay') { x = q.x; y = q.y; rot = p.r; }
    else { // weg: gesaugt oder gefallen
      const G2 = p.go, e = Math.min(1, Math.max(0, (p.t - G2.delay) / G2.ms));
      if (G2.kind === 'suck') { const to = G2.to ? G2.to() : q, ee = e * e * (3 - 2 * e); x = q.x + (to.x - q.x) * ee; y = q.y + (to.y - q.y) * ee; rot = p.r + 90 * ee; sx = sy = 1 - 0.75 * ee; op = 1 - Math.max(0, (e - 0.6) / 0.4); sho = 0.5 * (1 - e); }
      else { x = q.x + G2.vx * e * G2.ms / 1000; y = q.y + 0.5 * 1500 * Math.pow(e * G2.ms / 1000, 2); rot = p.r + G2.vr * e; op = 1 - e; sho = 0; }
      if (e >= 1) { p.g.remove(); return false; }
    }
    p.x = x; p.y = y;
    p.g.setAttribute('transform', `translate(${f(x)},${f(y)})`); p.g.setAttribute('opacity', f(op));
    p.ig.setAttribute('transform', `rotate(${f(rot)}) scale(${f(sx)},${f(sy)})`);
    p.sh.setAttribute('opacity', f(sho));
    return true;
  }
  // alle klebenden Krümel loslassen: kind 'suck' (to = () => Punkt, in den sie gesaugt werden) | 'fall'; ms je Krümel, Versatz step
  function release(kind = 'fall', o = {}) {
    riders.forEach((p, k) => { if (p.state === 'go') return; p.state = 'go'; p.t = 0;
      p.go = { kind, to: o.to, ms: o.ms || 180, delay: (o.step || 0) * k, vx: (p.x < (o.cx || 195) ? -1 : 1) * rnd(30, 70), vr: rnd(-120, 120) }; });
  }
  function riderStep(dt) { for (let i = riders.length - 1; i >= 0; i--) if (!drawRider(riders[i], dt)) riders.splice(i, 1); }
  function clear() { live.splice(0).forEach(free); riders.splice(0).forEach((p) => p.g.remove()); }
  if (window.G && G.onTick) G.onTick((dt) => { step(dt); if (riders.length) riderStep(Math.min(dt, 50)); });
  window.FOOD = { chewK, bulgeK, warm, attach, add, burst, clear, stick, release, CRUMB_IMGS, count: () => live.length, stuck: () => riders.length };
})();
