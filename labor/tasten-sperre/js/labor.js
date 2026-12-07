// Probe „Tippen, während Gurgel putzt“ (Probier-Labor r2).
// Nachbau des echten Rechen-Bildschirms (Modus „Geführt“): alle Bilder stammen aus der App (werkzeug/abguss.js),
// alle Zeiten aus js/app.js (onDigit, flyDigit, correct, solvedNext, taskDone), js/config.js (brush) und
// js/ui-wardrobe.js (UPG.scrub). Drei Varianten, was mit einem Tipp passiert, der kommt, während die Bürste noch putzt:
//   A · so wie heute (Tipp geht still verloren) · B · Tipps merken · C · schnell frei und merken.
// B und C merken ALLE Tipps der laufenden Aufgabe der Reihe nach (Warteschlange). Mit nur 1 gemerkten Tipp klickte ein
// zweiter schneller Tipp hörbar und verschwand trotzdem, und danach landete die falsche Ziffer im Zahn (Prüfung 7.12.).
(() => {
  'use strict';
  const GEO = window.GEO;
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- kleine Helfer ----------
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, a = {}, p = null) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
  // wie set, schreibt aber nur, was sich wirklich geändert hat (pro Bild aufgerufen: spart Neuberechnen und Neuzeichnen, ruckelt weniger)
  const setc = (e, a) => { const m = e.__w || (e.__w = {}); for (const k in a) { const v = String(a[k]); if (m[k] !== v) { m[k] = v; e.setAttribute(k, v); } } };
  const f = (v) => (Math.abs(v) < 10 ? Math.round(v * 1e4) / 1e4 : Math.round(v * 100) / 100);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  // Kurve wie CSS cubic-bezier (für Bewegungen, die per Bild gerechnet werden)
  const bez = (x1, y1, x2, y2) => (t) => { if (t <= 0) return 0; if (t >= 1) return 1; let a = 0, b = 1, u = t; for (let i = 0; i < 22; i++) { u = (a + b) / 2; const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u; if (x < t) a = u; else b = u; } return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u; };
  // dieselben Kurven wie css/style.css :root (--e-out, --e-in, --e-move, --e-pop)
  const E = { out: bez(0.2, 0.8, 0.2, 1), in: bez(0.4, 0, 1, 1), move: bez(0.65, 0, 0.35, 1), pop: bez(0.3, 1.5, 0.5, 1), linear: (t) => t,
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) };
  // weich annähern (wie G.approach in der App, tau in ms)
  const approach = (v, target, dt, tau) => v + (target - v) * (1 - Math.exp(-dt / Math.max(1, tau)));
  // kritisch gedämpfte Feder (wie G.springStep in der App)
  const springStep = (s, target, dt, omega, zeta = 1) => {
    const total = Math.min(dt, 120) / 1000, n = Math.max(1, Math.ceil((total * omega) / 0.2)), h = total / n;
    for (let i = 0; i < n; i++) { const a = -omega * omega * (s.v - target) - 2 * zeta * omega * s.vel; s.vel += a * h; s.v += s.vel * h; }
  };
  // Zahnform wie G.rrect in der App
  const rrect = (x, y, w, h, r) => {
    let [tl, tr, br, bl] = r; const k = Math.min(1, w / Math.max(tl + tr, bl + br), h / Math.max(tl + bl, tr + br)); tl *= k; tr *= k; br *= k; bl *= k; const c = 0.4477;
    return `M${f(x + tl)},${f(y)} H${f(x + w - tr)} C${f(x + w - tr * c)},${f(y)} ${f(x + w)},${f(y + tr * c)} ${f(x + w)},${f(y + tr)} V${f(y + h - br)} C${f(x + w)},${f(y + h - br * c)} ${f(x + w - br * c)},${f(y + h)} ${f(x + w - br)},${f(y + h)} H${f(x + bl)} C${f(x + bl * c)},${f(y + h)} ${f(x)},${f(y + h - bl * c)} ${f(x)},${f(y + h - bl)} V${f(y + tl)} C${f(x)},${f(y + tl * c)} ${f(x + tl * c)},${f(y)} ${f(x + tl)},${f(y)} Z`;
  };
  const mat = (m, x, y) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
  const mstr = (m) => `matrix(${m.map(f).join(',')})`;

  // ---------- Zeiten (alle in ms, aus der App; nur die Varianten-Werte sind neu) ----------
  const ZEIT = {
    FLUG: 170,          // Ziffer fliegt aus der Taste in den Zahn (flyDigit)
    BOGEN: 40,          // so hoch (Punkte) ist der Bogen dieses Flugs
    FLASH: 520,         // Taste leuchtet grün oder rot (flashKey)
    WARTE1: 520,        // heute: so lange nach der Landung bleiben die Ringe oben an (solvedNext)
    WARTE2: 220,        // heute: danach noch so lange, bis der nächste Zahn aktiv ist (zusammen etwa 925 ms nach dem Tipp)
    C_FREI: 140,        // Variante C: so lange nach der Landung wird der nächste Zahn aktiv (Tastenfeld etwa 320 ms nach dem Tipp frei)
    C_GRUEN: 520,       // Variante C: so lange bleibt der grüne Ring am fertigen Zahn (wie heute)
    HOP_RICHTIG: 3.2,   // so stark hüpft der Zahn, wenn die Ziffer landet
    WACKEL: 1.3,        // so stark wackelt er bei jedem Schrubb-Zug (SCRUB_WOBBLE)
    HOP_BLANK: 2.6,     // so stark hüpft er, wenn die Bürste ihn blitzblank zurücklässt (SCRUB_HOP)
    WELLE: 3,           // „Geschafft“: so stark hüpfen alle vier Zähne nacheinander
    WELLE_ABSTAND: 70,  // … im Abstand von so vielen ms
    HALTEN: 412,        // „Geschafft“: so lange freut sich Gurgel (App: celeTaskMs 1200 minus Mund zu, Kauen, Pause, Mund auf)
    ZU: 180,            // dann verschwindet die alte Aufgabe (App: Mund geht zu)
    KAUEN: 260,         // Pause an Stelle von Kauen + Lücke (App: 200 + 60)
    AUF: 300,           // die neue Aufgabe erscheint (App: Mund geht auf)
    WIPE_LAG: 80,       // so lange hinter dem Schrubb-Zug wischt der Belag weg (CONFIG.brush.WIPE_LAG)
    GLANZ: 260,         // Glanz-Streifen über den sauberen Zahn (CONFIG.food.shineMs)
  };
  const WIPE_AT = [6, 22, 38, 52]; // linke Kante des noch dreckigen Belags nach Zug 2 bis 5 (Zahn ist 56 breit), wie app.js
  // Bürste: Werte wie js/config.js CONFIG.brush
  const PUTZ = { IN: 220, OUT: 790, OUT_DUR: 160, STROKE: 80, AMP: 18, BOB: 2.5, TILT: 1.2, HEAL: 700, FOAM: 380, POP: 870, SHINE: 800, PLUS: 780, REVEAL: 30, QUEUE_T: 0.85, LIFT: 40, FOAM_LIFT: 34 };
  const BRUSH_GAP = 90, BRUSH_OUT = PUTZ.OUT + PUTZ.OUT_DUR; // nie zwei Bürsten: die nächste kommt 90 ms, nachdem die vorige draußen ist
  // Tempo des Beispiel-Kindes (ms zwischen zwei Tipps)
  const TEMPO = { ruhig: 750, flott: 520, blitz: 380 };
  const TEMPO_WORT = { ruhig: 'ruhig', flott: 'flott', blitz: 'sehr flott' }; // für den Hinweis unter der Bühne
  // Aufgaben ohne Übertrag (dreistellige Zahl × 11), damit kein goldener Übertrag-Punkt nötig ist
  const AUFGABEN = [342, 251, 431, 162, 324, 513, 207, 135, 423, 216];

  // ---------- Uhr: Zeitgeber laufen pro Bild (wie G.after in der App) ----------
  const UHR = { now: performance.now(), timers: [], gen: 0, ticks: [] };
  function after(ms, fn) { const t = { at: UHR.now + ms, fn, gen: UHR.gen }; UHR.timers.push(t); return t; }
  const wait = (ms) => new Promise((res) => after(ms, res));
  function tween(dur, ease, update) {
    return new Promise((res) => {
      const gen = UHR.gen, t0 = UHR.now;
      const tick = () => { if (gen !== UHR.gen) return false; const raw = dur <= 0 ? 1 : clamp((UHR.now - t0) / dur, 0, 1); update(ease(raw), raw); if (raw >= 1) { res(); return false; } return true; };
      UHR.ticks.push(tick);
    });
  }
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(64, now - last); last = now; UHR.now = now;
    if (UHR.timers.length) {
      const due = UHR.timers.filter((t) => t.at <= now); UHR.timers = UHR.timers.filter((t) => t.at > now);
      due.sort((a, b) => a.at - b.at).forEach((t) => { if (t.gen === UHR.gen) t.fn(); });
    }
    if (UHR.ticks.length) UHR.ticks = UHR.ticks.filter((fn) => fn());
    Z.forEach((t) => t.update(dt)); oben.update(dt); buehnenLicht.update(dt); teilchen(dt);
    requestAnimationFrame(loop);
  }

  // ---------- Töne (dieselben Dateien wie die App, eingebettet in js/daten.js) ----------
  const TON = { ctx: null, buf: {}, vol: { press: 0.55, correct: 0.6, wrong: 0.55, success: 0.7 } };
  // Töne schon beim Laden entpacken (ohne Ton-Ausgabe, das darf der Browser vor dem ersten Tipp);
  // die eigentliche Ton-Ausgabe entsteht erst beim ersten Tipp (vorher verbieten Browser sie)
  function tonStart() {
    try {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return;
      const oc = new OAC(1, 1, 44100);
      Object.entries(window.SFX_DATEN || {}).forEach(([n, b64]) => {
        const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        oc.decodeAudioData(u8.buffer, (b) => { TON.buf[n] = b; }, () => {});
      });
    } catch (e) { /* ohne Ton */ }
  }
  function tonFrei() {
    try {
      if (!TON.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) TON.ctx = new AC(); }
      if (TON.ctx && TON.ctx.state === 'suspended') TON.ctx.resume().catch(() => {});
    } catch (e) { TON.ctx = null; }
    S.gestik = true;
  }
  function ton(n) {
    const c = TON.ctx, b = TON.buf[n]; if (!c || !b || c.state === 'closed') return; // noch „suspended“: spielt, sobald der Browser den Ton freigibt
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = TON.vol[n] || 0.6; s.buffer = b; s.connect(g).connect(c.destination); s.start();
  }

  // ---------- Bühne aufbauen ----------
  const welt = $('#welt');
  const svg = $('#mund'), fxSvg = $('#fx'), defs = el('defs', {}, svg);
  // Verläufe für Wisch-Kante und Glanz-Streifen (wie mouth.js)
  const lg = (id, stops) => { const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 0 }, defs); stops.forEach(([o, a]) => el('stop', { offset: o, 'stop-color': '#FFFFFF', 'stop-opacity': a }, g)); };
  lg('wischVerlauf', [['0', 0], ['1', 1]]);
  lg('glanzVerlauf', [['0', 0], ['0.5', 0.85], ['1', 0]]);

  // Platte (Mund ohne Unterzähne) und vorderes Zahnfleisch: je ein Bild mit Spot (eine Spalte aktiv) und ohne (Aufgabe geschafft)
  const buehnenLicht = (() => {
    const pl = [$('#platteOhne'), $('#platteSpot')];
    const gumG = el('g', {});
    const gum = [el('image', { href: 'bilder/zahnfleisch-ohne.webp', x: 0, y: GEO.Y0, width: 390, height: GEO.H }, gumG), el('image', { href: 'bilder/zahnfleisch.webp', x: 0, y: GEO.Y0, width: 390, height: GEO.H }, gumG)];
    const L = { spot: 1, ziel: 1, gumG };
    L.update = (dt) => { if (Math.abs(L.spot - L.ziel) < 0.002) { L.spot = L.ziel; } else L.spot = approach(L.spot, L.ziel, dt, 80);
      const o = String(f(L.spot)); if (pl[1].style.opacity !== o) pl[1].style.opacity = o; setc(gum[1], { opacity: o }); setc(gum[0], { opacity: f(1 - L.spot) > 0.002 ? 1 : 0 }); };
    return L;
  })();

  // ---------- obere Zahnreihe: ein Bild je Zustand (Spalte j aktiv mit / ohne Ringe, keine), darüber die Ziffern ----------
  const oben = (() => {
    const g = el('g', {}, svg), imgs = {};
    const keys = ['keine', ...[3, 2, 1, 0].flatMap((j) => [`${j}-an`, `${j}-aus`])];
    keys.forEach((k) => { imgs[k] = { e: el('image', { href: `bilder/oben-${k}.webp`, x: 0, y: GEO.BAND[0], width: 390, height: GEO.BAND[1], opacity: 0 }, g), a: 0 }; });
    const labG = el('g', {}, svg);
    const labs = GEO.upper.filter((u) => u.kind === 'tooth').map((u) => {
      const lok = el('g', { transform: mstr(u.ctm) }, labG);
      return { k: u.k, t: el('text', { class: 'tooth-digit', x: 28, y: u.digitY, fill: '#2B2330' }, lok), a: 1, aT: 1, op: 1, opT: 1 };
    });
    const O = { key: 'keine', inv: [] };
    // Zustand wechseln: das neue Bild blendet über dem alten ein (Deckkraft nähert sich wie die Ringe in mouth.js: tau 55 ms)
    O.state = (key, j) => {
      if (O.key !== key) { O.key = key; const it = imgs[key]; g.appendChild(it.e); }
      O.inv = j >= 0 ? GEO.recipes[j] : [];
      labs.forEach((l) => { l.aT = j < 0 || O.inv.includes(l.k) ? 1 : 0.6; });
    };
    O.digits = (num) => { const s = String(num); labs.forEach((l, i) => { l.t.textContent = s[i]; }); };
    O.fade = (op) => { labs.forEach((l) => { l.opT = op; }); };
    O.update = (dt) => {
      const cur = imgs[O.key];
      cur.a = cur.a > 0.998 ? 1 : approach(cur.a, 1, dt, 55); setc(cur.e, { opacity: f(cur.a) });
      if (cur.a >= 1) keys.forEach((k) => { if (k !== O.key && imgs[k].a) { imgs[k].a = 0; setc(imgs[k].e, { opacity: 0 }); } });
      labs.forEach((l) => { l.a = approach(l.a, l.aT, dt, 80); setc(l.t, { opacity: f(l.a * l.op) }); });
    };
    O.setOp = (v) => labs.forEach((l) => { l.op = v; });
    O.snap = () => { const cur = imgs[O.key]; cur.a = 1; setc(cur.e, { opacity: 1 }); keys.forEach((k) => { if (k !== O.key) { imgs[k].a = 0; setc(imgs[k].e, { opacity: 0 }); } }); labs.forEach((l) => { l.a = l.aT; }); };
    return O;
  })();

  // ---------- ein unterer Zahn (wie Tooth in mouth.js: Deckkraft, Ring, Hüpf-Feder, Wisch-Maske, Glanz, Krümel) ----------
  const unten = el('g', {}, svg);
  class Zahn {
    constructor(j) {
      const G = GEO.lower[j], b = G.box;
      Object.assign(this, { j, m: G.ctm, h: G.h, alpha: 0.6, alphaT: 0.6, ring: null, ringType: 'active', ringA: 0, bounce: 1, bv: 0, rotten: 1, rottenT: 1, wipeM: null, krumel: [], label: '?', labelFill: '#A89B85', labelOp: 1, hellBis: 0 });
      this.c = mat(this.m, 28, this.h / 2);   // Zahnmitte auf dem Bildschirm (mouth.toothScreen)
      this.dig = mat(this.m, 28, 37);        // Lage der Ziffer (mouth.digitScreen)
      this.g = el('g', {}, unten);
      const img = (n, p, extra = {}) => el('image', { href: `bilder/zahn-${j}-${n}.webp`, x: b.x, y: b.y, width: b.w, height: b.h, ...extra }, p);
      this.unter = img('unter', this.g, { opacity: 0 });            // dunkle Unterlage hinter abgedunkelten Zähnen
      this.body = el('g', {}, this.g);
      this.sauber = img('sauber', this.body);
      this.dreck = img('dreckig', this.body);
      this.lok = el('g', { transform: mstr(this.m) }, this.body);   // Zahn-eigene Punkte (0…56 × 0…96)
      const cp = el('clipPath', { id: 'zc' + j }, defs); el('path', { d: rrect(0, 0, 56, this.h, [24, 24, 12, 12]) }, cp);
      this.glanzG = el('g', { 'clip-path': `url(#zc${j})`, opacity: 0 }, this.lok);
      this.glanz = el('rect', { x: -9, y: -40, width: 18, height: this.h + 80, fill: 'url(#glanzVerlauf)' }, this.glanzG);
      this.krumelG = el('g', {}, this.lok);
      this.text = el('text', { class: 'tooth-digit', x: 28, y: 37 }, this.lok);
      this.rings = { active: img('ring-active', this.body, { opacity: 0 }), right: img('ring-right', this.body, { opacity: 0 }), wrong: img('ring-wrong', this.body, { opacity: 0 }) };
    }
    // Krümel aufsetzen (wie setLayers: EIN großer Krümel an der Oberkante); pop = landet etwas zu groß und federt (addCrumb)
    krumelAuf(pop) {
      this.krumelG.innerHTML = ''; this.krumel = [];
      GEO.lower[this.j].crumbs.forEach((c) => {
        const a = GEO.art[c.name], w = c.w, h = (a.h * w) / a.w, tf = (k) => `translate(${f(c.x)},${f(c.y)}) rotate(${f(c.r)}) scale(${f(k)})`;
        const g = el('g', { transform: tf(1) }, this.krumelG);
        el('ellipse', { cx: 1.2, cy: 1.8, rx: f(w * 0.42), ry: f(h * 0.36), fill: '#2A1206', opacity: 0.5 }, g);
        el('image', { href: `bilder/kruemel-${c.name}.webp`, x: f(-w / 2), y: f(-h / 2), width: f(w), height: f(h) }, g);
        this.krumel.push({ ...c, g });
        if (pop) { set(g, { opacity: 0 }); tween(220, E.pop, (e, raw) => set(g, { transform: tf(lerp(1.35, 1, e)), opacity: f(Math.min(1, raw * 3)) })); }
      });
    }
    // nächsten Krümel abschlagen → fliegt in Zug-Richtung aus dem Mund (knockFly in app.js)
    abschlagen(i) {
      const c = this.krumel.shift(); if (!c) return;
      c.g.remove();
      const dir = i % 2 ? -1 : 1, q = mat(this.m, c.x, c.y);
      flug({ name: c.name, w: c.w, x: q.x, y: q.y, r: c.r, vx: dir * rand(190, 260), vy: -rand(240, 320), g: 1500, vr: dir * rand(600, 900), life: 820 });
    }
    // Belag weg-wischen: x0 = linke Kante der noch dreckigen Fläche (−16 = alles dreckig … 60 = alles sauber), wie Tooth.wipe
    wipe(x0, ms = 70) {
      if (!this.wipeM) {
        const id = 'wm' + this.j + '_' + (++wid), m = el('mask', { id, maskUnits: 'userSpaceOnUse', x: -2000, y: -2000, width: 5000, height: 5000 }, defs);
        const g = el('g', { transform: mstr(this.m) }, m);
        const edge = el('rect', { x: -16, y: -60, width: 14, height: this.h + 120, fill: 'url(#wischVerlauf)' }, g);
        const body = el('rect', { x: -2, y: -60, width: 120, height: this.h + 120, fill: '#FFFFFF' }, g);
        this.wipeM = { id, m, edge, body, x: -16, tok: 0 };
        this.dreck.setAttribute('mask', `url(#${id})`);
      }
      const W = this.wipeM, x1 = W.x, tok = ++W.tok;
      tween(ms, E.out, (e) => { if (tok !== W.tok || this.wipeM !== W) return; W.x = lerp(x1, x0, e); set(W.edge, { x: f(W.x) }); set(W.body, { x: f(W.x + 14) });
        if (e >= 1 && x0 >= 60) { this.rotten = this.rottenT = 0; this.wipeEnde(); } });
    }
    wipeEnde() { const W = this.wipeM; if (!W) return; this.dreck.removeAttribute('mask'); W.m.remove(); this.wipeM = null; }
    // sauber (heal): Belag weg, übrige Krümel blenden aus
    heilen() {
      this.rottenT = 0; if (this.wipeM) { this.rotten = 0; this.wipeEnde(); } // gewischter Belag ist schon weg, sonst blendet er weich aus
      this.krumel.splice(0).forEach((c) => tween(140, E.linear, (e) => { set(c.g, { opacity: f(1 - e) }); if (e >= 1) c.g.remove(); }));
    }
    // Glanz-Streifen fährt einmal schräg über den sauberen Zahn (Tooth.shine)
    glaenzen(ms = ZEIT.GLANZ) {
      const h2 = this.h / 2;
      tween(ms, E.move, (e) => { set(this.glanz, { transform: `translate(${f(lerp(-24, 84, e))},0) rotate(18 0 ${f(h2)})` }); set(this.glanzG, { opacity: f(Math.sin(Math.PI * e)) }); });
    }
    // neue Aufgabe: dreckig, Krümel, „?“
    neu(pop) {
      this.wipeEnde(); this.rotten = this.rottenT = 1; this.ring = null; this.hellBis = 0; this.ringA = 0; this.label = '?'; this.bounce = 1; this.bv = 0;
      set(this.glanzG, { opacity: 0 }); this.krumelAuf(pop);
    }
    update(dt) {
      this.alpha = approach(this.alpha, this.hellBis > UHR.now ? 1 : this.alphaT, dt, 80); // C: bleibt hell, solange die Bürste ihn noch putzt
      this.ringA = approach(this.ringA, this.ring ? 1 : 0, dt, 55);
      this.rotten = approach(this.rotten, this.rottenT, dt, 60);
      if (this.ring) this.ringType = this.ring;
      const s = { v: this.bounce, vel: this.bv }; springStep(s, 1, dt, 26); this.bounce = s.v; this.bv = s.vel;
      const b = this.bounce, c = this.c;
      setc(this.g, { transform: `translate(${f(c.x)},${f(c.y)}) scale(${f(b)}) translate(${f(-c.x)},${f(-c.y)})` });
      setc(this.body, { opacity: f(this.alpha) }); setc(this.unter, { opacity: this.alpha < 0.995 ? 1 : 0 });
      setc(this.dreck, { opacity: f(this.rotten) });
      for (const k in this.rings) setc(this.rings[k], { opacity: k === this.ringType ? f(this.ringA) : 0 });
      if (this.text.textContent !== this.label) this.text.textContent = this.label;
      setc(this.text, { fill: this.labelFill, opacity: f(this.labelOp) });
    }
  }
  let wid = 0;
  const Z = [0, 1, 2, 3].map((j) => new Zahn(j));
  svg.appendChild(buehnenLicht.gumG); // vorderes Zahnfleisch liegt über den Unterzähnen (wie in mouth.js)

  // ---------- fliegende Krümel (wie FOOD.add: Schwerkraft, Drehen, blendet am Ende aus) ----------
  const fliegen = [];
  function flug(o) {
    const a = GEO.art[o.name], w = o.w, h = (a.h * w) / a.w;
    const node = el('g', {}, fxSvg); el('image', { href: `bilder/kruemel-${o.name}.webp`, x: f(-w / 2), y: f(-h / 2), width: f(w), height: f(h) }, node);
    fliegen.push({ ...o, node, t: 0, gen: UHR.gen });
  }
  function teilchen(dt) {
    for (let i = fliegen.length - 1; i >= 0; i--) {
      const p = fliegen[i], s = Math.min(dt, 50) / 1000; p.t += dt;
      if (p.t >= p.life || p.gen !== UHR.gen) { p.node.remove(); fliegen.splice(i, 1); continue; }
      p.vy += p.g * s; p.x += p.vx * s; p.y += p.vy * s; p.r += p.vr * s;
      const u = p.t / p.life; set(p.node, { transform: `translate(${f(p.x)},${f(p.y)}) rotate(${f(p.r)})`, opacity: f(u < 0.7 ? 1 : Math.max(0, 1 - (u - 0.7) / 0.3)) });
    }
  }

  // ---------- Ziffer fliegt aus der Taste in den Zahn (flyDigit) ----------
  function flyDigit(d, btn, j) {
    const to = Z[j].dig, from = { x: btn.offsetLeft + btn.offsetWidth / 2, y: 640 + btn.offsetTop + btn.offsetHeight / 2 };
    const t = el('text', { class: 'tooth-digit', fill: '#2B2330', x: 0, y: 0 }, fxSvg); t.textContent = String(d);
    return tween(ZEIT.FLUG, E.linear, (_, raw) => {
      const e = E.inOutCubic(raw), x = lerp(from.x, to.x, e), y = lerp(from.y, to.y, e) - Math.sin(raw * Math.PI) * ZEIT.BOGEN;
      set(t, { transform: `translate(${f(x)},${f(y)}) scale(${f(lerp(1.1, 1, e))})`, opacity: f(raw < 0.9 ? 1 : (1 - raw) * 10) });
    }).then(() => t.remove());
  }

  // ---------- Zahnbürste (Nachbau von UPG.scrub aus js/ui-wardrobe.js, gleiche Bilder, Zeiten und Bewegungen) ----------
  const putzLage = $('#putz');
  const BR = { busyUntil: 0, jobs: new Set() };
  const FO_BACK = [[-12.8, -27.6, 20.8], [7.6, -35.2, 17.6], [25.1, -22.8, 14.4], [-23.2, -11, 16], [-0.6, -11.4, 19.2], [18.2, -4.6, 12.8], [-35.6, -24.4, 11.2], [34.6, -38.2, 9.6], [-14.6, -44.4, 11.2], [10.8, -50, 8]];
  const FO_FRONT = [[-6, -36.8, 14.6], [14.3, -44.5, 12.3], [31.6, -32.2, 10.1], [-16.6, -20.4, 11.2], [6.2, -20.7, 13.4]];
  const SPARK = [[-39.2, -58, 14], [46.9, -39, 12], [32.9, -74, 10], [-29.7, -0.5, 9], [49.9, -9, 8]];
  const SHINE = [[24.9, -40, 26, '#FFFFFF'], [-33.1, -6, 14, 'rgba(255,255,255,0.8)'], [31.9, 1, 12, '#FFF3B0']];
  const SCHAUM = ['#E6EEF3'], FUNKEN = '#FFFFFF'; // Holzbürste: weißer Schaum, weiße Funken
  const ic = (s, c) => GEO.icons.sparkle.replace(/width="\d+"/, `width="${s}"`).replace(/height="\d+"/, `height="${s}"`).replace(/stroke="[^"]+"/, `stroke="${c}"`);
  const PLUS_SVG = (/<svg[\s\S]*<\/svg>/.exec(GEO.icons.plus) || [''])[0];
  const rp = (dx, dy = 0, dr = 0) => `translate(${dx}px,${dy}px) rotate(${6 + dr}deg)`;
  function strokes(a, n, st, amp) { const out = []; for (let i = 1; i <= n; i++) { const s = i % 2 ? -1 : 1, fade = i === n ? 0.6 : 1; out.push({ t: a + i * st, transform: rp(s * amp * fade, -s * PUTZ.BOB, s * PUTZ.TILT) }); } return out; }
  function bauBox(x, y, T, plusAt) {
    const box = document.createElement('div'); box.className = 'up-scrub'; box.style.cssText = `left:${x}px;top:${y}px`;
    box.innerHTML = '<div class="fx"></div>'; putzLage.appendChild(box);
    const fx = box.querySelector('.fx');
    const fo = (L, k0) => L.map(([fx0, fy, d], k) => `<i class="fo" style="--c:${SCHAUM[(k0 + k) % SCHAUM.length]};left:${fx0 - d / 2}px;top:${fy - PUTZ.FOAM_LIFT - d / 2}px;width:${d}px;height:${d}px"></i>`).join('');
    fx.insertAdjacentHTML('beforeend', '<i class="sp s1"></i><i class="sp s2"></i><i class="arc"></i>' + fo(FO_BACK, 0) +
      '<div class="hold" style="position:absolute;left:0;top:0;width:0;height:0"></div>' + fo(FO_FRONT, FO_BACK.length) +
      SPARK.map(([sx, sy, s]) => `<i class="spk" style="left:${sx - s / 2}px;top:${sy - s / 2}px">${ic(s, FUNKEN)}</i>`).join('') +
      '<i class="br l"></i><i class="br r"></i><i class="ring"></i>' +
      SHINE.map(([sx, sy, s, c]) => `<i class="shine" style="left:${sx - s / 2}px;top:${sy - s / 2}px">${ic(s, c)}</i>`).join(''));
    box.insertAdjacentHTML('beforeend', `<span class="plus">${PLUS_SVG}<span>+1 geputzt</span></span>`);
    const pl = box.querySelector('.plus'); pl.style.left = Math.max(8 - x, Math.min(21.9, 390 - 8 - (pl.offsetWidth || 113) - x)) + 'px'; // Pille immer ganz im Bild
    const all = (s) => [...fx.querySelectorAll(s)];
    all('.sp').forEach((e, k) => e.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: 0 }], { duration: 170 * T, delay: (30 + k * 25) * T, fill: 'forwards' }));
    fx.querySelector('.arc').animate([{ opacity: 0 }, { opacity: 0.8, offset: 0.5 }, { opacity: 0 }], { duration: 140 * T, delay: 120 * T, fill: 'forwards' });
    all('.fo').forEach((e, k) => { const s = (PUTZ.FOAM + k * 14) * T, en = (PUTZ.POP + 80) * T, d = en - s;
      e.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.9, offset: Math.min(0.9, (110 * T) / d) }, { transform: 'scale(1)', opacity: 0.9, offset: (PUTZ.POP * T - s) / d }, { transform: 'scale(1.4)', opacity: 0 }],
        { duration: d, delay: s, easing: 'ease-out', fill: 'forwards' }); });
    all('.spk').forEach((e, k) => e.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.35 }, { transform: 'scale(0.6)', opacity: 0 }], { duration: 380 * T, delay: (360 + k * 60) * T, fill: 'forwards' }));
    const b0 = PUTZ.IN + 60, b1 = PUTZ.OUT - 20;
    all('.br').forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }], { duration: (b1 - b0) * T, delay: b0 * T, fill: 'forwards' }));
    all('.shine').forEach((e, k) => e.animate([{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(20deg)', opacity: 1, offset: 0.35 }, { transform: 'scale(1) rotate(30deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(0.5) rotate(45deg)', opacity: 0 }],
      { duration: 650, delay: (PUTZ.SHINE + k * 40) * T, fill: 'forwards' }));
    fx.querySelector('.ring').animate([{ transform: 'scale(0.45)', opacity: 0 }, { transform: 'scale(0.8)', opacity: 0.95, offset: 0.25 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 420, delay: (PUTZ.OUT + PUTZ.REVEAL) * T, easing: 'ease-out', fill: 'forwards' });
    pl.animate([{ transform: 'translateY(6px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.11 }, { transform: 'translateY(0)', opacity: 1, offset: 0.8 }, { transform: 'translateY(-8px)', opacity: 0 }], { duration: 1100, delay: plusAt, fill: 'both' });
    // Bürsten-Bilder (gebacken: weißer Rand + Schatten sind schon im Bild)
    const hold = fx.querySelector('.hold');
    hold.innerHTML = `<img class="side baked" src="bilder/buerste-seite.webp" alt="" style="${GEO.brush.side}"><img class="pose baked" src="bilder/buerste-pose.webp" alt="" style="${GEO.brush.pose}">`;
    const side = hold.querySelector('.side'), pose = hold.querySelector('.pose');
    // Reinfliegen (0 bis IN): Seitenansicht kommt schräg von unten links, landet bei 2/3 und dreht sich in die Waagerechte
    side.animate([{ transform: 'translate(-150px,160px) rotate(0deg)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'translate(-75px,80px) rotate(0deg)', offset: 0.36 },
      { transform: 'translate(0,0) rotate(0deg)', offset: 0.68 }, { transform: 'translate(0,0) rotate(38deg)', opacity: 1 }], { duration: PUTZ.IN * T, easing: 'linear' });
    // Putz-Pose IN bis OUT: 6 Züge links, rechts, links …
    const span = (PUTZ.OUT - PUTZ.IN) * T, off = (ms) => Math.min(1, Math.max(0, (ms - PUTZ.IN) / (PUTZ.OUT - PUTZ.IN)));
    const kf = [{ transform: rp(0), opacity: 1, offset: 0 }].concat(strokes(PUTZ.IN, 6, PUTZ.STROKE, PUTZ.AMP).map((s) => ({ transform: s.transform, offset: off(s.t) })));
    kf.push({ transform: rp(0), offset: off(PUTZ.IN + 7 * PUTZ.STROKE) }, { transform: rp(0), opacity: 1, offset: 1 });
    pose.animate(kf, { duration: span, delay: PUTZ.IN * T, easing: 'ease-in-out' });
    // Raus: Seitenansicht schräg nach unten links
    const out = side.cloneNode(); hold.appendChild(out);
    out.animate([{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: 'translate(-170px,190px) rotate(0deg)', opacity: 0 }], { duration: PUTZ.OUT_DUR * T, delay: PUTZ.OUT * T, easing: 'cubic-bezier(.5,0,.8,.4)' });
    return box;
  }
  // Einen Zahn putzen. Muss die Bürste auf die vorige warten, spielt sie 0,85-mal so lang (QUEUE_T). Rückgabe wie UPG.scrub.
  function scrub(p, plusAt) {
    const now = UHR.now, wt = Math.max(0, BR.busyUntil + BRUSH_GAP - now), T = wt > 0 ? PUTZ.QUEUE_T : 1;
    BR.busyUntil = now + wt + BRUSH_OUT * T;
    const job = { box: null, weg: false, T };
    const go = () => { if (job.weg) return; job.box = bauBox(p.x, p.y, T, plusAt(T)); after(2200, () => { if (job.box) job.box.remove(); BR.jobs.delete(job); }); };
    BR.jobs.add(job);
    if (wt > 1) after(wt, go); else go();
    const steps = [2, 3, 4, 5].map((i) => wt + (PUTZ.IN + (i - 1) * PUTZ.STROKE) * T).filter((t) => t < wt + PUTZ.HEAL * T);
    return { at: wt + PUTZ.HEAL * T, steps, pop: wt + (PUTZ.OUT + PUTZ.REVEAL) * T, job };
  }
  const scrubLeft = () => Math.max(0, BR.busyUntil - UHR.now);
  // Jubel braucht Platz: wartende Bürsten fallen weg, die laufende spielt schneller zu Ende (UPG.scrubHurry)
  function scrubHurry(ms) {
    BR.jobs.forEach((job) => {
      if (!job.box) { job.weg = true; BR.jobs.delete(job); return; }
      job.box.getAnimations({ subtree: true }).forEach((a) => { try { const ct = a.effect.getComputedTiming(), rest = (ct.endTime - (a.currentTime || 0)) / (a.playbackRate || 1); if (rest > ms) a.playbackRate = (a.playbackRate || 1) * (rest / ms); } catch (e) { /* egal */ } });
    });
    BR.busyUntil = Math.min(BR.busyUntil, UHR.now + ms);
  }
  function scrubStop() { BR.jobs.forEach((job) => { job.weg = true; if (job.box) job.box.remove(); }); BR.jobs.clear(); BR.busyUntil = 0; putzLage.innerHTML = ''; }
  function plusAus(ms) { BR.jobs.forEach((job) => { const pl = job.box && job.box.querySelector('.plus'); if (pl) pl.animate([{ opacity: getComputedStyle(pl).opacity }, { opacity: 0 }], { duration: ms, fill: 'forwards', composite: 'replace' }); }); }
  // Putz-Plan auf den Zahn übertragen (scrubHeal in app.js): Zug für Zug wischen, Krümel abschlagen, wackeln; dann sauber, Glanz, Hüpfer
  function scrubHeal(t, sc) {
    const tok = S.tok, ok = () => tok === S.tok && !sc.job.weg;
    sc.steps.forEach((ms, i) => after(ms, () => { if (!ok()) return;
      after(ZEIT.WIPE_LAG, () => { if (ok() && t.rotten > 0.05) t.wipe(WIPE_AT[Math.min(i, 3)]); });
      t.abschlagen(i); t.bv = ZEIT.WACKEL; }));
    after(sc.at, () => { if (!ok()) return; const w = t.wipeM && t.rotten > 0.05; if (w) t.wipe(60, 60); after(w ? 60 : 0, () => { if (ok()) t.heilen(); }); after(40, () => { if (ok()) t.glaenzen(); }); });
    after(sc.pop, () => { if (ok()) t.bv = ZEIT.HOP_BLANK; });
  }

  // ---------- Tastenfeld (buildKeypad: 1 bis 5 oben, 6 bis 0 unten, Feld 342 breit ab x 24, Abstand 6) ----------
  const kp = $('#keypad'), KEYS = {};
  (() => {
    const x0 = 24, gap = 6, w = (342 - 4 * gap) / 5;
    const add = (d, x, y) => {
      const b = document.createElement('button'); b.className = 'key'; b.type = 'button'; b.dataset.d = d; b.textContent = d;
      b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); tippen(String(d), b, 'mensch'); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => b.classList.remove('down')));
      kp.appendChild(b); KEYS[d] = b;
    };
    [1, 2, 3, 4, 5].forEach((d, i) => add(d, x0 + i * (w + gap), 0));
    [6, 7, 8, 9, 0].forEach((d, i) => add(d, x0 + i * (w + gap), 64));
  })();
  function flashKey(btn, cls) { btn.classList.remove(cls === 'ok' ? 'bad' : 'ok'); btn.classList.add(cls); after(ZEIT.FLASH, () => btn.classList.remove(cls)); }
  // Tastatur am Computer: Zahlen-Tasten drücken die Tasten auf dem Bildschirm
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[0-9]$/.test(e.key)) return;
    const b = KEYS[e.key]; if (!b) return; e.preventDefault(); b.classList.add('down'); tippen(e.key, b, 'mensch');
  });
  window.addEventListener('keyup', (e) => { const b = KEYS[e.key]; if (b) b.classList.remove('down'); });

  // ---------- Spielzustand ----------
  const S = { v: 'A', aufgabe: 0, tok: 0, phase: 'spiel', busy: false, active: 3, result: '', reihe: [], zahl: 0, done: 0, schlange: [], weg: 0, t0: null, demo: null, tempo: 'flott' };
  const VARIANTEN = ['A', 'B', 'C'];
  let gesehen = false; // hat Agim das Beispiel schon selbst gestartet oder gesehen? Dann startet es nicht noch einmal von selbst

  // Zahn j aktiv machen (activate + paintActive): obere Reihe mit Ringen, Ziel-Zahn weißer Ring, andere abgedunkelt
  function aktiv(j) {
    S.active = j;
    oben.state(`${j}-an`, j);
    Z.forEach((t, k) => {
      t.alphaT = k === j ? 1 : 0.6;
      if (!S.solved[k]) { t.label = '?'; t.labelFill = k === j ? '#2B2330' : '#A89B85'; t.ring = k === j ? 'active' : null; }
    });
    buehnenLicht.ziel = 1;
  }
  // Spiel wieder frei: den ältesten gemerkten Tipp (B, C) jetzt abarbeiten, die übrigen warten weiter
  function frei() {
    S.busy = false;
    if (S.schlange.length) { const p = S.schlange.shift(); verarbeiten(p.d, p.btn, p.quelle); }
  }
  function verarbeiten(d, btn, quelle) {
    const j = S.active;
    if (d !== S.result[j]) { falsch(j, btn); return 'falsch'; }
    richtig(j, d, btn, quelle); return 'ok';
  }
  // richtige Ziffer (correct + solvedNext in app.js; Variante C mit früherem Freigeben)
  async function richtig(j, d, btn, quelle) {
    const tok = S.tok, t = Z[j], letzte = j === 0;
    S.busy = true; if (S.t0 == null) S.t0 = UHR.now;
    S.done++; chips();
    if (letzte) S.phase = 'fertig';
    flashKey(btn, 'ok');
    await flyDigit(d, btn, j); if (tok !== S.tok) return;
    S.solved[j] = true;
    t.label = d; t.labelFill = '#2B2330'; t.ring = 'right'; t.bv = ZEIT.HOP_RICHTIG;
    ton('correct'); if (quelle === 'mensch' && S.gestik && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* egal */ } } // kurzes Brummen wie G.buzz(12)
    // Pille „+1 geputzt“: heute bei PLUS (780 ms), in C erst 40 ms nach Bürste raus (OUT)
    const sc = scrub(t.c, S.v === 'C' ? (T) => PUTZ.OUT * T + 40 : (T) => PUTZ.PLUS * T);
    scrubHeal(t, sc);
    if (S.v === 'C') t.hellBis = UHR.now + sc.pop; // C: der Zahn wird erst dunkler, wenn seine Bürste fertig ist
    if (letzte) { S.zeit = UHR.now - S.t0; zahlen(); }
    if (S.v === 'C' && !letzte) {
      await wait(ZEIT.C_FREI); if (tok !== S.tok) return;
      aktiv(j - 1);
      after(ZEIT.C_GRUEN - ZEIT.C_FREI, () => { if (tok === S.tok && t.ring === 'right') t.ring = null; });
      frei(); return;
    }
    await wait(ZEIT.WARTE1); if (tok !== S.tok) return;
    oben.state(`${j}-aus`, j);           // Ringe oben aus
    await wait(ZEIT.WARTE2); if (tok !== S.tok) return;
    t.ring = null;
    if (!letzte) { aktiv(j - 1); frei(); } else geschafft();
  }
  // falsche Ziffer (vereinfacht: rot aufleuchten, Ton, kurz roter Ring; keine Hilfe-Schritte, keine Sperre)
  function falsch(j, btn) {
    const t = Z[j], tok = S.tok;
    flashKey(btn, 'bad'); ton('wrong'); t.ring = 'wrong'; t.bv = ZEIT.WACKEL;
    if (S.schlange.length) { S.schlange = []; chips(); } // nach einer falschen Ziffer zählen die danach gemerkten Tipps nicht mehr
    after(ZEIT.FLASH, () => { if (tok === S.tok && S.active === j && t.ring === 'wrong') t.ring = 'active'; });
    if (S.demo) S.demo.falsch = true;
  }
  // Aufgabe geschafft (taskDone, gekürzt: ohne Augen, Konfetti und Kauen, gleiche Gesamtzeit)
  function geschafft() {
    const tok = S.tok;
    S.phase = 'jubel'; S.busy = true; S.schlange = [];
    buehnenLicht.ziel = 0; oben.state('keine', -1); Z.forEach((t) => { t.alphaT = 1; });
    plusAus(150);
    const room = ZEIT.HALTEN - 40;
    if (scrubLeft() > room) { scrubHurry(room); after(room, () => { if (tok === S.tok) Z.forEach((t) => { if (t.rottenT > 0) t.heilen(); }); }); }
    ton('success');
    Z.forEach((t, k) => after(k * ZEIT.WELLE_ABSTAND, () => { if (tok === S.tok) t.bv = ZEIT.WELLE; }));
    S.jubel = after(ZEIT.HALTEN, () => { if (tok === S.tok) wechsel(); });
  }
  // alte Aufgabe weg, neue Aufgabe her (an Stelle von Mund zu, Kauen, Mund auf)
  async function wechsel() {
    const tok = S.tok;
    S.phase = 'wechsel';
    scrubHurry(ZEIT.ZU); Z.forEach((t) => { if (t.rottenT > 0) t.heilen(); });
    await tween(ZEIT.ZU, E.in, (e) => { Z.forEach((t) => { t.labelOp = 1 - e; }); oben.setOp(1 - e); }); if (tok !== S.tok) return;
    await wait(ZEIT.KAUEN); if (tok !== S.tok) return;
    neueAufgabe(S.aufgabe + 1, true);
  }
  function neueAufgabe(i, sanft) {
    UHR.gen++; S.tok++;
    scrubStop(); fliegen.splice(0).forEach((p) => p.node.remove()); [...fxSvg.querySelectorAll('text')].forEach((t) => t.remove());
    Object.values(KEYS).forEach((b) => b.classList.remove('ok', 'bad', 'down'));
    S.aufgabe = (i + AUFGABEN.length) % AUFGABEN.length;
    S.zahl = AUFGABEN[S.aufgabe]; S.result = String(S.zahl * 11).padStart(4, '0');
    S.reihe = [3, 2, 1, 0].map((j) => S.result[j]);
    S.solved = [false, false, false, false]; S.done = 0; S.schlange = []; S.t0 = null; S.phase = 'spiel'; S.busy = false;
    oben.digits(S.zahl);
    Z.forEach((t) => t.neu(sanft));
    aktiv(3);
    if (sanft) {
      S.busy = true; const tok = S.tok;
      Z.forEach((t) => { t.rotten = t.rottenT = 0; t.labelOp = 0; }); oben.setOp(0);
      tween(ZEIT.AUF, E.out, (e) => { Z.forEach((t) => { t.rotten = t.rottenT = e; t.labelOp = e; }); oben.setOp(e); }).then(() => { if (tok === S.tok) frei(); });
    } else {
      Z.forEach((t) => { t.alpha = t.alphaT; t.labelOp = 1; t.ringA = t.ring ? 1 : 0; }); oben.setOp(1); oben.snap(); buehnenLicht.spot = 1;
    }
    chips();
  }

  // ---------- Ein Tipp kommt an (onDigit, mit den drei Varianten) ----------
  // Rückgabe: 'ok' | 'falsch' | 'gemerkt' | 'weg' (verloren) | 'egal' (zwischen zwei Aufgaben)
  function tippen(d, btn, quelle) {
    if (quelle === 'mensch') gesehen = true;
    if (quelle === 'mensch' && S.demo) demoStopp(true);
    if (quelle === 'mensch') { $('#demoHinweis').textContent = ''; }
    if (S.phase === 'jubel') { ton('press'); if (S.jubel) S.jubel.gen = -1; wechsel(); return 'egal'; } // „Geschafft!“: erster Tipp springt weiter (celeSkip)
    if (S.phase === 'fertig' || S.phase === 'wechsel') { if (S.v !== 'A') ton('press'); return 'egal'; }
    if (S.busy) {
      if (S.v === 'A') { verloren(btn, quelle); return 'weg'; }        // heute: nur optisch eingedrückt, kein Ton, Ziffer weg
      ton('press');
      if (S.done + S.schlange.length < 4) { S.schlange.push({ d, btn, quelle }); chips(); return 'gemerkt'; } // B, C: Druck + Ton, Tipp gemerkt
      return 'egal';                                                      // alle vier Ziffern sind schon gemerkt: Ton, sonst nichts
    }
    ton('press');
    return verarbeiten(d, btn, quelle);
  }
  function verloren(btn, quelle) {
    S.weg++; zahlen(true);
    if (quelle === 'demo') blase(btn, 'verloren');
  }

  // ---------- Anzeige über der Bühne: Ziel-Ziffern, Zähler ----------
  const chipsEl = $('#chips');
  function chips() {
    const n = S.done + S.schlange.length; // so viele Ziffern hat das Spiel schon (oder gemerkt)
    if (chipsEl.children.length !== 4) chipsEl.innerHTML = '<span class="chip"></span>'.repeat(4);
    [...chipsEl.children].forEach((c, i) => {
      c.textContent = S.reihe[i] || '';
      c.classList.toggle('jetzt', i === n && S.phase === 'spiel');
      c.classList.toggle('fertig', i < n);
    });
  }
  function zahlen(stoss) {
    const w = $('#weg'); w.textContent = S.weg;
    if (stoss) { w.parentNode.classList.remove('stoss'); void w.parentNode.offsetWidth; w.parentNode.classList.add('stoss'); }
    $('#zeit').textContent = S.zeit != null ? (S.zeit / 1000).toFixed(1).replace('.', ',') + ' s' : '…';
  }
  // kleine Blase „verloren“ über der Taste (nur im Beispiel, damit man es sieht)
  function blase(btn, txt) {
    const b = document.createElement('span'); b.className = 'blase'; b.textContent = txt;
    b.style.left = (btn.offsetLeft + btn.offsetWidth / 2) + 'px'; b.style.top = (640 + btn.offsetTop + btn.offsetHeight / 2) + 'px'; // steigt aus der getippten Taste auf
    welt.appendChild(b); setTimeout(() => b.remove(), 900);
  }
  // Finger-Punkt auf der Taste (nur im Beispiel)
  function finger(btn) {
    const p = document.createElement('span'); p.className = 'finger';
    p.style.left = (btn.offsetLeft + btn.offsetWidth / 2) + 'px'; p.style.top = (640 + btn.offsetTop + btn.offsetHeight / 2) + 'px';
    welt.appendChild(p); setTimeout(() => p.remove(), 500);
  }

  // ---------- Beispiel: ein flottes Kind tippt ----------
  // Das Kind tippt im festen Takt die nächste Ziffer, die es im Kopf hat. Hört es einen Klick, glaubt es, die Ziffer ist drin,
  // und tippt beim nächsten Takt die nächste. Ohne Ton (A) tippt es dieselbe Ziffer noch einmal. Hat es alle vier getippt,
  // schaut es nach: fehlt noch eine Ziffer und passiert gerade nichts, tippt es die fehlende.
  function demoStart() {
    neueAufgabe(S.aufgabe, false);
    S.weg = 0; S.zeit = null; zahlen();
    const gen = UHR.gen;
    S.demo = { h: 0, gen, falsch: false };
    $('#demoHinweis').textContent = `Beispiel läuft: ein Kind tippt ${TEMPO_WORT[S.tempo]}. Tipp selbst auf die Tasten, dann bist du dran.`;
    after(650, demoTakt);
  }
  function demoTakt() {
    const D = S.demo; if (!D) return;
    if (S.phase === 'jubel' || S.phase === 'wechsel') { demoStopp(false); return; }
    if (S.phase === 'fertig') { after(TEMPO[S.tempo], demoTakt); return; }
    if (D.falsch) { D.falsch = false; D.h = S.done; }
    let d = null;
    if (D.h < 4) d = S.reihe[D.h];
    else if (!S.busy && !S.schlange.length) { D.h = S.done; d = S.reihe[D.h]; }
    if (d != null) {
      const btn = KEYS[d]; btn.classList.add('down'); after(90, () => btn.classList.remove('down')); finger(btn);
      const r = tippen(d, btn, 'demo');
      if (r === 'ok' || r === 'gemerkt') D.h++;
      if (r === 'falsch') D.h = S.done;
    }
    after(TEMPO[S.tempo], demoTakt);
  }
  function demoStopp(neu) {
    S.demo = null;
    if (neu) { neueAufgabe(S.aufgabe, false); S.weg = 0; S.zeit = null; zahlen(); }
    else $('#demoHinweis').textContent = 'Jetzt du: tippe die Ziffern so schnell du magst.';
  }

  // ---------- Varianten-Tabs, Tempo, „Das gefällt mir“ ----------
  const tabs = [...document.querySelectorAll('.tabs [data-v]')], platte = $('.tabs .platte');
  function tabPlatte(sofort) {
    const b = tabs.find((t) => t.dataset.v === S.v);
    if (sofort) platte.style.transition = 'none';
    platte.style.width = b.offsetWidth + 'px'; platte.style.transform = `translateX(${b.offsetLeft}px)`;
    if (sofort) { void platte.offsetWidth; platte.style.transition = ''; }
  }
  function variante(v, start = true) {
    S.v = v;
    tabs.forEach((t) => { const on = t.dataset.v === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    document.querySelectorAll('.unterschied [data-v]').forEach((li) => li.classList.toggle('on', li.dataset.v === v));
    tabPlatte(false); wahlZeigen();
    if (start) demoStart();
  }
  // Handy: liegt das Tastenfeld nicht ganz im Bild, rollt die Seite zur Bühne (die Tabs bleiben oben kleben), dann läuft das Beispiel
  function zurBuehne() {
    if (window.innerWidth >= 900) return;
    const kp = $('#keypad').getBoundingClientRect(), karte = $('.karte'), tabsH = $('.tabs').offsetHeight;
    if (kp.top >= tabsH && kp.bottom <= window.innerHeight) return;
    window.scrollTo({ top: karte.getBoundingClientRect().top + window.scrollY - tabsH - 16, behavior: 'smooth' });
  }
  // Tippen auf den schon gewählten Tab spielt das Beispiel noch einmal
  tabs.forEach((t) => t.addEventListener('click', () => { gesehen = true; zurBuehne(); if (t.dataset.v !== S.v) variante(t.dataset.v); else demoStart(); }));
  $('#nochmal').addEventListener('click', () => { gesehen = true; zurBuehne(); demoStart(); });
  document.querySelectorAll('.tempo [data-t]').forEach((b) => b.addEventListener('click', () => {
    S.tempo = b.dataset.t; document.querySelectorAll('.tempo [data-t]').forEach((x) => x.classList.toggle('on', x === b)); gesehen = true; zurBuehne(); demoStart();
  }));
  const WAHL_KEY = 'labor-wahl', ID = 'tasten-sperre';
  const wahlLesen = () => { try { return JSON.parse(localStorage.getItem(WAHL_KEY) || '{}') || {}; } catch (e) { return {}; } };
  function wahlZeigen() {
    const w = wahlLesen()[ID];
    tabs.forEach((t) => t.classList.toggle('gewaehlt', t.dataset.v === w));
    const g = $('#gemerkt'); g.hidden = !w; if (w) $('#gemerktText').textContent = `Gemerkt: ${w}`;
  }
  $('#gefaellt').addEventListener('click', () => {
    const o = wahlLesen(); o[ID] = S.v;
    try { localStorage.setItem(WAHL_KEY, JSON.stringify(o)); } catch (e) { /* privat: geht nicht */ }
    wahlZeigen(); const g = $('#gemerkt'); g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop');
  });
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) $('#rmHinweis').hidden = false;

  // ---------- Bühne an die Breite anpassen (Handy: ganze Breite, Computer: etwas größer) ----------
  // Handy: Tabs (kleben oben) + Ziel-Leiste + Bühne passen zusammen auf den Bildschirm, sonst wird die Bühne etwas kleiner.
  // Die Höhe zählt nur beim Start und bei großen Änderungen (Drehen), nicht wenn die Browser-Leiste beim Rollen ein- und ausfährt.
  let hoehe = 0, breiteAlt = 0;
  function anpassen() {
    const r = $('#rahmen'), w = r.clientWidth, breit = window.innerWidth >= 900;
    if (!hoehe || window.innerWidth !== breiteAlt || Math.abs(window.innerHeight - hoehe) > 150) hoehe = window.innerHeight;
    breiteAlt = window.innerWidth;
    const platz = hoehe - $('.tabs').offsetHeight - 16 - $('.ziel').offsetHeight;
    let k = Math.min(w / 390, breit ? Math.min(1.3, (window.innerHeight - 150) / GEO.H) : Math.min(1, platz / GEO.H)); // Computer: Bühne füllt die Karte (höchstens 1,3-fach)
    k = Math.max(0.6, k);
    $('#buehne').style.transform = `scale(${k})`; r.style.height = GEO.H * k + 'px';
    tabPlatte(true);
  }
  window.addEventListener('resize', anpassen);

  // ---------- Start ----------
  tonStart();
  // Bürsten- und Krümel-Bilder schon beim Laden entpacken, sonst stockt die allererste Bürste kurz
  const vorrat = ['buerste-seite', 'buerste-pose', 'kruemel-kruemelSchoko', 'kruemel-splitter'].map((n) => { const i = new Image(); i.src = `bilder/${n}.webp`; if (i.decode) i.decode().catch(() => {}); return i; });
  window.addEventListener('pagehide', () => { vorrat.length = 0; });
  ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, tonFrei, { passive: true, capture: true })); // vor dem Tasten-Tipp, damit schon der erste Tipp klingt
  neueAufgabe(0, false); zahlen();
  anpassen(); variante('A', false);
  requestAnimationFrame((t) => { last = t; requestAnimationFrame(loop); });
  // Bilder fertig geladen UND Tastenfeld im Bild (am Handy erst nach dem Runterrollen)? Dann startet das Beispiel einmal von selbst
  const bilder = [...document.images];
  const geladen = Promise.all(bilder.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; }))));
  const imBild = new Promise((res) => {
    if (!('IntersectionObserver' in window)) { res(); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); res(); } }, { threshold: 0.9 });
    io.observe($('#keypad'));
  });
  Promise.all([geladen, imBild]).then(() => setTimeout(() => { if (!gesehen && !S.demo && S.done === 0 && S.weg === 0) demoStart(); gesehen = true; }, 400));
  window.LABOR = { S, Z, demoStart, variante, tippen, KEYS, UHR }; // für die Tests (werkzeug/test.js)
})();
