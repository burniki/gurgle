// Probier-Labor „Farbe vom Hinweis-Rahmen“ (NICHT Teil der App).
// Der Rechen-Screen besteht aus den ECHTEN Bauteilen der App (MouthMod.Mouth aus app/mouth.js, Eyes.EyePair aus app/eyes.js).
// Gezeigt wird der Hinweis im Modus „Geführt“ (app.js paintActive): Rahmen um das obere Zahnpaar (bei „Mit Lücke“ auch um die
// leere Stelle), Rahmen um den unteren Zahn für die Antwort, alle anderen Zähne auf 60 % (Licht).
// Nur die FARBE des Rahmens ist je Variante anders. Die Form bleibt die der App (Zahn-Umriss, Breite 3,5).
//   A = wie heute: weißer Strich (mouth.js Zeile 568: ringColor weiß, ohne Leuchten)
//   B, C = zweifarbig: dunkle Kante innen und außen, dazwischen die Farbe (wie bei gut sichtbaren Fokus-Rahmen:
//          die dunkle Kante hebt sich von hellen Flächen ab, die Farbe von dunklen)
// Die Rahmen von B und C zeichnet diese Datei selbst, NACH mouth.update(), in die Zahn-Gruppe des Mundes. mouth.js bleibt unverändert.
(function () {
  'use strict';
  const { svg, attr, f, lerp, clamp } = G;
  const $ = (id) => document.getElementById(id);
  const { TEAL_DARK } = MouthMod;

  // ---------- Einstellungen der Probe ----------
  const PROBE_ID = 'hinweis-farbe';            // Schlüssel im gemeinsamen Speicher „labor-wahl“
  // sichtbarer Ausschnitt der 390 × 844-Bühne (ohne Zahlen-Tasten). Computer: mit Modus-Anzeige oben. Handy: ab den Augenbrauen.
  const CROP_PC = { y: 40, h: 590 }, CROP_HANDY = { y: 118, h: 500 };
  const K_MIN = 0.7;                           // Handy: kleiner als dieser Maßstab wird die Bühne nicht
  const HOME = { big: { x: 68, y: 186, s: 76 }, small: { x: 318, y: 188, s: 60 } }; // Augen im Rechner (app.js HOME)
  const LIP_CALC = { x: 14, y: 256, w: 362, h: 354 };                                  // offener Mund im Rechner (app.js LIP_CALC)
  const LID = ['#65507A', '#44344F', '#2C2034'];                                       // Gurgels Lidfarbe (aus der laufenden App)
  const TASK = 342;                            // Gurgels erste Aufgabe (app.js TASKS[0]): 342 × 11
  // Fäulnis je Ergebnis-Zahn (app.js ROT)
  const ROT = [['belag', 'flecken', 'karies'], ['belag', 'flecken', 'zahnstein'], ['belag', 'flecken', 'abgebrochen', 'zahnstein'], ['belag', 'flecken', 'karies']];
  // Einblenden des Hinweises: bei allen Varianten gleich, damit nur die Farbe verglichen wird
  const FADE_MS = 450;                         // so lange blenden Rahmen und Licht ein (ms)
  const fadeIn = G.ease.inOutSine;             // weich an- und auslaufend
  const START_MS = 600;                        // so lange nach dem Start (oder „Hinweis nochmal“) bis der Hinweis kommt (ms)
  const DIM = 0.6;                             // Licht: alle anderen Zähne auf 60 % (wie app.js glowNow)
  // Rahmen-Maße (in Bühnen-Punkten, wie die App: Strich 3,5 auf dem Zahn-Umriss, Ziel-Rahmen „soft“ 4)
  const FARBE_W = 3.5;                         // Breite des Farb-Strichs (= Breite des heutigen weißen Strichs)
  const KANTE = 1.5;                           // Breite der dunklen Kante innen und außen (je Seite)
  const GLOW_W = 8, GLOW_BLUR = 18, GLOW_A = 0.7; // Leuchten wie in der App (mouth.js: Strich 8, Weichzeichner 18, Deckkraft 70 %)
  const GAP_A = 0.8;                           // Lücken-Rahmen: die App zeigt ihn mit 80 % Deckkraft (mouth.js Zeile 1753)
  // Die drei Varianten
  //  farbe = Farbe des Rahmens · kante = dunkle Kante innen und außen (null = keine Kante, wie heute)
  //  gapA  = Deckkraft des Lücken-Rahmens (A wie die App 80 %, B und C voll, damit die Farbe stimmt)
  const VAR = {
    A: { name: 'So wie jetzt (weiß)', farbe: '#FFFFFF', kante: null, gapA: GAP_A },
    B: { name: 'Gold mit dunkler Kante', farbe: '#FFD15C', kante: '#120A1E', gapA: 1 },
    C: { name: 'Blau mit dunkler Kante', farbe: '#74BAFF', kante: '#120A1E', gapA: 1 },
  };

  // Probe: immer volle Bewegung (es geht um die Farbe; das Einblenden ist kurz und weich)
  G.reduced = () => false;
  document.documentElement.classList.remove('rm');

  // ---------- Bühne aufbauen (wie app.js: Wangen-Ebene, Mund, Augen) ----------
  const faceLayer = $('face');
  const cheekLayer = svg('g', {}, faceLayer);
  const mouth = new MouthMod.Mouth(faceLayer);
  const eyes = new Eyes.EyePair(faceLayer, { cheekLayer });
  eyes.setLidColors(LID);
  eyes.placeBoth(HOME);
  eyes.autoBlink = false; // im Rechnen blinzelt calcBlink (ruhiger Takt)

  // ---------- Zustand ----------
  const st = { v: 'A', paar: 'mitte', glow: false, upper: [], result: [], solved: [], active: -1, hint: null, hintAt: 0 };
  mouth.lit = (i) => !!st.solved[i];   // gelöste Zähne bleiben hell (app.js G15)

  // ---------- Aufgabe aufbauen (app.js setupFrom, ×11 ohne Übertrag) ----------
  // paar = 'mitte': rechte zwei Zähne gelöst, dran ist Zahn 1 (Paar 3 + 4 oben)
  // paar = 'luecke': rechte drei Zähne gelöst, dran ist Zahn 0 (Paar Lücke + 3 oben)
  function setupTask(paar) {
    const ds = String(TASK).split('').map(Number);
    st.upper = [0, ...ds];                                                  // upper[0] = linke Lücke (zählt als 0)
    st.result = st.upper.map((v, j) => v + (st.upper[j + 1] || 0));        // ×11: Ziffer + rechter Nachbar
    mouth.clearForms();
    mouth.setUpperKinds(['gap', 'tooth', 'tooth', 'tooth']);
    mouth.lower.forEach((t) => { t.hidden = false; t.g.setAttribute('display', 'inline'); });
    mouth.setBalls([]); mouth.clearCoins(); mouth.setGoldGaps(false);
    mouth.upper.forEach((t, j) => { t.ring = null; t.wob = 0; t.gold = false; t.setDigit(String(st.upper[j]), '#2B2330'); t.setLayers([]); });
    mouth.extra.gold = false;
    mouth.gaps.forEach((gp) => { gp.ring_on = false; });
    const firstSolved = paar === 'luecke' ? 1 : 2;
    st.solved = st.upper.map((_, j) => j >= firstSolved);
    mouth.lower.forEach((t, j) => {
      t.ring = null; t.wob = 0;
      if (st.solved[j]) { t.setLayers([]); t.setDigit(String(st.result[j]), '#2B2330'); }
      else { t.setLayers(ROT[j % ROT.length]); t.setDigit('?', '#A89B85'); }
    });
    st.active = firstSolved - 1;
    mouth.setActive(-1);
  }
  const involved = (j) => [j, j + 1];   // Zahn j unten = Oberzahn j + rechter Nachbar

  // ---------- Rahmen und Licht (app.js paintActive, Modus Geführt) ----------
  function paintActive(glow) {
    const j = st.active, inv = involved(j);
    mouth.upper.forEach((t, k) => { t.ring = glow && inv.includes(k) && !t.hidden ? 'active' : null; });
    mouth.gaps.forEach((gp, k) => { gp.ring_on = glow && inv.includes(k); });
    mouth.extra.ring = glow && inv.includes(4) && !mouth.extra.hidden ? 'active' : null;
    mouth.lower.forEach((t, k) => {
      if (st.solved[k]) { t.ring = null; return; }
      t.setDigit('?', k === j ? TEAL_DARK : '#A89B85');
      t.ring = k === j && glow ? 'active' : null;
    });
    mouth.setActive(glow ? j : -1, inv);
    mouth.otherAlpha = glow ? DIM : 1;
    mouth.setRecipe(j, { anchors: inv.map((i) => ({ i, d: st.upper[i] || 0, ops: [], val: st.upper[i] || 0 })), carryIn: 0 });
    mouth.cursorJ = -1;
  }
  // Hinweis jetzt einschalten: Rahmen + Licht blenden in FADE_MS weich ein
  function hintOn() {
    st.hintAt = 0;
    paintActive(true);
    st.hint = { t0: G.now };
  }

  // ---------- eigene Rahmen-Teile je Zahn und Lücke ----------
  // Zahn: leuchten (hinter dem Zahn, wie das Leuchten der App) · kante (dunkel, breit) · farbe (schmal, oben drauf)
  function partsOf(t) {
    if (t.lab) return t.lab;
    const glow = svg('path', { d: t.d, fill: 'none', 'stroke-width': GLOW_W, opacity: 0, filter: G.blur(GLOW_BLUR) });
    t.body.insertBefore(glow, t.inner);
    const kante = svg('path', { d: t.d, fill: 'none', 'stroke-linejoin': 'round', opacity: 0 }, t.body);
    const farbe = svg('path', { d: t.d, fill: 'none', 'stroke-linejoin': 'round', opacity: 0 }, t.body);
    [glow, kante, farbe].forEach(G.own);
    t.lab = { glow, kante, farbe };
    return t.lab;
  }
  function gapParts(gp) {
    if (gp.lab) return gp.lab;
    const d = gp.ring.getAttribute('d');
    const kante = svg('path', { d, fill: 'none', 'stroke-linejoin': 'round', opacity: 0 }, gp.g);
    const farbe = svg('path', { d, fill: 'none', 'stroke-linejoin': 'round', opacity: 0 }, gp.g);
    [kante, farbe].forEach(G.own);
    gp.lab = { kante, farbe };
    return gp.lab;
  }
  // Rahmen eines Zahns oder einer Lücke zeichnen. a = Deckkraft (0 … 1), w = Breite des Farb-Strichs
  function paintRing(P, appRing, a, w, aScale) {
    const V = VAR[st.v];
    if (!V.kante) { // A: der weiße Strich der App bleibt, wie er ist (Deckkraft neu setzen, falls B oder C ihn ausgeblendet hatten)
      attr(appRing, { opacity: f(a * aScale) });
      attr(P.kante, { opacity: 0 }); attr(P.farbe, { opacity: 0 });
      return;
    }
    attr(appRing, { opacity: 0 }); // B, C: den weißen Strich der App ausblenden, eigener Rahmen darüber
    attr(P.kante, { stroke: V.kante, 'stroke-width': f(w + 2 * KANTE), opacity: f(a * aScale) });
    attr(P.farbe, { stroke: V.farbe, 'stroke-width': f(w), opacity: f(a * aScale) });
  }
  function ringFrame() {
    const V = VAR[st.v];
    const teeth = [...mouth.upper, ...mouth.lower];
    if (!mouth.extra.hidden) teeth.push(mouth.extra);
    teeth.forEach((t) => {
      const P = partsOf(t), a = t.ring === 'active' || t.ring === 'soft' ? t.ringA : 0;
      paintRing(P, t.ringEl, a, t.ring === 'soft' ? 4 : FARBE_W, 1);
      attr(P.glow, { stroke: V.farbe, opacity: f(st.glow ? a * GLOW_A : 0) });
    });
    mouth.gaps.forEach((gp) => {
      const P = gapParts(gp), a = gp.ring_on ? gp.ringA : 0;
      paintRing(P, gp.ring, a, FARBE_W, V.gapA);
      attr(gp.glow, { stroke: st.glow ? V.farbe : 'none', opacity: f(a * 0.5) }); // Leuchten der Lücke wie in der App: 50 %
    });
  }

  // Einblenden: Rahmen und Licht nach eigener weicher Kurve (läuft nach mouth.update, überschreibt nur Deckkraft)
  function setDim(t, k) {
    if (t.alphaT >= 0.999) return;
    t.alpha = lerp(1, t.alphaT, k); attr(t.body, { opacity: f(t.alpha) });
    if (!t.underOn) { t.underOn = true; attr(t.under, { opacity: 1 }); }
  }
  function hintFrame() {
    const h = st.hint;
    if (!h) return;
    const u = clamp((G.now - h.t0) / FADE_MS, 0, 1), k = fadeIn(u);
    const setRing = (t) => { if (t.ring) t.ringA = k; };
    mouth.upper.forEach((t) => { setRing(t); setDim(t, k); });
    if (!mouth.extra.hidden) { setRing(mouth.extra); setDim(mouth.extra, k); }
    mouth.lower.forEach((t) => { setRing(t); setDim(t, k); });
    mouth.gaps.forEach((gp) => {
      if (gp.ring_on) gp.ringA = k;
      if (gp.alphaT < 0.999) { gp.alpha = lerp(1, gp.alphaT, k); attr(gp.g, { opacity: f(gp.alpha) }); }
    });
    if (u >= 1) st.hint = null; // fertig eingeblendet: ab jetzt hält der Mund die Werte selbst
  }

  // ruhiges Blinzeln alle 4–7 s (app.js calcBlink, CONFIG.blinkCalc…)
  let blinkAt = 0;
  function calcBlink() {
    const C = window.CONFIG || {};
    if (!blinkAt) { blinkAt = G.now + G.rand(C.blinkCalcMinMs || 4000, C.blinkCalcMaxMs || 7000); return; }
    if (G.now < blinkAt) return;
    if (!eyes.busy && eyes.big.cur.close < 0.5) eyes.blinkNow(Math.random() < (C.blinkCalcDouble != null ? C.blinkCalcDouble : 0.15));
    blinkAt = G.now + G.rand(C.blinkCalcMinMs || 4000, C.blinkCalcMaxMs || 7000);
  }
  const pairPoint = () => mouth.toScreen(mouth.pairX != null ? mouth.pairX : 171, 66, 'upper');

  // ---------- Neu starten: Rahmen aus, nach START_MS blendet der Hinweis ein ----------
  function restart() {
    G.newEpoch(); G.dropTimers(() => true);
    blinkAt = 0; st.hint = null;
    mouth.lipR = { ...LIP_CALC }; Object.assign(mouth.off, { up: 0, low: 0, tongue: 0, lowX: 0 }); mouth.cam.dy = 0; mouth.x11Alpha = 1;
    setupTask(st.paar);
    paintActive(false);
    // Startbild sofort ruhig (keine Reste vom letzten Lauf)
    [...mouth.upper, ...mouth.lower, mouth.extra].forEach((t) => { t.ringA = 0; t.alpha = 1; t.bounce = 1; t.bounceV = 0; t.wob = 0; t.drawnK = null; });
    mouth.gaps.forEach((gp) => { gp.ringA = 0; gp.alpha = 1; });
    eyes.busy = false; eyes.placeBoth(HOME); eyes.setEmotion('Neutral', true);
    eyes.lookAt(pairPoint());
    st.hintAt = G.now + START_MS;
  }

  // ---------- Takt (nach app.js: Augen → Mund), danach Einblenden und Rahmen-Farbe ----------
  G.onTick((dt) => {
    if (st.hintAt && G.now >= st.hintAt) hintOn();
    calcBlink();
    eyes.float = !eyes.busy;
    eyes.setBrowLift(0.1);
    eyes.cheekLimit = mouth.lipR.y;
    eyes.update(dt);
    mouth.update(dt);
    hintFrame();
    ringFrame();
  });

  // ---------- Seite: Varianten, Schalter, Auswahl merken ----------
  const tabs = [...document.querySelectorAll('.tab')], platte = $('platte');
  function placePlate(instant) {
    const on = tabs.find((t) => t.dataset.v === st.v);
    if (instant) platte.style.transition = 'none';
    platte.style.width = on.offsetWidth + 'px';
    platte.style.transform = `translateX(${on.offsetLeft}px)`;
    if (instant) { void platte.offsetWidth; platte.style.transition = ''; }
  }
  // Varianten-Wechsel: Farbe wechselt sofort, der Hinweis bleibt stehen (so sieht man den Unterschied direkt)
  function setVariant(v, instant) {
    st.v = v;
    tabs.forEach((t) => { const on = t.dataset.v === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    document.querySelectorAll('#anders li').forEach((li) => li.classList.toggle('on', li.dataset.v === v));
    document.querySelectorAll('#ktab [data-v]').forEach((c) => c.classList.toggle('on', c.dataset.v === v));
    placePlate(instant);
    showPick();
  }
  // Handy: nach dem Umschalten die Bühne ins Bild holen (nur wenn sie nicht schon ganz zu sehen ist)
  function showStage() {
    if (window.innerWidth >= 900) return;
    const r = $('buehne').getBoundingClientRect(), top = $('tabs').getBoundingClientRect().bottom + 8;
    if (r.top < top - 2 || r.bottom > window.innerHeight + 2) $('buehne-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  tabs.forEach((t) => t.addEventListener('click', () => { if (t.dataset.v !== st.v) setVariant(t.dataset.v); else restart(); showStage(); }));
  $('nochmal').addEventListener('click', () => { restart(); showStage(); });

  // kleine Segment-Schalter (weiße Platte gleitet)
  function segment(id, onPick) {
    const seg = $(id), bs = [...seg.querySelectorAll('button')];
    bs.forEach((b, i) => b.addEventListener('click', () => {
      bs.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      seg.classList.toggle('zweite', i === 1);
      onPick(b);
    }));
  }
  segment('leuchten-seg', (b) => { st.glow = b.dataset.an === '1'; fillTable(); });
  segment('paar-seg', (b) => { st.paar = b.dataset.p; restart(); });

  // ---------- Kontrast-Tabelle (Zahlen aus messung.js) ----------
  const ROWS = [['zahn', 'Zahn'], ['fleisch', 'Zahnfleisch'], ['zunge', 'Zunge'], ['mund', 'Mundraum']];
  // eine Nachkommastelle, abgerundet (2,97 wird 2,9: so steht nie „3,0“ neben einem Kreuz)
  const fmt = (x) => (Math.floor(x * 10 + 1e-9) / 10).toFixed(1).replace('.', ',');
  function fillTable() {
    const M = window.MESSUNG, body = $('kbody');
    const set = M && M[st.glow ? 'an' : 'aus'];
    if (!set) { body.innerHTML = '<tr><td colspan="4">Noch nicht gemessen.</td></tr>'; return; }
    body.innerHTML = ROWS.map(([key, label]) => '<tr><th scope="row">' + label + '</th>' + ['A', 'B', 'C'].map((v) => {
      const x = set[v] && set[v][key];
      if (x == null) return `<td data-v="${v}">–</td>`;
      const ok = x >= 3;
      return `<td data-v="${v}" class="${ok ? 'gut' : 'schwach'}"><span class="zahl">${fmt(x)}&nbsp;:&nbsp;1</span><i class="mark" aria-label="${ok ? 'reicht' : 'zu wenig'}">${ok ? '✓' : '✗'}</i></td>`;
    }).join('') + '</tr>').join('');
    document.querySelectorAll('#ktab [data-v]').forEach((c) => c.classList.toggle('on', c.dataset.v === st.v));
  }

  // Wahl merken: localStorage „labor-wahl“ = { probe-id: Variante } (gemeinsam für alle Proben)
  const readPick = () => { try { return JSON.parse(localStorage.getItem('labor-wahl') || '{}') || {}; } catch (e) { return {}; } };
  function showPick() {
    const p = readPick()[PROBE_ID];
    tabs.forEach((t) => t.classList.toggle('gewaehlt', t.dataset.v === p));
    $('gefaellt').classList.toggle('ist-gewaehlt', p === st.v);
    const g = $('gewaehlt');
    if (p && VAR[p]) { g.hidden = false; g.textContent = `Deine Wahl: ${p} · ${VAR[p].name}`; } else g.hidden = true;
  }
  $('gefaellt').addEventListener('click', () => {
    const all = readPick(); all[PROBE_ID] = st.v;
    try { localStorage.setItem('labor-wahl', JSON.stringify(all)); } catch (e) { /* Speicher gesperrt: Wahl gilt nur bis zum Neuladen */ }
    showPick();
  });

  // Muster in den Tabs: Rahmen der Variante auf Mund-Rot
  tabs.forEach((t) => {
    const V = VAR[t.dataset.v], m = t.querySelector('.muster');
    m.style.setProperty('--farbe', V.farbe);
    m.style.setProperty('--kante', V.kante || 'transparent');
  });

  // ---------- Größe der Bühne: Handy = volle Breite (Kopf, Tabs, Bühne und „Hinweis nochmal“ auf einem Bildschirm), Computer = Fensterhöhe ----------
  const root = document.documentElement;
  let lastW = 0, lastH = 0;
  function layout() {
    const W = window.innerWidth, H = window.innerHeight, wide = W >= 900;
    // Handy: Safari blendet beim Scrollen seine Leisten ein und aus. Dann NICHT neu skalieren (nur bei neuer Breite oder großem Höhen-Sprung).
    if (!wide && W === lastW && Math.abs(H - lastH) < 160) return;
    lastW = W; lastH = H;
    const CROP = wide ? CROP_PC : CROP_HANDY;
    root.style.setProperty('--crop-y', CROP.y); root.style.setProperty('--crop-h', CROP.h);
    const UNTEN = $('schnell').offsetHeight + 12;            // „Hinweis nochmal“ + Leuchten direkt unter der Bühne
    let k;
    if (wide) k = Math.min(1.2, (H - 48 - UNTEN) / CROP.h);
    else {
      const OBEN = $('kopf').offsetHeight + $('tabs').offsetHeight + 2 * 14 + 12; // Kopf + Tabs + Abstände + Rand oben
      const kW = (Math.min(W, 560) - 32) / 390;
      k = Math.min(kW, (H - OBEN - UNTEN - 8) / CROP.h);
      if (k < K_MIN) k = Math.min(kW, K_MIN);
    }
    k = Math.max(0.6, k);
    root.style.setProperty('--k', k.toFixed(4));
    placePlate(true);
  }
  window.addEventListener('resize', layout);
  layout();

  // Start: zuletzt gewählte Variante zeigen (sonst A), dann den Hinweis einblenden
  const p0 = readPick()[PROBE_ID];
  fillTable();
  setVariant(VAR[p0] ? p0 : 'A', true);
  restart();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { lastW = 0; layout(); });

  // Für die Prüf-Skripte (headless): Zustand lesen, Variante setzen, Zeit vorspulen
  window.LABOR = { st, mouth, eyes, VAR, setVariant, restart, fillTable, hintOn,
    setGlow: (on) => { $('leuchten-seg').querySelectorAll('button')[on ? 1 : 0].click(); },
    setPaar: (p) => { $('paar-seg').querySelector(`[data-p="${p}"]`).click(); } };
})();
