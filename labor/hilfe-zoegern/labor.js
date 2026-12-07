// Probier-Labor „Hinweis, wenn dein Kind zögert“ (NICHT Teil der App).
// Der Rechen-Screen besteht aus den ECHTEN Bauteilen der App (MouthMod.Mouth aus app/mouth.js, Eyes.EyePair aus app/eyes.js).
// Der Ablauf beim Zögern ist aus gurgel-prototyp/js/app.js übernommen:
//   activate() 1838–1847 · paintActive() 1850–1866 · glowNow() 1868–1873 · lateSupports() 1888 · calcIdle() 6367–6382
//   runIdle „think“ 6288 (Denkt nach ab 3 s) · idleLoop() 4624–4648 (bittender Blick ab 8 s) · calcBlink() 6355
// Nur das Einschalten des Hinweises (Ringe um das Zahnpaar + Licht = alle anderen Zähne auf 60 %) ist je Variante anders.
// Vereinfacht gegenüber der App: keine Zahnbürste nach einer richtigen Zahl (der Zahn wird sofort sauber), keine Zahnspange
// nach einer falschen Zahl (nur rote Ziffer + Wackeln), kein Müde werden ab 20 s, keine Töne.
(function () {
  'use strict';
  const { svg, attr, f, lerp, clamp } = G;
  const $ = (id) => document.getElementById(id);
  const { TEAL_DARK, RED_DIGIT } = MouthMod;

  // ---------- Einstellungen der Probe ----------
  const PROBE_ID = 'hilfe-zoegern';            // Schlüssel im gemeinsamen Speicher „labor-wahl“
  // sichtbarer Ausschnitt der 390 × 844-Bühne. Computer: mit Modus-Anzeige oben. Handy: ohne Modus-Anzeige (ab knapp über den
  // Augenbrauen), damit Varianten-Schalter, Bühne, Uhr und „Nochmal abspielen“ zusammen auf einen Bildschirm passen.
  const CROP_PC = { y: 40, h: 736 }, CROP_HANDY = { y: 100, h: 672 };
  const K_MIN_NOCHMAL = 0.72;                  // Handy: kleiner als dieser Maßstab wird die Bühne nicht, nur damit „Nochmal“ noch ins Bild passt
  const UHR_MAX = 9;                           // so viele Sekunden zeigt die Uhr-Bahn unter der Bühne
  const HOME = { big: { x: 68, y: 186, s: 76 }, small: { x: 318, y: 188, s: 60 } }; // Augen im Rechner (app.js HOME)
  const LIP_CALC = { x: 14, y: 256, w: 362, h: 354 };                                  // offener Mund im Rechner (app.js LIP_CALC)
  const LID = ['#65507A', '#44344F', '#2C2034'];                                       // Gurgels Lidfarbe (aus der laufenden App)
  const TASKS = [342, 523, 612, 251, 431];     // Gurgels Aufgaben (app.js TASKS), alle ohne Übertrag
  // Fäulnis je Ergebnis-Zahn (app.js ROT, Board „Kaputt · 6 Varianten“)
  const ROT = [
    ['belag', 'flecken', 'karies'], ['belag', 'flecken', 'zahnstein'], ['belag', 'flecken', 'abgebrochen', 'zahnstein'],
    ['belag', 'flecken', 'karies'], ['belag', 'flecken', 'karies', 'riss', 'mirror'], ['belag', 'flecken', 'karies', 'abgebrochen', 'mirror', 'kariesLow'],
  ];
  // Die drei Varianten
  //  inMs    = so lange blenden Ringe und Licht ein (0 = wie heute: G.approach mit Rate 55 bzw. 80 → wirkt schlagartig)
  //  lookMs  = so viele ms VOR dem Licht schaut Gurgel zum Paar (0 = kein Blick-Vorlauf)
  //  glideMs = so lange gleitet der Blick zum Paar
  //  breathe = Ringe und Licht atmen danach weiter (Ringe: Deckkraft lo … 1, ein Atemzug = breathMs;
  //            Licht: die anderen Zähne werden im selben Takt etwas heller, dimLo = wie weit (0 = gar nicht, 1 = ganz hell))
  //  lean    = Variante B: beim Blick rücken beide Augen ein Stück zum Mund und werden etwas größer (Gurgel „beugt sich vor“).
  //            So sieht man den Blick auch dann, wenn die Augen schon vorher auf das Paar geschaut haben (Wartezeit 3 s).
  const VAR = {
    A: { name: 'So wie jetzt', inMs: 0, lookMs: 0 },
    B: { name: 'Erst Blick, dann Licht', inMs: 450, lookMs: 1000, glideMs: 320, lean: { dy: 10, k: 1.06, ms: 420 } },
    // C blendet deutlich langsamer ein als B (900 statt 450 ms) und atmet danach sichtbar: nicht nur der dünne Ring,
    // auch das Licht (Prüfung 7.12.: nur der Ring war beim Fühlen kaum von B zu unterscheiden)
    C: { name: 'Atmendes Licht', inMs: 900, lookMs: 0, breathe: true, breathMs: 2000, lo: 0.2, dimLo: 0.6 },
  };
  // Einblenden von Ringen und Licht: weich an- und auslaufend (Sinus). Die schnelle Kurve --e-out wäre schon nach
  // rund 70 ms fast ganz da und fühlte sich dann genauso schlagartig an wie A.
  const fadeIn = G.ease.inOutSine;

  // Probe: immer volle Bewegung. „Weniger Bewegung“ des Geräts steht nur als Hinweis auf der Seite (Agim soll die Bewegung sehen).
  const rmMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  G.reduced = () => false;
  document.documentElement.classList.remove('rm');

  // ---------- Bühne aufbauen (wie app.js: Wangen-Ebene, Mund, Augen) ----------
  const faceLayer = $('face'), fxLayer = $('fxLayer');
  const cheekLayer = svg('g', {}, faceLayer);
  const mouth = new MouthMod.Mouth(faceLayer);
  const eyes = new Eyes.EyePair(faceLayer, { cheekLayer });
  eyes.setLidColors(LID);
  eyes.placeBoth(HOME);
  eyes.autoBlink = false; // im Rechnen blinzelt calcBlink (ruhiger Takt)

  // ---------- Zustand ----------
  const st = {
    v: 'A', waitMs: 5000, taskN: 0, upper: [], result: [], recipes: [], solved: [], errors: [],
    active: -1, glowAt: 0, lookAt: 0, lastInput: 0, idleT0: 0, idleStep: -1, busy: false, holdUntil: 0, tilt: 0,
    eyeMoveTok: 0, jawShut: false, hint: null, hintAtSec: 5, lookAtSec: 4,
  };
  const lib = { next: 0, running: null }; // Idle-Bibliothek (hier nur „Denkt nach“ und der Blick aus Variante B)
  mouth.lit = (i) => !!st.solved[i];   // G15: gelöste Zähne bleiben hell

  // ---------- kleine Helfer (wie in app.js) ----------
  const ep = () => G.epoch; // alle Abläufe hängen an der Epoche → „Nochmal“ bricht sie sauber ab
  const after = (ms, fn) => { const e = ep(); return G.after(ms, () => { if (e === G.epoch) fn(); }); };
  const wait = (ms) => new Promise((res, rej) => { const e = ep(); G.after(ms, () => (e === G.epoch ? res() : rej(new G.Cancel()))); });
  const tween = (o) => G.tween({ ...o, epoch: ep() });
  const guard = (p) => p.catch((e) => { if (!(e instanceof G.Cancel)) console.error(e); });
  function hold(name, ms) { eyes.setEmotion(name); st.holdUntil = G.now + ms; }
  function moveEyes(to, dur = 380, ease = G.ease.inOutCubic) {
    const from = eyes.getPlace(), tok = ++st.eyeMoveTok;
    return tween({ dur, ease: G.ease.linear, update: (_, raw) => {
      if (tok !== st.eyeMoveTok) return;
      const e = ease(raw);
      ['big', 'small'].forEach((k) => { const a = from[k], b = to[k]; eyes.place(k, lerp(a.x, b.x, e), lerp(a.y, b.y, e), lerp(a.s, b.s, e), lerp(a.rot || 0, b.rot || 0, e)); });
    } });
  }
  const pairPoint = () => mouth.toScreen(mouth.pairX != null ? mouth.pairX : 171, 66, 'upper');
  const targetPoint = () => (st.active >= 0 ? mouth.toothScreen('lower', st.active) : pairPoint());
  // Unterkiefer bewegen (app.js jawTo): nur der Unterkiefer geht hoch/runter, die Oberlippe bleibt
  function jawTo(h, low, dur = 420, ease = G.ease.inOutCubic) {
    const h0 = mouth.lipR.h, l0 = mouth.off.low, t0 = mouth.off.tongue, u0 = mouth.off.up, dy0 = mouth.cam.dy;
    return tween({ dur, ease, update: (e) => {
      mouth.lipR = { x: 14, y: 256, w: 362, h: lerp(h0, h, e) };
      Object.assign(mouth.off, { up: lerp(u0, 0, e), low: lerp(l0, low, e), tongue: lerp(t0, low, e) });
      mouth.cam.dy = lerp(dy0, 0, e);
    } });
  }

  // ---------- Aufgabe aufbauen (app.js setupFrom, gekürzt auf ×11 ohne Übertrag) ----------
  function setupTask(n, startPicture) {
    const ds = String(TASKS[n % TASKS.length]).split('').map(Number);
    st.taskN = n;
    st.upper = [0, ...ds];                                                  // upper[0] = linke Lücke (zählt als 0)
    st.result = st.upper.map((v, j) => v + (st.upper[j + 1] || 0));        // ×11: Ziffer + rechter Nachbar
    st.recipes = st.upper.map((v, j) => ({ anchors: [{ i: j, d: v, ops: [], val: v }, { i: j + 1, d: st.upper[j + 1] || 0, ops: [], val: st.upper[j + 1] || 0 }], carryIn: 0 }));
    mouth.clearForms();
    mouth.setUpperKinds(['gap', 'tooth', 'tooth', 'tooth']);
    mouth.lower.forEach((t) => { t.hidden = false; t.g.setAttribute('display', 'inline'); });
    mouth.setBalls([]); mouth.clearCoins(); mouth.setGoldGaps(false);
    mouth.upper.forEach((t, j) => { t.ring = null; t.wob = 0; t.gold = false; t.setDigit(String(st.upper[j]), '#2B2330'); t.setLayers([]); });
    mouth.extra.gold = false;
    mouth.gaps.forEach((gp) => { gp.ring_on = false; });
    st.solved = st.upper.map(() => false); st.errors = st.upper.map(() => 0);
    if (startPicture) st.solved[2] = st.solved[3] = true;                  // Startbild wie in der App: rechte zwei Zähne schon gelöst
    mouth.lower.forEach((t, j) => {
      t.ring = null; t.wob = 0;
      if (st.solved[j]) { t.setLayers([]); t.setDigit(String(st.result[j]), '#2B2330'); }
      else { t.setLayers(ROT[(j + n) % ROT.length]); t.setDigit('?', '#A89B85'); }
    });
    st.active = -1; mouth.setActive(-1);
  }
  const involved = (j) => st.recipes[j].anchors.map((a) => a.i);
  const firstOpen = () => { for (let j = st.solved.length - 1; j >= 0; j--) if (!st.solved[j]) return j; return -1; };

  // ---------- Ringe, Licht und Ziel-„?“ (app.js paintActive, Modus Geführt mit Spot) ----------
  function paintActive(j) {
    const inv = involved(j), glow = !(st.glowAt && G.now < st.glowAt);
    mouth.upper.forEach((t, k) => { t.ring = glow && inv.includes(k) && !t.hidden ? 'active' : null; });
    mouth.gaps.forEach((gp, k) => { gp.ring_on = glow && inv.includes(k); });
    mouth.extra.ring = glow && inv.includes(4) && !mouth.extra.hidden ? 'active' : null;
    mouth.lower.forEach((t, k) => {
      if (st.solved[k]) { t.ring = null; return; }
      t.setDigit('?', k === j ? TEAL_DARK : '#A89B85');
      t.ring = k === j ? (glow ? 'active' : 'soft') : null;
    });
    mouth.setActive(glow ? j : -1, inv);
    if (!glow) mouth.otherAlpha = 1;
  }
  // Zahn j ist dran: Hinweis kommt erst nach der Wartezeit (app.js activate mit glowLate)
  function activate(j) {
    st.active = j;
    st.glowAt = G.now + st.waitMs;
    st.lookAt = VAR[st.v].lookMs ? st.glowAt - VAR[st.v].lookMs : 0;
    st.hint = null;
    paintActive(j);
    mouth.setRecipe(j, st.recipes[j]);
    mouth.cursorJ = -1;
    markClock();
  }
  // Hinweis jetzt einschalten (nach dem Zögern oder nach einer falschen Zahl)
  function glowNow() {
    if (!st.glowAt) return;
    st.glowAt = 0; st.lookAt = 0;
    if (st.active < 0) return;
    const V = VAR[st.v];
    mouth.otherAlpha = 0.6; paintActive(st.active);
    st.hint = { v: st.v, t0: G.now, inMs: V.inMs, breathe: !!V.breathe };
    clockFired('m-hinweis');
  }
  // Variante B: eine Sekunde vor dem Licht gleitet Gurgels Blick zum Paar („Hmm“)
  function lookNow() {
    st.lookAt = 0;
    if (st.active < 0) return;
    const V = VAR[st.v];
    lib.running = 'blick'; // „Denkt nach“ startet danach nicht mehr (der Blick bleibt beim Paar)
    eyes.busy = false;
    eyes.setEmotion('Hmm');
    const to = pairPoint(), g = eyes.gaze;
    if (!g) eyes.lookAt(to); // schaut noch geradeaus: die Augen-Federn holen den Blick weich heran
    else { const from = { x: g.x, y: g.y }; tween({ dur: V.glideMs, ease: G.ease.inOutSine, update: (e) => { if (lib.running === 'blick') eyes.lookAt({ x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) }); } }); }
    // vorbeugen: beide Augen rücken etwas zum Mund (ein Tipp holt sie über abortIdle → moveEyes(HOME) zurück)
    if (V.lean) {
      const L = V.lean;
      guard(moveEyes({ big: { ...HOME.big, y: HOME.big.y + L.dy, s: HOME.big.s * L.k }, small: { ...HOME.small, y: HOME.small.y + L.dy, s: HOME.small.s * L.k } }, L.ms, G.ease.inOutSine));
    }
    clockFired('m-blick');
  }

  // Varianten B und C: Ringe + Licht nach eigener Kurve. Läuft NACH mouth.update() und überschreibt nur Deckkraft
  // (über G.attr, damit der Merk-Speicher des Mundes stimmt). Variante A bleibt ganz beim Verhalten der App.
  function setRing(t, a) { t.ringA = a; attr(t.ringEl, { opacity: f(a) }); }
  function setDim(t, k) {
    if (t.alphaT >= 0.999) return;
    t.alpha = lerp(1, t.alphaT, k); attr(t.body, { opacity: f(t.alpha) });
    if (!t.underOn) { t.underOn = true; attr(t.under, { opacity: 1 }); }
  }
  function hintFrame() {
    const h = st.hint;
    if (!h || !h.inMs) return;
    const age = G.now - h.t0, u = clamp(age / h.inMs, 0, 1), k = fadeIn(u);
    let ring = k, dim = k;
    if (h.breathe && u >= 1) { // ruhiges Atmen: 1 → tief → 1, sinusförmig, beginnt ohne Ruck (Steigung 0)
      const V = VAR.C, ph = (age - h.inMs) / V.breathMs, b = (1 - Math.cos(2 * Math.PI * ph)) / 2; // b: 0 = voll, 1 = tiefster Punkt
      ring = 1 - (1 - V.lo) * b;
      dim = 1 - V.dimLo * b; // Licht atmet mit: die anderen Zähne werden im selben Takt etwas heller
    }
    if (u >= 1 && !h.breathe) { st.hint.inMs = 0; return; } // fertig eingeblendet: ab jetzt steht alles still
    mouth.upper.forEach((t) => { if (t.ring === 'active') setRing(t, ring); setDim(t, dim); });
    if (!mouth.extra.hidden) { if (mouth.extra.ring === 'active') setRing(mouth.extra, ring); setDim(mouth.extra, dim); }
    mouth.lower.forEach((t) => setDim(t, dim));
    mouth.gaps.forEach((gp) => {
      if (gp.ring_on) { gp.ringA = ring; attr(gp.ring, { opacity: f(ring * 0.8) }); attr(gp.glow, { opacity: f(ring * 0.5) }); }
      if (gp.alphaT < 0.999) { gp.alpha = lerp(1, gp.alphaT, dim); attr(gp.g, { opacity: f(gp.alpha) }); }
    });
  }

  // ---------- Idle beim Rechnen (app.js) ----------
  function abortIdle() {
    if (st.jawShut) { st.jawShut = false; guard(jawTo(LIP_CALC.h, 0, 220)); } // Denkt nach: Kiefer wieder auf
    if (lib.running) {
      lib.running = null;
      eyes.busy = false;
      eyes.setEmotion('Neutral');
      eyes.lookAt(null);
      guard(moveEyes(HOME, 120));
    }
    lib.next = G.now + 3000;
  }
  function resetIdle() { st.lastInput = st.idleT0 = G.now; st.idleStep = -1; abortIdle(); }
  function think() { // Board „Denkt nach“: Blick nach oben, Kiefer schließt sich ein Stück (500 ms inOutSine)
    lib.running = 'think'; st.jawShut = true;
    eyes.setEmotion('Schaut hoch'); eyes.lookAt({ x: 195, y: -200 });
    guard(jawTo(326, -28, 500, G.ease.inOutSine));
    clockFired('m-denkt');
  }
  function idleLoop() { // ab 8 s: Blick aufs Paar, Blinzeln, „Na?“, Ziel-Zahn, Doppel-Blinzeln, bittender Blick (Kopf schief)
    const t = G.now - st.idleT0;
    const step = t < 2500 ? 0 : t < 3000 ? 1 : t < 4500 ? 2 : t < 6000 ? 3 : t < 8000 ? 4 : t < 11000 ? 5 : 6;
    if (step === 6) { st.idleT0 = G.now; st.idleStep = -1; return; }
    if (step === st.idleStep) return;
    st.idleStep = step;
    if (step === 0) { eyes.setEmotion('Neutral'); eyes.lookAt(pairPoint()); }
    if (step === 1) eyes.blinkNow(false);
    if (step === 2) { eyes.setEmotion('Na?'); eyes.lookAt(null); }
    if (step === 3) { eyes.setEmotion('Neutral'); eyes.lookAt(targetPoint()); }
    if (step === 4) eyes.blinkNow(true);
    if (step === 5) { eyes.setEmotion('Bettelt'); eyes.lookAt(null); clockFired('m-bettelt'); }
    const tiltTo = step === 5 ? 1 : 0;
    if (tiltTo !== st.tilt) {
      st.tilt = tiltTo; const k = tiltTo ? 1.1 : 1;
      guard(moveEyes({ big: { ...HOME.big, s: HOME.big.s * k, rot: -6 * tiltTo, y: HOME.big.y - 4 * tiltTo }, small: { ...HOME.small, s: HOME.small.s * k, rot: -6 * tiltTo, y: HOME.small.y - 3 * tiltTo } }, 420, G.ease.inOutSine));
    }
  }
  let blinkAt = 0;
  function calcBlink(t) { // ruhiges Blinzeln alle 4–7 s, nur ohne Eingabe (CONFIG.blinkCalc…)
    const C = window.CONFIG || {};
    if (!blinkAt) { blinkAt = G.now + G.rand(C.blinkCalcMinMs || 4000, C.blinkCalcMaxMs || 7000); return; }
    if (G.now < blinkAt) return;
    if (t >= (C.blinkCalcQuietMs || 1500) && G.now >= st.holdUntil && !eyes.busy && eyes.big.cur.close < 0.5) {
      eyes.blinkNow(Math.random() < (C.blinkCalcDouble != null ? C.blinkCalcDouble : 0.15));
      blinkAt = G.now + G.rand(C.blinkCalcMinMs || 4000, C.blinkCalcMaxMs || 7000);
    } else blinkAt = G.now + G.rand(600, 1200);
  }
  function calcIdle() {
    const t = G.now - st.lastInput;
    if (st.lookAt && G.now >= st.lookAt) lookNow();
    if (st.glowAt && G.now >= st.glowAt) glowNow();
    if (t >= 8000) { if (lib.running || st.jawShut) abortIdle(); idleLoop(); return; }
    calcBlink(t);
    if (st.idleStep !== -1) st.idleStep = -1;
    if (!lib.running && G.now >= lib.next && t >= 3000 && t < 6800) think();
  }

  // ---------- Tippen (app.js onDigit / correct / wrong, vereinfacht) ----------
  const keys = [];
  (function buildKeypad() {
    const pad = $('keypad');
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach((d, i) => {
      const b = document.createElement('button');
      b.className = 'key'; b.type = 'button'; b.dataset.d = d; b.textContent = d;
      b.style.left = (24 + (i % 5) * 69.6) + 'px'; b.style.top = (i < 5 ? 0 : 64) + 'px'; b.style.width = '63.6px';
      b.addEventListener('pointerdown', () => b.classList.add('down'));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => b.classList.remove('down')));
      b.addEventListener('click', () => onDigit(d, b));
      pad.appendChild(b); keys[d] = b;
    });
  })();
  function flashKey(btn, cls) { if (!btn) return; btn.classList.add(cls); G.after(520, () => btn.classList.remove(cls)); }
  // Bild F1: die Ziffer fliegt aus der Taste in den Zahn (app.js flyDigit)
  function flyDigit(d, btn, j, color) {
    const to = mouth.digitScreen(j);
    const from = btn ? { x: btn.offsetLeft + btn.offsetWidth / 2, y: 640 + btn.offsetTop + btn.offsetHeight / 2 } : { x: 195, y: 700 };
    const el = svg('text', { class: 'tooth-digit', fill: color, x: 0, y: 0 }, fxLayer); el.textContent = String(d);
    return tween({ dur: 170, ease: G.ease.linear, update: (_, raw) => {
      const e = G.ease.inOutCubic(raw);
      const x = lerp(from.x, to.x, e), y = lerp(from.y, to.y, e) - Math.sin(raw * Math.PI) * 40, sc = lerp(1.1, to.z, e);
      attr(el, { transform: `translate(${f(x)},${f(y)}) scale(${f(sc)})`, opacity: f(raw < 0.9 ? 1 : (1 - raw) * 10) });
    } }).finally(() => el.remove());
  }
  function wobble(t, dur = 420, amp = 8) { return tween({ dur, ease: G.ease.linear, update: (_, raw) => { t.wob = -amp * Math.sin(raw * Math.PI * 5) * (1 - raw); } }); }

  function onDigit(d, btn) {
    if (st.busy || st.active < 0) return;
    resetIdle();
    markClock();
    const j = st.active;
    guard(d === st.result[j] ? correct(j, d, btn) : wrong(j, d, btn));
  }
  async function correct(j, d, btn) {
    st.busy = true; flashKey(btn, 'ok');
    eyes.lookAt(targetPoint());
    await flyDigit(d, btn, j, '#2B2330');
    const t = mouth.lower[j];
    t.setDigit(String(d), '#2B2330'); t.ring = 'right'; t.bounceV = 3.2; t.heal();
    hold('Strahlt', 1000); eyes.lookAt(null);
    st.solved[j] = true;
    let nx = j - 1; while (nx >= 0 && st.solved[nx]) nx--;
    await wait(520);
    mouth.upper.forEach((u) => { u.ring = null; }); mouth.gaps.forEach((gp) => { gp.ring_on = false; }); mouth.extra.ring = null;
    st.hint = null;
    await wait(220);
    t.ring = null;
    if (nx >= 0) { activate(nx); eyes.lookAt(pairPoint()); st.busy = false; return; }
    // Aufgabe fertig: kurz freuen, dann die nächste Aufgabe (Zähne von rechts nach links)
    st.active = -1; mouth.setActive(-1); mouth.otherAlpha = 1;
    hold('Geschafft!', 1100);
    await wait(1100);
    setupTask(st.taskN + 1, false);
    eyes.setEmotion('Neutral');
    activate(firstOpen()); eyes.lookAt(pairPoint());
    st.lastInput = st.idleT0 = G.now; lib.next = G.now + 3000; markClock();
    st.busy = false;
  }
  async function wrong(j, d, btn) {
    st.busy = true; flashKey(btn, 'bad');
    st.errors[j]++;
    glowNow(); // app.js lateSupports: nach einem Fehler kommt der Hinweis sofort (in der App folgt dann die Zahnspange)
    const t = mouth.lower[j];
    await flyDigit(d, btn, j, RED_DIGIT);
    guard(wobble(t));
    t.setDigit(String(d), RED_DIGIT); t.ring = 'wrong';
    hold('Sorge', 700);
    await wait(700);
    t.setDigit('?', TEAL_DARK); t.ring = 'active';
    eyes.setEmotion('Neutral');
    st.busy = false;
  }
  // Am Computer: Zahlen-Tasten der Tastatur drücken die Tasten auf der Bühne
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) { const b = keys[+e.key]; b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 110); onDigit(+e.key, b); }
  });

  // ---------- Neu starten (Startbild: Aufgabe 342 × 11, Zahn „7“ ist dran) ----------
  function restart() {
    G.newEpoch(); G.dropTimers(() => true);
    st.busy = false; st.holdUntil = 0; st.tilt = 0; st.jawShut = false; st.eyeMoveTok++;
    lib.running = null; blinkAt = 0;
    fxLayer.textContent = '';
    mouth.lipR = { ...LIP_CALC }; Object.assign(mouth.off, { up: 0, low: 0, tongue: 0, lowX: 0 }); mouth.cam.dy = 0; mouth.x11Alpha = 1;
    mouth.otherAlpha = 1;
    setupTask(0, true);
    eyes.busy = false; eyes.placeBoth(HOME); eyes.setEmotion('Neutral', true);
    activate(firstOpen());
    // Startbild sofort ruhig (kein Einblenden von Zahn-Deckkraft und Rändern vom letzten Lauf)
    [...mouth.upper, ...mouth.lower, mouth.extra].forEach((t) => { t.ringA = t.ring ? 1 : 0; t.alpha = 1; t.bounce = 1; t.bounceV = 0; t.wob = 0; t.drawnK = null; });
    mouth.gaps.forEach((gp) => { gp.ringA = gp.ring_on ? 1 : 0; gp.alpha = 1; });
    eyes.lookAt(pairPoint());
    st.lastInput = st.idleT0 = G.now; st.idleStep = -1; lib.next = G.now + 3000;
    markClock();
  }

  // ---------- Takt (nach app.js: calcIdle → Augen → Mund) ----------
  G.onTick((dt) => {
    if (st.active >= 0 && !st.busy && G.now > st.holdUntil) calcIdle();
    else if (st.active >= 0 && !st.busy) { if (st.lookAt && G.now >= st.lookAt) lookNow(); if (st.glowAt && G.now >= st.glowAt) glowNow(); } // Hinweis kommt pünktlich, auch wenn ein Gefühl gehalten wird
    eyes.float = !eyes.busy;
    eyes.setBrowLift(0.1);
    eyes.cheekLimit = mouth.lipR.y;
    eyes.update(dt);
    mouth.update(dt);
    hintFrame();
    clockFrame();
  });

  // ---------- Uhr unter der Bühne ----------
  const uhrZahl = $('uhr-zahl'), uhrFuell = $('uhr-fuell');
  const marks = { denkt: $('m-denkt'), blick: $('m-blick'), hinweis: $('m-hinweis'), bettelt: $('m-bettelt') };
  // Marken passend zum aktuellen Zahn setzen (Sekunden seit dem letzten Tipp)
  function markClock() {
    const base = st.lastInput;
    st.hintAtSec = st.glowAt ? (st.glowAt - base) / 1000 : 0;
    st.lookAtSec = st.lookAt ? (st.lookAt - base) / 1000 : 0;
    const set = (m, sec, on) => { m.style.setProperty('--at', clamp(sec, 0, UHR_MAX).toFixed(3)); m.classList.toggle('aus', !on); m.classList.remove('da'); };
    set(marks.hinweis, st.hintAtSec, st.glowAt > 0);
    set(marks.blick, st.lookAtSec, st.lookAt > 0);
    set(marks.denkt, 3, true);
    set(marks.bettelt, 8, true);
    // Beschriftung „Denkt nach“ weg, wenn sie auf „Hinweis“ oder „Blick“ fällt (Wartezeit 3 s)
    const near = (a, b) => b > 0 && Math.abs(a - b) < 0.75;
    marks.denkt.querySelector('em').style.visibility = near(3, st.hintAtSec) || near(3, st.lookAtSec) ? 'hidden' : '';
  }
  function clockFired(id) { const m = $(id); if (m) m.classList.add('da'); }
  let lastTxt = '';
  function clockFrame() {
    const s = Math.max(0, (G.now - st.lastInput) / 1000);
    uhrFuell.style.transform = `scaleX(${Math.min(1, s / UHR_MAX).toFixed(4)})`;
    const txt = s.toFixed(1).replace('.', ',') + ' s';
    if (txt !== lastTxt) { lastTxt = txt; uhrZahl.textContent = txt; }
  }

  // ---------- Seite: Varianten, Wartezeit, Auswahl merken ----------
  const tabs = [...document.querySelectorAll('.tab')], platte = $('platte');
  function placePlate(instant) {
    const on = tabs.find((t) => t.dataset.v === st.v);
    if (instant) platte.style.transition = 'none';
    platte.style.width = on.offsetWidth + 'px';
    platte.style.transform = `translateX(${on.offsetLeft}px)`;
    if (instant) { void platte.offsetWidth; platte.style.transition = ''; }
  }
  function setVariant(v, instant) {
    st.v = v;
    tabs.forEach((t) => { const on = t.dataset.v === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    document.querySelectorAll('#anders li').forEach((li) => li.classList.toggle('on', li.dataset.v === v));
    placePlate(instant);
    showPick();
    restart();
  }
  // Handy: nach dem Umschalten die Bühne ins Bild holen (nur wenn sie nicht schon ganz zu sehen ist)
  function showStage() {
    if (window.innerWidth >= 900) return;
    const r = $('buehne-box').getBoundingClientRect(), top = $('tabs').getBoundingClientRect().bottom + 8;
    if (r.top < top - 2 || r.bottom > window.innerHeight + 2) $('buehne-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  tabs.forEach((t) => t.addEventListener('click', () => { if (t.dataset.v !== st.v) setVariant(t.dataset.v); else restart(); showStage(); }));
  $('nochmal').addEventListener('click', () => { restart(); showStage(); });

  const segW = $('warte-seg');
  segW.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => {
    segW.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    segW.classList.toggle('zweite', i === 1);
    st.waitMs = +b.dataset.ms;
    restart();
  }));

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

  // „Weniger Bewegung“ am Gerät an? Dann nur der Hinweis-Text (die Bewegung bleibt voll)
  const rmShow = () => { $('rm-hinweis').hidden = !(rmMq && rmMq.matches); };
  rmShow(); if (rmMq && rmMq.addEventListener) rmMq.addEventListener('change', rmShow);

  // ---------- Größe der Bühne: Handy = volle Breite (und passt in die Höhe), Computer = passt in die Fensterhöhe ----------
  const root = document.documentElement;
  let lastW = 0, lastH = 0;
  function layout() {
    const W = window.innerWidth, H = window.innerHeight, wide = W >= 900;
    // Handy: Safari blendet beim Scrollen seine Leisten ein und aus (Höhe springt um bis zu ~120 px). Dann NICHT neu skalieren,
    // sonst wächst und schrumpft die Bühne beim Scrollen. Nur bei neuer Breite (Drehen) oder großem Höhen-Sprung.
    if (!wide && W === lastW && Math.abs(H - lastH) < 160) return;
    lastW = W; lastH = H;
    const CROP = wide ? CROP_PC : CROP_HANDY;
    root.style.setProperty('--crop-y', CROP.y); root.style.setProperty('--crop-h', CROP.h);
    const UHR = $('uhr').offsetHeight + 12;                   // Uhr unter der Bühne + Abstand
    let k;
    if (wide) k = Math.min(1.25, (H - 48 - UHR) / CROP.h);   // Computer: Bühne + Uhr passen in die Fensterhöhe (24 px Rand oben und unten)
    else {
      const TOP = $('tabs').offsetHeight + 20;                // stehenbleibender Varianten-Schalter oben (= scroll-margin-top der Bühne)
      const NOCH = $('nochmal').offsetHeight + 14;            // „Nochmal abspielen“ direkt unter der Uhr
      const kW = (Math.min(W, 560) - 32) / 390;
      k = Math.min(kW, (H - 8 - TOP - UHR - NOCH) / CROP.h);
      if (k < K_MIN_NOCHMAL) k = Math.min(kW, (H - 8 - TOP - UHR) / CROP.h); // sehr niedriges Fenster: Bühne geht vor, „Nochmal“ liegt dann knapp darunter
    }
    k = Math.max(0.6, k);
    root.style.setProperty('--k', k.toFixed(4));
    placePlate(true);
  }
  window.addEventListener('resize', layout);
  layout();

  // Start: zuletzt gewählte Variante zeigen (sonst A), dann sofort abspielen
  const p0 = readPick()[PROBE_ID];
  setVariant(VAR[p0] ? p0 : 'A', true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePlate(true));

  // Für die Prüf-Skripte (headless): Zustand lesen, Variante setzen, Zeit vorspulen
  window.LABOR = { st, mouth, eyes, setVariant, restart, onDigit, VAR };
})();
