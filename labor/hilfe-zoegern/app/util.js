// Grundwerkzeuge: Mathe, virtuelle Uhr (Zeitlupe, Anhalten, bild-genaues Springen), Tweens, Federn,
// Abbruch von Abläufen, SVG-Helfer.
(function () {
  const G = (window.G = {});
  const NS = 'http://www.w3.org/2000/svg';

  G.lerp = (a, b, t) => a + (b - a) * t;
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.smooth = (t) => t * t * (3 - 2 * t);
  G.rand = (a, b) => a + Math.random() * (b - a);

  G.ease = {
    linear: (t) => t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    inCubic: (t) => t * t * t,
    inQuad: (t) => t * t,
    outQuad: (t) => 1 - (1 - t) * (1 - t),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outBackSoft: (t) => { const c1 = 1.1, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    // Feder mit Überschwinger; zeta = Dämpfung (0.55 laut Spezifikation, 0.35 für den Mund-Pop)
    spring: (zeta = 0.55, freq = 2.2) => (t) => {
      if (t >= 1) return 1;
      const w = freq * Math.PI * 2;
      const wd = w * Math.sqrt(1 - zeta * zeta);
      return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
    },
  };

  // ---------- d11 Bewegungs-Sprache: feste Zeiten + 4 Kurven (KONZEPT-D11 Abschnitt 3) ----------
  // Dieselben Werte stehen als CSS-Variablen in css/style.css (--t-… und --e-…). Ändert man hier etwas, dort mit ändern.
  G.T = {
    tap: 90,     // Tipp: Knopf drücken (kurzes Eindrücken)
    short: 150,  // kurz: kleine Zustandswechsel (Schalter, Häkchen)
    gone: 180,   // Weg: Dinge verschwinden
    base: 240,   // Basis: Blätter, Karten, Tabs
    move: 360,   // Fahrt: Übergaben zwischen Bildschirmen
    show: 700,   // Show: Jubel (Aufgabe/Runde), kurze Signature-Moves
    hero: 1400,  // Held: große Momente (immer überspringbar)
    sel: 180,    // r2 a1-bewegung: Auswahl-Platte gleitet zum neu gewählten Teil (CONFIG.motion.selMs, CSS --t-sel)
    rm: 120,     // r2 a1-bewegung: „Weniger Bewegung“ – nur so lange überblenden (CONFIG.motion.rmFadeMs, CSS --t-rm)
  };
  // r2 a1-bewegung: die drei Federn der App für G.springStep(state, ziel, dt, omega, zeta) – [Kraft omega, Dämpfung zeta]
  // snappy = Platten, Schalter, Regler · playful = Karussells (schwingt etwas nach) · soft = große Verwandlungen, Mund-Größe
  // (gleiche Zahlen wie js/config.js CONFIG.motion.springs; Eingaben gelten, sobald die Feder zu 90 % angekommen ist)
  G.SPRING = { snappy: [22, 1], playful: [16, 0.75], soft: [10, 1] };
  // Kurve aus 4 Zahlen wie CSS cubic-bezier(x1,y1,x2,y2) → Funktion t (0…1) → Fortschritt
  G.bezier = (x1, y1, x2, y2) => {
    const bx = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
    const by = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
    const dx = (t) => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = bx(t) - x, d = dx(t); if (Math.abs(e) < 1e-4 || Math.abs(d) < 1e-6) break; t -= e / d; }
      if (t < 0 || t > 1) { let a = 0, b = 1; t = x; for (let i = 0; i < 20; i++) { if (bx(t) < x) a = t; else b = t; t = (a + b) / 2; } }
      return by(t);
    };
  };
  // Die 4 Kurven (gleiche Zahlen wie --e-out/--e-in/--e-move/--e-pop in style.css)
  G.CURVE_CSS = {
    out: 'cubic-bezier(.2,.8,.2,1)',   // ankommen: schnell rein, weich aus
    in: 'cubic-bezier(.4,0,1,1)',      // gehen: weich los, schnell weg
    move: 'cubic-bezier(.65,0,.35,1)', // Übergabe: von A nach B (weich an beiden Enden)
    pop: 'cubic-bezier(.3,1.5,.5,1)',  // verspielt: schießt kurz über das Ziel hinaus
  };
  G.curve = { out: G.bezier(0.2, 0.8, 0.2, 1), in: G.bezier(0.4, 0, 1, 1), move: G.bezier(0.65, 0, 0.35, 1), pop: G.bezier(0.3, 1.5, 0.5, 1) };

  // ---------- d11: EIN Schalter „Bewegung reduzieren“ für die ganze App ----------
  // An, wenn das Handy „Bewegung reduzieren“ eingestellt hat (iOS/Android/Windows) ODER in den App-Einstellungen settings.calm = true steht.
  // Dann: Überblenden statt Sprünge, keine Teilchen (Konfetti, Funkeln), Karussell ohne Hüpfen/Zappeln, Atmen nur ganz leicht.
  // CSS nutzt @media (prefers-reduced-motion); zusätzlich steht die Klasse html.rm bereit (gesetzt, solange der Schalter an ist – z. B. für eine spätere App-Einstellung).
  let rmMq = null; try { rmMq = matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { rmMq = null; }
  let rmCalm = null; // App-Einstellung (null = noch nicht gelesen)
  const rmApply = () => { try { document.documentElement.classList.toggle('rm', G.reduced()); } catch (e) { /* egal */ } };
  G.reduced = () => {
    if (rmCalm === null && window.Progress && Progress.settings) { try { rmCalm = Progress.settings().calm === true; } catch (e) { rmCalm = false; } }
    return !!((rmMq && rmMq.matches) || rmCalm);
  };
  try { if (rmMq) (rmMq.addEventListener ? rmMq.addEventListener('change', rmApply) : rmMq.addListener(rmApply)); } catch (e) { /* alte Browser */ }
  window.addEventListener('gurgel-settings', (e) => { rmCalm = !!(e.detail && e.detail.calm === true); rmApply(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rmApply); else rmApply();

  // ---------- Virtuelle Uhr ----------
  // Alle Animationen laufen auf G.now (ms). G.timeScale < 1 = Zeitlupe. G.paused hält alles an.
  G.now = 0;
  G.timeScale = 1;
  G.paused = false;
  const tickers = new Set();
  const timers = [];
  G.onTick = (fn) => { tickers.add(fn); return () => tickers.delete(fn); };

  // Absturzsicher (21.11.): ein Fehler in EINEM Zeitgeber/Ticker darf nie die ganze Spieluhr anhalten
  // (vorher fror die App bis zum Neuladen ein). Jeder Fehler wird nur einmal in der Konsole gemeldet.
  const seenErr = new Set();
  function report(e) {
    const key = String((e && e.stack) || e).slice(0, 300);
    if (seenErr.has(key)) return;
    seenErr.add(key);
    console.error('[Spieluhr] Fehler abgefangen, Spiel läuft weiter:', e);
  }
  G.reportError = report;
  function tick(dt) {
    G.now += dt;
    for (let i = timers.length - 1; i >= 0; i--) {
      const tm = timers[i];
      if (i >= timers.length) continue; // ein Zeitgeber hat die Liste verkürzt (z. B. G.dropTimers)
      if (G.now >= tm.at) { timers.splice(i, 1); try { tm.fn(); } catch (e) { report(e); } }
    }
    tickers.forEach((fn) => { try { fn(dt, G.now); } catch (e) { report(e); } });
  }
  let last = performance.now();
  // d11: Die Spieluhr folgt der echten Zeit auch bei langsamen Bildern (bis CONFIG.frameMaxMs pro Bild, Standard 120 ms ≈ 8 Bilder/s).
  // Vorher höchstens 50 ms pro Bild: unter 20 Bildern/s lief das Spiel langsamer als die Zahnbürste (die läuft in echter Zeit) –
  // der Zahn wurde erst 1–2 s nach der Bürste sauber. Längere Pausen (Tab im Hintergrund, Handy gesperrt) zählen weiter nur als ein Bild.
  const frameMax = () => (window.CONFIG && CONFIG.frameMaxMs) || 120;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now(); }); // zurück aus dem Hintergrund: kein Zeitsprung
  function frame(t) {
    requestAnimationFrame(frame); // zuerst das nächste Bild bestellen: die Uhr läuft immer weiter, auch wenn unten etwas schiefgeht
    const real = Math.max(0, Math.min(frameMax(), t - last));
    last = t;
    if (!G.paused && !G.sleep) { try { tick(real * G.timeScale); } catch (e) { report(e); } }
  }
  // Bühne schläft (LP-09/SH-09): true, solange eine deckende Seite (Lernpfad, Ich, Arena, Zimmer …) über der Bühne liegt –
  // dann rechnet die Spieluhr nicht (Karussell, Augen, Atmen ruhen). Setzt js/shell.js (stageSync); getrennt von G.paused (Testwerkzeuge).
  G.sleep = false;

  // Bildrate-Anzeige zum Testen auf dem Handy: Link mit ?fps=1 öffnen (60 = flüssig, unter 30 = ruckelig)
  if (/[?&]fps=1/.test(location.search)) {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:8px;top:calc(8px + env(safe-area-inset-top,0px));z-index:99999;padding:6px 10px;border-radius:10px;background:rgba(0,0,0,0.7);color:#7FE07F;font:800 14px/1.2 system-ui,sans-serif;pointer-events:none';
    const add = () => document.body.appendChild(box);
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
    let n = 0, t0 = performance.now(), worst = 0, prev = t0;
    const meter = (t) => {
      n++; worst = Math.max(worst, t - prev); prev = t;
      if (t - t0 >= 1000) {
        const fps = Math.round((n * 1000) / (t - t0));
        box.textContent = fps + ' fps · langsamstes Bild ' + Math.round(worst) + ' ms';
        box.style.color = fps >= 50 ? '#7FE07F' : fps >= 30 ? '#FFD15C' : '#FF7A7A';
        n = 0; t0 = t; worst = 0;
      }
      requestAnimationFrame(meter);
    };
    requestAnimationFrame(meter);
  }
  requestAnimationFrame(frame);

  // Zeit gezielt vorspulen (für die Vergleichsseite): läuft in 16-ms-Schritten, ohne auf den Bildschirm zu warten
  const chan = new MessageChannel();
  const waiters = [];
  chan.port1.onmessage = () => { const w = waiters.shift(); if (w) w(); };
  const yieldTask = () => new Promise((r) => { waiters.push(r); chan.port2.postMessage(0); });
  G.seek = async (ms, step = 16) => {
    G.paused = true;
    let t = 0;
    await yieldTask();
    while (t < ms - 0.01) {
      const d = Math.min(step, ms - t);
      tick(d);
      t += d;
      await yieldTask();
    }
    tick(0);
    await yieldTask();
  };

  G.after = (ms, fn) => { const tm = { at: G.now + ms, fn }; timers.push(tm); return tm; };
  // Zeitgeber vorzeitig löschen (z. B. beim Verlassen einer Runde): G.cancelAfter(tm) für einen, G.dropTimers(test) für alle, auf die test(tm) passt
  G.cancelAfter = (tm) => { const i = timers.indexOf(tm); if (i >= 0) timers.splice(i, 1); };
  G.dropTimers = (test) => { for (let i = timers.length - 1; i >= 0; i--) if (test(timers[i])) timers.splice(i, 1); };

  // ---------- Abläufe, die man abbrechen kann ----------
  G.epoch = 0;
  class Cancel extends Error {}
  G.Cancel = Cancel;
  G.newEpoch = () => ++G.epoch;

  G.flow = () => {
    const ep = G.epoch;
    const alive = () => ep === G.epoch;
    return {
      alive,
      wait(ms) { return new Promise((res, rej) => { G.after(ms, () => (alive() ? res() : rej(new Cancel()))); }); },
      tween(o) { return G.tween({ ...o, epoch: ep }); },
    };
  };
  G.guard = (p) => p.catch((e) => { if (!(e instanceof Cancel)) console.error(e); });

  // tween({ dur, ease, update(e, raw), epoch, delay }) -> Promise
  G.tween = ({ dur = 200, ease = G.ease.outCubic, update, epoch = null, delay = 0 }) =>
    new Promise((res, rej) => {
      const start = G.now + delay;
      const off = G.onTick(() => {
        if (epoch !== null && epoch !== G.epoch) { off(); rej(new Cancel()); return; }
        if (G.now < start) return;
        const t = dur <= 0 ? 1 : G.clamp((G.now - start) / dur, 0, 1);
        update(ease(t), t);
        if (t >= 1) { off(); res(); }
      });
    });

  // Keyframes: [[ms, value, ease?], ...] – Ease gilt für das Segment, das bei diesem Key endet
  G.keys = (frames, t, ease = G.ease.inOutSine) => {
    if (t <= frames[0][0]) return frames[0][1];
    for (let i = 1; i < frames.length; i++) {
      const [t1, v1, e] = frames[i];
      const [t0, v0] = frames[i - 1];
      if (t <= t1) return G.lerp(v0, v1, (e || ease)((t - t0) / (t1 - t0)));
    }
    return frames[frames.length - 1][1];
  };
  // Weiche Kurve durch alle Keyframes (Catmull-Rom): keine Knicke an den Bildgrenzen
  G.spline = (frames, t) => {
    const n = frames.length;
    if (t <= frames[0][0]) return frames[0][1];
    if (t >= frames[n - 1][0]) return frames[n - 1][1];
    let i = 1;
    while (frames[i][0] < t) i++;
    const p0 = frames[Math.max(0, i - 2)], p1 = frames[i - 1], p2 = frames[i], p3 = frames[Math.min(n - 1, i + 1)];
    const u = (t - p1[0]) / (p2[0] - p1[0]);
    const dt = p2[0] - p1[0];
    const m1 = ((p2[1] - p0[1]) / Math.max(1, p2[0] - p0[0])) * dt;
    const m2 = ((p3[1] - p1[1]) / Math.max(1, p3[0] - p1[0])) * dt;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2;
  };

  // ---------- Glättung ----------
  G.approach = (v, target, dt, tau) => v + (target - v) * (1 - Math.exp(-dt / Math.max(1, tau)));
  // kritisch gedämpfte Feder: weicher Anlauf UND weiches Ankommen (state = {v, vel})
  // (in kleinen Teilschritten gerechnet, damit auch sehr schnelle Federn nie aufschaukeln)
  // zeta = Dämpfung (1 = kein Überschwingen, 0.3 = schwingt deutlich nach)
  G.springStep = (s, target, dt, omega, zeta = 1) => {
    const total = Math.min(dt, 120) / 1000; // d11: bis 120 ms (wie die Spieluhr); Teilschritte halten die Feder trotzdem ruhig
    const n = Math.max(1, Math.ceil((total * omega) / 0.2));
    const h = total / n;
    for (let i = 0; i < n; i++) {
      const a = -omega * omega * (s.v - target) - 2 * zeta * omega * s.vel;
      s.vel += a * h;
      s.v += s.vel * h;
    }
    return s.v;
  };

  // ---------- SVG ----------
  G.svg = (tag, attrs = {}, parent = null) => {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) {
      if (k === 'text') el.textContent = attrs[k];
      else if (attrs[k] == null) continue; // null/undefined = Attribut weglassen (vorher landete der Text "null" im SVG → Konsolen-Fehler)
      else el.setAttribute(k, attrs[k]);
    }
    // von Anfang an unsichtbar (Deckkraft 0, z. B. Leucht-Ränder mit Weichzeichner): gleich verstecken wie in G.attr –
    // sonst rechnet Safari den Weichzeichner bei jedem Neuzeichnen der Umgebung mit (z. B. beim Mundwinkel-Ziehen)
    if (attrs.opacity != null && +attrs.opacity <= 0.001) el.style.visibility = 'hidden';
    if (parent) parent.appendChild(el);
    return el;
  };
  // Nur schreiben, was sich wirklich ändert: jedes setAttribute lässt den Browser neu zeichnen (inkl. teurer Weichzeichner) –
  // die App setzt jedes Bild hunderte Werte, die meist gleich bleiben. Das war die größte Bremse auf dem Handy (19.10.).
  // Tempo (22.11.): Elemente, die nur über G.attr geändert werden, merken sich ihre zuletzt geschriebenen Werte (G.own) –
  // dann muss der Browser nicht jedes Bild jeden Wert zurücklesen (getAttribute kostete beim Wischen ~⅙ der Rechenzeit).
  // Nur für Elemente, deren Attribute sonst niemand direkt (setAttribute) ändert; bei unbekanntem Wert wird einmal nachgelesen.
  G.own = (el) => { if (el && !el.__ac) el.__ac = {}; return el; };
  // Nur für Tests: true = alle Tempo-Abkürzungen (Merk-Werte, übersprungene Form-Updates) aus → alles wird wie früher voll geschrieben.
  // Damit vergleicht gurgel-webkit/upg/r2/perf/same.js dasselbe Bild mit und ohne Abkürzungen.
  G.perfOff = false;
  G.attr = (el, attrs) => {
    if (G.attrFreeze && el.closest && el.closest(G.attrFreeze)) return el; // nur Tempotest (?bench=1): dieser Bereich steht still
    const c = el.__ac;
    for (const k in attrs) {
      if (attrs[k] == null) { // null/undefined = Attribut entfernen statt "null" zu schreiben
        if (c) { if (c[k] === null && !G.perfOff) continue; c[k] = null; }
        if (el.hasAttribute(k)) el.removeAttribute(k);
        continue;
      }
      const v = String(attrs[k]);
      if (c && !G.perfOff) {
        if (c[k] === v) continue;
        if (c[k] === undefined && el.getAttribute(k) === v) { c[k] = v; continue; } // erster Aufruf: einmal nachlesen
        c[k] = v;
      } else { if (c) c[k] = v; if (el.getAttribute(k) === v) continue; }
      el.setAttribute(k, v);
      // Unsichtbares (Deckkraft 0) gar nicht zeichnen – sonst rechnet der Browser z. B. Weichzeichner trotzdem jedes Bild (Optik unverändert)
      if (k === 'opacity' && el instanceof SVGElement) el.style.visibility = +v <= 0.001 ? 'hidden' : '';
    }
    return el;
  };
  // Zahl für SVG-Attribute: kleine Werte (Skalierung, Deckkraft, Drehmatrix) mit 4 Nachkommastellen,
  // sonst wackelt/stockt sanftes Atmen in 1-%-Sprüngen; große Werte (Pixel) mit 2 Stellen
  G.f = (n) => { const k = Math.abs(n) < 10 ? 1e4 : 1e2; return (Math.round(n * k) / k).toString(); };
  let uid = 0;
  G.uid = (p = 'id') => `${p}${++uid}`;

  // Abgerundetes Rechteck mit 4 Radien [tl,tr,br,bl] (wie in Pencil, Radien werden passend gekürzt)
  G.rrect = (x, y, w, h, r) => {
    let [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
    const kx = Math.min(1, w / Math.max(tl + tr, bl + br, 0.001));
    const ky = Math.min(1, h / Math.max(tl + bl, tr + br, 0.001));
    const k = Math.min(kx, ky);
    tl *= k; tr *= k; br *= k; bl *= k;
    const f = G.f, c = 0.4477; // Bézier-Konstante für Viertelkreis
    return `M${f(x + tl)},${f(y)} H${f(x + w - tr)} C${f(x + w - tr * c)},${f(y)} ${f(x + w)},${f(y + tr * c)} ${f(x + w)},${f(y + tr)} V${f(y + h - br)} C${f(x + w)},${f(y + h - br * c)} ${f(x + w - br * c)},${f(y + h)} ${f(x + w - br)},${f(y + h)} H${f(x + bl)} C${f(x + bl * c)},${f(y + h)} ${f(x)},${f(y + h - bl * c)} ${f(x)},${f(y + h - bl)} V${f(y + tl)} C${f(x)},${f(y + tl * c)} ${f(x + tl * c)},${f(y)} ${f(x + tl)},${f(y)} Z`;
  };

  // Innenschatten wie in Pencil: Fläche minus versetzte Form, weichgezeichnet, in die Form geschnitten
  G.innerShadow = (parent, d, { dx = 0, dy = 0, blur = 4, color = '#000', opacity = 0.5, spread = 60 }) => {
    const id = G.uid('is');
    const cp = G.svg('clipPath', { id }, parent);
    G.svg('path', { d }, cp);
    const g = G.svg('g', { 'clip-path': `url(#${id})` }, parent);
    // Außenrahmen = Form + Rand (3 × Unschärfe + Versatz) statt einer 9999-px-Fläche
    let bb = null;
    try { const host = document.getElementById('scene') || document.querySelector('svg'); const t = G.svg('path', { d }, host); bb = t.getBBox(); t.remove(); } catch (e) { bb = null; }
    const pad = 1.5 * blur + Math.abs(dx) + Math.abs(dy) + 12;
    const outer = bb && bb.width > 0 ? `M${G.f(bb.x - pad)},${G.f(bb.y - pad)} h${G.f(bb.width + 2 * pad)} v${G.f(bb.height + 2 * pad)} h${G.f(-bb.width - 2 * pad)} Z ` : `M-${spread},-${spread} h9999 v9999 h-9999 Z `;
    const p = G.svg('path', { d: outer + d, 'fill-rule': 'evenodd', fill: color, opacity, transform: `translate(${dx},${dy})`, filter: blurFilter(blur) }, g);
    return { g, p, clip: cp };
  };
  // Schatten-Stärken an EINER Stelle (Pencil: Kopf 60 % / y 16 / blur 26, Boden 50 % / blur 10 – Nutzer fand das zu hart)
  //   back = Schlagschatten hinter dem Kopf, floor = Fleck auf dem Boden
  G.SHADE_DEFAULT = { back: 0.12, backDy: 12, backBlur: 36, floor: 0.24, floorBlur: 14 }; // vom Nutzer per Regler gewählt
  G.SHADE = Object.assign({}, G.SHADE_DEFAULT);
  try { Object.assign(G.SHADE, JSON.parse(localStorage.getItem('gurgel-shade') || '{}')); } catch (e) { /* ohne Speicher: Standardwerte */ }
  // Regler in der Dev-Leiste: Stärke live ändern (Kopf-Schatten sofort, Bodenfleck ab dem nächsten Bild) und merken
  G.setShade = (v) => {
    Object.assign(G.SHADE, v);
    try { localStorage.setItem('gurgel-shade', JSON.stringify({ back: G.SHADE.back, floor: G.SHADE.floor })); } catch (e) { /* egal */ }
    document.querySelectorAll('.sh-back').forEach((el) => el.setAttribute('opacity', G.SHADE.back));
    document.querySelectorAll('.sh-floor').forEach((el) => { if (+el.getAttribute('opacity') > 0.005) el.setAttribute('opacity', G.SHADE.floor); });
  };

  // Blur-Filter nach Stärke (werden einmal angelegt und wiederverwendet)
  const blurCache = {};
  let defsRoot = null;
  G.setDefsRoot = (d) => { defsRoot = d; };
  // Handy-Modus (19.10.): Weichzeichner sind auf Handys (v. a. iPhone, 3-fache Pixeldichte) die größte Bremse.
  // Dort bleiben nur die großen weichen Schatten (ab Stärke LITE_MIN), die kleinen fallen weg – kaum sichtbar, doppelt so flüssig.
  // Automatisch an bei Touch-Geräten; ?lite=0 schaltet aus, ?lite=20 setzt eine andere Grenze.
  const liteQ = (location.search.match(/[?&]lite=(\d+)/) || [])[1];
  G.lite = liteQ != null ? +liteQ > 0 : false; // AUS: veränderte die Optik (harte Schatten) – Nutzer wollte das nicht (19.10.). Nur noch zum Testen per ?lite=14
  G.LITE_MIN = liteQ != null && +liteQ > 0 ? +liteQ : 14;
  function blurFilter(b) {
    if (b <= 0) return 'none';
    if (G.lite && b < G.LITE_MIN) return 'none';
    const key = Math.round(b * 2) / 2;
    if (!blurCache[key]) {
      if (!defsRoot) defsRoot = document.querySelector('svg defs');
      const id = 'bf' + String(key).replace('.', '_');
      const fl = G.svg('filter', { id, x: '-60%', y: '-60%', width: '220%', height: '220%' }, defsRoot);
      G.svg('feGaussianBlur', { stdDeviation: key / 2 }, fl);
      blurCache[key] = `url(#${id})`;
    }
    return blurCache[key];
  }
  G.blur = blurFilter;

  // SVG-Pfad in absolute Segmente zerlegen (M, L, H, V, C, S, Q, Z – groß und klein), damit man ihn verformen kann
  G.parsePath = (d) => {
    const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
    const out = [];
    let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, lc = null;
    const num = () => parseFloat(toks[i++]);
    while (i < toks.length) {
      if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
      const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === 'Z') { out.push({ c: 'Z', p: [] }); x = sx; y = sy; lc = null; continue; }
      if (C === 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; out.push({ c: 'M', p: [x, y] }); cmd = rel ? 'l' : 'L'; lc = null; continue; }
      if (C === 'L') { x = ox + num(); y = oy + num(); out.push({ c: 'L', p: [x, y] }); lc = null; continue; }
      if (C === 'H') { x = ox + num(); out.push({ c: 'L', p: [x, y] }); lc = null; continue; }
      if (C === 'V') { y = oy + num(); out.push({ c: 'L', p: [x, y] }); lc = null; continue; }
      if (C === 'C') { const p = [ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num()]; out.push({ c: 'C', p }); lc = [p[2], p[3]]; x = p[4]; y = p[5]; continue; }
      if (C === 'S') { const r = lc ? [2 * x - lc[0], 2 * y - lc[1]] : [x, y]; const p = [r[0], r[1], ox + num(), oy + num(), ox + num(), oy + num()]; out.push({ c: 'C', p }); lc = [p[2], p[3]]; x = p[4]; y = p[5]; continue; }
      if (C === 'Q') { const p = [ox + num(), oy + num(), ox + num(), oy + num()]; out.push({ c: 'Q', p }); x = p[2]; y = p[3]; lc = null; continue; }
      i++; // unbekannt: überspringen
    }
    return out;
  };
  // Segmente wieder zu einem Pfad machen; map(x, y) -> [x, y] verformt jeden Punkt
  G.buildPath = (segs, map) => segs.map((s) => {
    if (s.c === 'Z') return 'Z';
    const q = [];
    for (let k = 0; k < s.p.length; k += 2) { const [a, b] = map(s.p[k], s.p[k + 1]); q.push(G.f(a) + ',' + G.f(b)); }
    return s.c + q.join(' ');
  }).join(' ');

  G.hexToRgb = (h) => {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  G.rgb = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  G.seeded = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  // Lineare Verläufe wie in Pencil (Positionen 0..1, von oben nach unten)
  G.linGrad = (parent, stops, attrs = {}) => {
    const id = G.uid('lg');
    const g = G.svg('linearGradient', Object.assign({ id, x1: 0, y1: 0, x2: 0, y2: 1 }, attrs), parent);
    stops.forEach(([o, c, a]) => G.svg('stop', { offset: o, 'stop-color': c, 'stop-opacity': a == null ? 1 : a }, g));
    return { id, el: g, url: `url(#${id})` };
  };
  G.radGrad = (parent, stops, attrs = {}) => {
    const id = G.uid('rg');
    const g = G.svg('radialGradient', Object.assign({ id }, attrs), parent);
    stops.forEach(([o, c, a]) => G.svg('stop', { offset: o, 'stop-color': c, 'stop-opacity': a == null ? 1 : a }, g));
    return { id, el: g, url: `url(#${id})` };
  };

  // ---------- Haptik ----------
  G.buzz = (ms = 12) => {
    if (G.vibrateOff) return; // Me → Settings: Vibration aus
    try {
      const ua = navigator.userActivation;
      if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(ms);
    } catch (e) {}
  };
})();
