// Probe „Bonbons fliegen ins Glas“: drei Varianten des Bonbon-Flugs zum Vergleichen.
// A ist eine genaue Kopie von UPG.candyArc + flyCandies (gurgel-prototyp js/ui-start.js 229 bis 318, js/ui-daily.js flyTo 177 bis 188).
// B ist Prototyp 2 (r2/vorarbeit/bewegung/proto/2-flug.html): Schwung holen, Bogen mit Dauer nach Strecke, Glas fängt mit Feder.
// C ist B ohne Schwung holen und ohne weißen Ring, feste 380 ms.
// B und C (Prüfung 7.12.): Bonbons erscheinen erst beim eigenen Start, liegen über dem „+N“-Schild und starten am Bonbon-Zeichen darin,
// sonst wäre das Schwung holen auf der Startseite unter dem Schild versteckt und B fast gleich wie C.
// Bewegt wird nur transform und opacity (flüssig auf dem Handy). Alle Zeiten in ms.
(function () {
  'use strict';

  // ---------- Einstellbare Werte ----------
  const PROBE_ID = 'bonbon-flug';     // Name dieser Probe im Speicher
  const SPEICHER = 'labor-wahl';      // gemeinsamer Speicher aller Proben: { probe: variante }
  const ZEITLUPE = 4;                 // so viel langsamer läuft alles, wenn „Zeitlupe“ an ist
  const VORLAUF_TRUHE = 300;          // Truhe: so lange nach dem Tippen fliegt das erste Bonbon los (in der App: 380 ms nach dem Deckel)
  const AUTOSTART = 700;              // so lange nach dem Öffnen der Seite spielt die Probe von selbst einmal ab
  const TON_LAUT = 0.45;              // Lautstärke des Pop-Tons (wie in der App js/sound.js VOL.pop)
  const VIBRATION = 12;               // Vibration beim letzten Bonbon (ms, wie in der App „Belohnung“)

  // Orte: gemessen in der echten App (Handy 390 × 844). Die Bühne zeigt 390 × 512, bei der Truhe ab Höhe 143.
  const ORTE = {
    start20: { bild: 'start', gain: 20, von: 17, sx: 195, sy: 314, plus: true, minN: 3 },      // Startseite: Monster-Mitte → Zähler oben
    start3: { bild: 'start', gain: 3, von: 17, sx: 195, sy: 314, plus: true, minN: 3 },
    truhe: { bild: 'truhe', gain: 5, von: 12, sx: 195, sy: 302.25 - 143, plus: false, minN: 1 }, // Truhe im Blatt → Glas-Schild
  };
  const PLUS_VOR = 380;               // Startseite: erst „+N“ zeigen (360 ms Plopp), nach so vielen ms fliegt das erste Bonbon

  // Variante A: so wie heute (js/ui-start.js CANDY_FLY_*)
  const A = {
    flugMs: 720,                      // so lange fliegt jedes Bonbon, egal wie weit
    abstand: 80,                      // so viel später startet das nächste
    hoechstens: 8,                    // höchstens so viele fliegen sichtbar (gezählt wird trotzdem bis zum Ende)
    kurve: 'cubic-bezier(.45,0,.7,1)',// langsam los, schnell in der Mitte, bremst vor dem Ziel
    hitMs: 260,                       // Hüpfer des Zählers je Landung (CSS d2cHit)
  };
  // Variante B: Prototyp 2
  const B = {
    schwung: true,                    // Schwung holen vor dem Abflug
    schwungMs: 110,                   // … so lange
    schwungGroesse: 1.12,             // … so groß wird das Bonbon dabei
    schwungTiefe: 6,                  // … so weit sinkt es ab (Punkte)
    stauchen: 0.94,                   // … so flach wird es (Höhe im Verhältnis zur Breite)
    dauerMin: 380, dauerMax: 600,     // Flugdauer nach Strecke: zwischen diesen Grenzen …
    abStrecke: 200, proPunkt: 0.32,   // … 380 ms bei 200 Punkten Weg, je Punkt mehr 0,32 ms dazu
    festMs: 0,                        // 0 = Dauer nach Strecke; sonst feste Dauer
    bogen: 0.28,                      // Bogen: Kontrollpunkt so weit seitlich (Anteil der Strecke)
    streuung: 0.2,                    // Bogen je Bonbon ±20 % (0,22 / 0,28 / 0,34), damit 8 Bonbons nicht auf einer Schiene fahren
    kurve: [0.5, 0, 0.6, 1],          // weich los, zügig an: fliegt INS Ziel, bremst nicht davor
    endGroesse: 0.42,                 // so klein kommt es im Glas an
    drehung: 220,                     // so weit dreht es sich im Flug (Grad)
    abstand: 90,                      // Abstand zwischen zwei Bonbons (Fänge hörbar getrennt)
    feder: [26, 0.42],                // Glas-Feder: Kraft omega, Dämpfung zeta (schwingt 1 bis 2 Mal, ruht nach etwa 300 ms)
    stoss: 0.10, stossLetzter: 0.20,  // so viel größer wird das Glas beim Fang (letztes Bonbon doppelt)
    ring: true, ringMs: 260,          // weißer Ring beim Fang
    tonJedes: true,                   // Pop bei jedem Fang (A: nur bei jedem zweiten)
  };
  // Variante C: wie B, aber ohne Schwung, ohne Ring, feste Dauer
  const C = Object.assign({}, B, { schwung: false, festMs: 380, ring: false });

  // ---------- Bausteine ----------
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const shell = $('#shell'), buehne = $('.buehne');
  const zielStart = $('.sh-head .d2c-pill'), zielTruhe = $('.d2c-n[data-fuer="truhe"]'), kopf = $('.sh-head');
  const BONBON_BILD = 'bilder/bonbon.png';
  // Bonbon-Zeichen der App (js/ui-start.js Zeile 351, Linien-Symbol) im Stil von X.ic()
  const CANDY = '<path d="M10 7v10.9"/><path d="M14 6.1V17"/><path d="M16 7V3a1 1 0 0 1 1.707-.707 2.5 2.5 0 0 0 2.152.717 1 1 0 0 1 1.131 1.131 2.5 2.5 0 0 0 .717 2.152A1 1 0 0 1 21 8h-4"/><path d="M16.536 7.465a5 5 0 0 0-7.072 0l-2 2a5 5 0 0 0 0 7.07 5 5 0 0 0 7.072 0l2-2a5 5 0 0 0 0-7.07"/><path d="M8 17v4a1 1 0 0 1-1.707.707 2.5 2.5 0 0 0-2.152-.717 1 1 0 0 1-1.131-1.131 2.5 2.5 0 0 0-.717-2.152A1 1 0 0 1 3 16h4"/>';
  const ic = (size, color, sw) => `<svg class="sh-i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${CANDY}</svg>`;
  zielStart.querySelector('.ic-candy').outerHTML = ic(18, 'currentColor', 2.4);   // wie candyPill()
  zielTruhe.querySelector('.ic-candy').outerHTML = ic(16, '#F2639C', 2.4);        // wie die Glas-Zeile im Blatt

  // Kurve wie CSS cubic-bezier(x1,y1,x2,y2) als Funktion (aus js/util.js G.bezier)
  function bezier(x1, y1, x2, y2) {
    const bx = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
    const by = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1, t = x; for (let i = 0; i < 30; i++) { if (bx(t) < x) a = t; else b = t; t = (a + b) / 2; } return by(t); };
  }
  // Feder der App (js/util.js G.springStep): state = { v, vel }, in kleinen Teilschritten gerechnet
  function springStep(s, target, dt, omega, zeta) {
    const total = Math.min(dt, 120) / 1000, n = Math.max(1, Math.ceil((total * omega) / 0.2)), h = total / n;
    for (let i = 0; i < n; i++) { const a = -omega * omega * (s.v - target) - 2 * zeta * omega * s.vel; s.vel += a * h; s.v += s.vel * h; }
    return s.v;
  }
  // Stoß so berechnen, dass die Feder von ihrem jetzigen Zustand aus genau bis „1 + spitze“ schwingt (z. B. 0,10 = +10 %).
  // Läuft sie schon höher, gibt es keinen Stoß mehr (die Fänge addieren sich also nie zu einem Riesen-Hüpfer).
  function stossBisSpitze(s, spitze, omega, zeta) {
    const spitzeVon = (dv) => { const t = { v: s.v, vel: s.vel + dv }; let m = t.v; for (let i = 0; i < 40; i++) { springStep(t, 1, 8, omega, zeta); m = Math.max(m, t.v); } return m; };
    const ziel = 1 + spitze; if (spitzeVon(0) >= ziel) return 0;
    let lo = 0, hi = 40; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (spitzeVon(mid) < ziel) lo = mid; else hi = mid; }
    return hi;
  }
  // Ort eines Elements im (gezoomten) App-Rahmen, wie UPG.inRoot in der App
  function inRoot(el) {
    const rr = shell.getBoundingClientRect(), z = rr.width / (shell.offsetWidth || rr.width) || 1, b = el.getBoundingClientRect();
    return { x: (b.left - rr.left) / z, y: (b.top - rr.top) / z, w: b.width / z, h: b.height / z };
  }

  // ---------- Zustand ----------
  let variante = 'A', ort = 'start20', tempo = 1, tonAn = true, laufNr = 0;
  let uhren = [], animationen = [];
  const z = (ms) => ms * tempo;                                  // Zeit mit Zeitlupe
  const spaeter = (fn, ms) => { const nr = laufNr; uhren.push(setTimeout(() => { if (nr === laufNr) fn(); }, z(ms))); };
  const merk = (a) => { animationen.push(a); return a; };

  // ---------- Ton (Web Audio, damit 90 ms Abstand sauber hörbar sind) ----------
  let ctx = null, puffer = null;
  function tonBereit() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      try {
        const bin = atob(String(window.POP_TON || '').split(',')[1] || ''), arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        ctx.decodeAudioData(arr.buffer, (b) => { puffer = b; }, () => { /* ohne Ton weiter */ });
      } catch (e) { /* ohne Ton weiter */ }
      try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) { /* iPhone: Ton freischalten */ }
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function pop() {
    if (!tonAn || !ctx || !puffer || ctx.state !== 'running') return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = TON_LAUT; s.buffer = puffer; s.connect(g).connect(ctx.destination); s.start();
  }
  const brumm = () => { try { if (navigator.vibrate) navigator.vibrate(VIBRATION); } catch (e) { /* egal */ } };

  // ---------- Glas-Feder (B, C) ----------
  const feder = { v: 1, vel: 0, raf: 0, last: 0, el: null };
  function federStoss(el, spitze, K) {
    if (feder.el !== el) { federAus(); feder.el = el; }
    el.style.transition = 'opacity 250ms ease'; // die App-Regel „transform 90ms“ würde die Feder verschmieren
    el.style.willChange = 'transform';          // eigene Ebene: die Feder muss das Schild nicht jedes Bild neu malen
    feder.vel += stossBisSpitze(feder, spitze, K.feder[0], K.feder[1]);
    if (!feder.raf) { feder.last = performance.now(); feder.raf = requestAnimationFrame((t) => federSchritt(t, K)); }
  }
  function federSchritt(t, K) {
    const dt = Math.min(40, t - feder.last) / tempo; feder.last = t;
    springStep(feder, 1, dt, K.feder[0], K.feder[1]);
    if (feder.el) feder.el.style.transform = `scale(${feder.v.toFixed(4)})`;
    if (Math.abs(feder.vel) < 0.002 && Math.abs(feder.v - 1) < 0.001) { federAus(); return; }
    feder.raf = requestAnimationFrame((x) => federSchritt(x, K));
  }
  function federAus() {
    if (feder.raf) cancelAnimationFrame(feder.raf);
    if (feder.el) { feder.el.style.transform = ''; feder.el.style.transition = ''; feder.el.style.willChange = ''; }
    feder.raf = 0; feder.v = 1; feder.vel = 0; feder.el = null;
  }

  // ---------- Ein Bonbon-Bild an den Start legen (wie candyArc) ----------
  function bonbon(sx, sy) {
    const c = document.createElement('i'); c.className = 'd2c-fly';
    c.innerHTML = `<img src="${BONBON_BILD}" width="26" height="20" alt="">`;
    c.style.left = (sx - 13) + 'px'; c.style.top = (sy - 10) + 'px'; shell.appendChild(c);
    return c;
  }

  // ---------- Variante A: genaue Kopie von candyArc ----------
  function flugA(o) {
    const { sx, sy, ex, ey, n } = o, T0 = o.t0;
    let landed = 0;
    for (let i = 0; i < n; i++) {
      const c = bonbon(sx, sy);
      const jx = ((i % 3) - 1) * 34, mx = (sx + ex) / 2 + 40 + jx, my = Math.min(sy, ey) - 50 - (i % 2) * 36, fr = [];
      for (let s = 0; s <= 12; s++) {
        const t = s / 12, x = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex, y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey;
        fr.push({ transform: `translate(${(x - sx).toFixed(1)}px, ${(y - sy).toFixed(1)}px) rotate(${(t * 300 * (i % 2 ? 1 : -1)).toFixed(0)}deg) scale(${(1.1 - t * 0.5).toFixed(2)})`, opacity: t > 0.94 ? 0 : 1 });
      }
      merk(c.animate(fr, { duration: z(A.flugMs), delay: z(T0 + i * A.abstand), easing: A.kurve, fill: 'both' }));
      spaeter(() => { c.remove(); landed++; o.onLand(landed, n); }, T0 + i * A.abstand + A.flugMs - 30);
    }
    return T0 + (n - 1) * A.abstand + A.flugMs;
  }

  // ---------- Varianten B und C: Schwung (nur B), Bogen, ins Ziel hinein ----------
  function flugFeder(o, K) {
    const { sx, sy, ex, ey, n } = o, ease = bezier(K.kurve[0], K.kurve[1], K.kurve[2], K.kurve[3]);
    let landed = 0, ende = 0;
    for (let i = 0; i < n; i++) {
      const c = bonbon(sx, sy);
      // B und C: jedes Bonbon erscheint erst, wenn es selbst dran ist, und liegt ÜBER dem „+N“-Schild.
      // Sonst wartet es unsichtbar unter dem Schild (wie in A), und das Schwung holen von B wäre auf der Startseite gar nicht zu sehen.
      // Für den Einbau in die App: genau so übernehmen (Bonbon über dem Schild, vor dem eigenen Start unsichtbar).
      c.style.zIndex = '42'; c.style.opacity = '0';
      const tief = K.schwung ? K.schwungTiefe : 0, s0 = K.schwung ? K.schwungGroesse : 1;
      const ax = sx, ay = sy + tief, dist = Math.hypot(ex - ax, ey - ay) || 1;
      const ms = K.festMs || Math.round(Math.max(K.dauerMin, Math.min(K.dauerMax, K.dauerMin + (dist - K.abStrecke) * K.proPunkt)));
      const bogen = K.bogen * (1 + ((i % 3) - 1) * K.streuung);
      // Kontrollpunkt seitlich zur Flugrichtung (links herum), damit die Bahn rund wirkt
      const cx = (ax + ex) / 2 - (ey - ay) / dist * dist * bogen, cy = (ay + ey) / 2 + (ex - ax) / dist * dist * bogen;
      const wind = K.schwung ? K.schwungMs : 0, alle = wind + ms, w = wind / alle, dreh = i % 2 ? 1 : -1;
      const kf = [{ offset: 0, transform: 'translate(0px, 0px) rotate(0deg) scale(1, 1)', easing: 'cubic-bezier(.2,.8,.2,1)' }];
      if (wind) kf.push({ offset: w, transform: `translate(0px, ${tief}px) rotate(0deg) scale(${s0}, ${(s0 * K.stauchen).toFixed(3)})` });
      for (let k = 1; k <= 20; k++) {
        const t = ease(k / 20), u = 1 - t;
        const x = u * u * ax + 2 * u * t * cx + t * t * ex, y = u * u * ay + 2 * u * t * cy + t * t * ey;
        const sc = (s0 + (K.endGroesse - s0) * t).toFixed(3);
        kf.push({ offset: w + (1 - w) * (k / 20), transform: `translate(${(x - sx).toFixed(1)}px, ${(y - sy).toFixed(1)}px) rotate(${(t * K.drehung * dreh).toFixed(0)}deg) scale(${sc}, ${sc})` });
      }
      kf.forEach((k) => { k.opacity = 1; });
      const start = o.t0 + i * K.abstand;
      // fill „forwards“: vor dem eigenen Start gilt opacity 0 (unsichtbar), danach fliegt es sichtbar
      const a = merk(c.animate(kf, { duration: z(alle), delay: z(start), easing: 'linear', fill: 'forwards' }));
      const nr = laufNr;
      a.onfinish = () => { if (nr !== laufNr) return; c.remove(); landed++; o.onLand(landed, n); };
      ende = Math.max(ende, start + alle);
    }
    return ende;
  }

  // weißer Ring beim Fang (B)
  function ring(ex, ey, d, K) {
    const r = document.createElement('i'); r.className = 'lb-ring';
    r.style.left = (ex - d / 2) + 'px'; r.style.top = (ey - d / 2) + 'px'; r.style.width = d + 'px'; r.style.height = d + 'px';
    shell.appendChild(r);
    const a = merk(r.animate([{ transform: 'scale(.6)', opacity: 0.9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: z(K.ringMs), easing: 'cubic-bezier(.2,.8,.2,1)' }));
    a.onfinish = () => r.remove();
  }

  // ---------- Abspielen ----------
  function stopp() {
    laufNr++;
    uhren.forEach(clearTimeout); uhren = [];
    animationen.forEach((a) => { try { a.cancel(); } catch (e) { /* egal */ } }); animationen = [];
    $$('#shell .d2c-fly, #shell .d2c-plus, #shell .lb-ring').forEach((e) => e.remove());
    federAus();
    [zielStart, zielTruhe].forEach((e) => { e.classList.remove('d2c-hit'); e.style.animationDuration = ''; });
  }
  function abspielen() {
    stopp();
    const o = ORTE[ort], istStart = o.bild === 'start';
    const ziel = istStart ? zielStart : zielTruhe, b = ziel.querySelector('b');
    b.textContent = o.von;
    const p = inRoot(ziel);
    const ex = istStart ? p.x + 18 : p.x + 16, ey = p.y + p.h / 2;   // Ziel: das Bonbon-Zeichen im Schild (wie in der App)
    const n = Math.max(o.minN, Math.min(A.hoechstens, o.gain)), K = variante === 'B' ? B : C;
    const onLand = (landed) => {
      b.textContent = o.von + Math.round(o.gain * landed / n);  // Zahl zählt mit jedem Bonbon hoch
      const letzter = landed === n;
      if (variante === 'A') {
        ziel.style.animationDuration = z(A.hitMs) + 'ms';
        ziel.classList.remove('d2c-hit'); void ziel.offsetWidth; ziel.classList.add('d2c-hit'); // im Blatt ohne Wirkung, wie in der App
        if (landed % 2 || letzter) pop();
      } else {
        federStoss(ziel, letzter ? K.stossLetzter : K.stoss, K);
        if (K.ring) ring(ex, ey, p.h + 4, K);
        if (K.tonJedes || landed % 2 || letzter) pop();
      }
      if (letzter) brumm();
    };
    const los = (t0, sx = o.sx, sy = o.sy) => {
      const arg = { sx, sy, ex, ey, n, t0, onLand };
      return variante === 'A' ? flugA(arg) : flugFeder(arg, K);
    };
    if (o.plus) {
      // „+20“ ploppt am Monster auf, dann fliegen die Bonbons (genau wie flyCandies)
      const plus = document.createElement('div'); plus.className = 'd2c-plus';
      plus.innerHTML = `${ic(22, '#F2639C', 2.4)}<b>+${o.gain}</b>`;
      plus.style.left = o.sx + 'px'; plus.style.top = o.sy + 'px'; shell.appendChild(plus);
      merk(plus.animate([{ transform: 'translate(-50%,-50%) scale(0.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.12)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: z(360), easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'both' }));
      // B und C: die Bonbons springen aus dem Bonbon-Zeichen im Schild (links), nicht aus der Mitte,
      // damit sie die Zahl „+20“ nicht verdecken. A startet wie heute in der Mitte (dort unsichtbar unter dem Schild).
      const zeichenX = o.sx - plus.offsetWidth / 2 + 14 + 11;   // 14 = Innenabstand links, 11 = halbe Breite des Zeichens (22)
      const tEnd = variante === 'A' ? los(PLUS_VOR) : los(PLUS_VOR, zeichenX, o.sy);
      merk(plus.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-90%) scale(0.9)' }], { duration: z(320), delay: z(Math.max(PLUS_VOR + 200, tEnd - 500)), fill: 'forwards' }));
      spaeter(() => plus.remove(), tEnd + 200);
    } else {
      spaeter(() => los(0), VORLAUF_TRUHE);
    }
  }

  // ---------- Bühne an die Breite anpassen ----------
  function passend() { const k = buehne.clientWidth / 390; shell.style.transform = `scale(${k})`; }
  window.addEventListener('resize', passend);
  if (window.ResizeObserver) new ResizeObserver(passend).observe(buehne);
  passend();

  // ---------- Wahl merken ----------
  function wahlLesen() { try { const o = JSON.parse(localStorage.getItem(SPEICHER) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  function gewaehlt() { return wahlLesen()[PROBE_ID] || null; }
  const HERZ = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/></svg>';
  const HAKEN = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;
  $$('.tabs .wahl').forEach((w) => { w.innerHTML = HAKEN(13, '#173300'); });
  const knopfWahl = $('#gefaellt');
  function wahlZeigen() {
    const g = gewaehlt(), hier = g === variante;
    knopfWahl.classList.toggle('an', hier); knopfWahl.setAttribute('aria-pressed', String(hier));
    knopfWahl.innerHTML = hier ? `${HAKEN(22, 'currentColor')}Gefällt mir` : `${HERZ}Das gefällt mir`;
    $$('.tabs button').forEach((t) => t.classList.toggle('gewaehlt', t.dataset.v === g));
  }
  knopfWahl.addEventListener('click', () => {
    const o = wahlLesen(); o[PROBE_ID] = variante;
    try { localStorage.setItem(SPEICHER, JSON.stringify(o)); } catch (e) { /* Speicher gesperrt: nur anzeigen */ }
    wahlZeigen();
  });

  // ---------- Umschalten ----------
  function platte(leiste, idx) { const pl = leiste.querySelector('.plate'); if (pl) pl.style.transform = `translateX(${idx * 100}%)`; }
  function varianteSetzen(v, spielen) {
    variante = v;
    const tabs = $$('.tabs button');
    tabs.forEach((t, i) => { const on = t.dataset.v === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); if (on) platte($('.tabs'), i); });
    $$('.texte .satz').forEach((s) => s.classList.toggle('an', s.dataset.v === v));
    hinweise(); wahlZeigen();
    if (spielen) abspielen();
  }
  function ortSetzen(o, spielen) {
    ort = o; buehne.dataset.ort = o;
    const istStart = ORTE[o].bild === 'start';
    kopf.style.display = istStart ? '' : 'none'; zielTruhe.style.display = istStart ? 'none' : '';
    $$('#orte button').forEach((t, i) => { const on = t.dataset.ort === o; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); if (on) platte($('#orte'), i); });
    hinweise();
    if (spielen) abspielen();
  }
  function hinweise() { $('#hinweis-truhe').hidden = !(variante === 'A' && ort === 'truhe'); }
  $$('.tabs button').forEach((t) => t.addEventListener('click', () => varianteSetzen(t.dataset.v, true)));
  $$('.texte .satz').forEach((s) => s.addEventListener('click', () => varianteSetzen(s.dataset.v, true)));
  $$('#orte button').forEach((t) => t.addEventListener('click', () => ortSetzen(t.dataset.ort, true)));
  $('#nochmal').addEventListener('click', abspielen);
  buehne.addEventListener('click', abspielen);
  buehne.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abspielen(); } });
  const zl = $('#zeitlupe');
  zl.addEventListener('click', () => { tempo = tempo === 1 ? ZEITLUPE : 1; zl.classList.toggle('an', tempo !== 1); zl.setAttribute('aria-pressed', String(tempo !== 1)); abspielen(); });
  const tn = $('#ton');
  function tonZeigen() { tn.classList.toggle('an', tonAn); tn.setAttribute('aria-pressed', String(tonAn)); tn.textContent = tonAn ? 'Ton an' : 'Ton aus'; }
  tn.addEventListener('click', () => { tonAn = !tonAn; tonZeigen(); });
  // jede Berührung schaltet den Ton frei (Browser erlauben Ton erst nach einem Tipp)
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => document.addEventListener(ev, tonBereit, { capture: true, passive: true }));
  // Tasten am PC: 1 / 2 / 3 oder a / b / c = Variante, Leertaste = nochmal (außer auf Knöpfen)
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), m = { 1: 'A', 2: 'B', 3: 'C', a: 'A', b: 'B', c: 'C' }[k];
    if (m) varianteSetzen(m, true);
    else if (k === ' ' && !/^(BUTTON|A)$/.test(document.activeElement && document.activeElement.tagName) && document.activeElement !== buehne) { e.preventDefault(); abspielen(); }
  });
  // „Bewegung reduzieren“ nur als Hinweis (hier soll man die Bewegung ja sehen)
  try { $('#hinweis-ruhe').hidden = !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* egal */ }

  // ---------- Start ----------
  tonZeigen();
  ortSetzen('start20', false);
  varianteSetzen(gewaehlt() || 'A', false);
  spaeter(abspielen, AUTOSTART);
  // Für Tests: window.labor.spielen('B', 'truhe')
  window.labor = { spielen: (v, o) => { if (o) ortSetzen(o, false); varianteSetzen(v || variante, true); }, zeitlupe: (f) => { tempo = f || 1; }, stand: () => ({ variante, ort, tempo, zahl: (ORTE[ort].bild === 'start' ? zielStart : zielTruhe).querySelector('b').textContent }) };
})();
