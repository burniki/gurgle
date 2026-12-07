// Augen-Rig: baut die Augen aus den Zahlen in handoff/eyes.json – im selben Aufbau wie die Pencil-Augen
// (Augenhöhle, Augapfel mit Verlauf, Pupille mit Lichtpunkt + Extra-Glanz, Lid mit Wimpernkante und Glanzpunkt, Braue).
// Jedes Gefühl wird in Zahlen übersetzt; jede Zahl läuft über eine weiche Feder zum neuen Wert.
(function () {
  const { svg, attr, lerp, clamp, f } = G;
  // gebackenes Augen-Bild passt, solange Größe s um höchstens 20 % und Form sq um höchstens 15 % abweicht (wird gestreckt)
  // Mit Vorab-Satz darf ein größeres Bild bis auf 45 % verkleinert werden (exakt, weil Höhle, Schatten und Unschärfe
  // genau mit s wachsen) → beim Kleiner-/Größerwerden (Rundenstart, Zoom) bleibt das Auge ein Bild statt live.
  // Beim Vorbacken (?bakeexport=1) feiner abgestuft backen (Größe ±10 %, Form ±5 %), damit später jede Form mit
  // Spielraum ein Bild findet (z. B. Schnarchen: Form 0.84 ↔ 0.9)
  const eyeOkS = (a, b) => { const k = a / b; return G.bakedSet ? k > 0.45 && k < 1.2 : Math.abs(k - 1) < (G.bakeExportOn ? 0.1 : 0.2); };
  const eyeOkQ = (a, b) => Math.abs(a / b - 1) < (G.bakeExportOn ? 0.05 : 0.15);

  // Wo die Augen in einer 240×184-Kachel der Augen-Palette sitzen (für die "extras")
  const TILE = { big: { x: 81, y: 96, s: 91 }, small: { x: 163, y: 96, s: 72 }, split: 122 };
  const DEFAULT_K = 10;

  // Gefühle nur für diesen Prototyp (aus den Daumenkino-Bildern abgeleitet, nicht in eyes.json)
  const EXTRA = {
    'Wach': { big: { p: 1.05, lid: 'none', brow: { c: 0.55, a: 8, y: -0.1 } }, small: { p: 1.05, lid: 'none', brow: { c: 0.55, a: 8, y: -0.06 } }, extras: null },
    'Aufgeschreckt': { big: { sq: 1.06, lid: 'none', brow: { c: 0.6, a: 8, y: -0.26 } }, small: { sq: 1.06, lid: 'none', brow: { c: 0.6, a: 8, y: -0.22 } }, extras: null },
    'Hüpft': { big: { sq: 1.06, lid: 'none', brow: { c: 0.55, a: 8, y: -0.14 } }, small: { sq: 1.06, lid: 'none', brow: { c: 0.55, a: 8, y: -0.1 } }, extras: null },
    'Pop': { big: { sq: 1.08, p: 1.02, lid: 'none', brow: { c: 0.5, a: 6, y: -0.12 } }, small: { sq: 1.08, p: 1.02, lid: 'none', brow: { c: 0.5, a: 6, y: -0.08 } }, extras: null },
    'Erwartung': { big: { lx: -0.55, ly: 0.65, p: 1.08, lid: 'none', brow: { c: 0.6, a: 14, y: -0.14 } }, small: { lx: -0.7, ly: 0.65, p: 1.08, lid: 'none', brow: { c: 0.6, a: 14, y: -0.1 } }, extras: null },
    'Kneift eins': { big: { k: 38, lc: 3, ly: 0.15, p: 1.05, brow: { c: 0.35, a: 16, y: 0.1 } }, small: { lid: 'none', ly: 0.1, brow: { c: 0.6, a: 8, y: -0.08 } }, extras: null },
    'Halbmonde': { big: { lid: 'happy', brow: { c: 0.55, y: -0.06 } }, small: { lid: 'happy', brow: { c: 0.55, y: -0.06 } }, extras: null },
    // Boss-Kampf (Board p57TzH csnK7/DbTCR): Oberlid schräg (Ecken 20 % / 40 %, Mitte 38 %), Unterlid hoch (Ecken 74 %, Mitte 57 %) → nur ein Schlitz Weiß
    'Boss-Blick': { big: { p: 0.85, hl: 2, lid: 'both', l: 22, r: 42, kb: 43, lk: 0.605, brow: { c: 0.3, a: -20 } }, small: { p: 0.85, hl: 2, lid: 'both', l: 42, r: 22, kb: 43, lk: 0.605, brow: { c: 0.3, a: -20 } }, extras: null },
    // Boss-Vorspann (Board fmAtl/m6Ob7): das ganze Auge ist ein Herz (Augen-Form außen), kein schwebendes Herz, keine Extra-Röte
    'Boss-Verliebt': { big: { brow: { c: 0.7, a: 15, y: -0.08 } }, small: { brow: { c: 0.7, a: 15, y: -0.08 } }, extras: 'eyes:heartEye' },
    // Goldzähne (Board rUmgT): großer Stern über dem ganzen Auge (Augen-Form außen), ohne Glitzer daneben
    'Boss-Sternaugen': { big: { brow: { c: 0.8, y: -0.14 } }, small: { brow: { c: 0.8, y: -0.14 } }, extras: 'eyes:starEye' },
    // Boss „Danke!“ (Board kkeOd „Gerührt“): glücklich zu (Wangenröte ZPbmB/om0Qx + Freudentränen kommen aus app.js)
    'Gerührt': { big: { lid: 'happy', brow: { c: 0.55, a: 10, y: -0.06 } }, small: { lid: 'happy', brow: { c: 0.55, a: 10, y: -0.06 } }, extras: null },
    // Schnarchen (ohne feste Zzz – die steigen animiert auf): ausatmen = entspannt, einatmen = Brauen hoch, Augen leicht gequetscht
    'Schnarcht': { big: { lid: 'closed', sq: 0.9, brow: { c: 0.3, a: 4, y: 0.04 } }, small: { lid: 'closed', sq: 0.9, brow: { c: 0.3, a: 4, y: 0.04 } }, extras: null },
    'Schnarcht ein': { big: { lid: 'closed', sq: 0.84, brow: { c: 0.55, a: 14, y: -0.12 } }, small: { lid: 'closed', sq: 0.84, brow: { c: 0.55, a: 14, y: -0.1 } }, extras: null },
    // Monster-Karussell (Pencil „Die 9 Monster"): je Monster eine Grund-Mimik
    'Scheu hoch': { big: { lx: 0.25, ly: -0.75, p: 1.05, hl: 2, k: 4, brow: { c: 0.5, a: 16, y: -0.1 } }, small: { lx: 0.25, ly: -0.75, p: 1.05, hl: 2, k: 4, brow: { c: 0.5, a: 16, y: -0.08 } }, extras: null },
    'Frech': { big: { lx: 0.15, ly: 0.05, k: 6, brow: { c: 0.55, a: 6, y: -0.18 } }, small: { lx: 0.15, ly: 0.1, l: 36, r: 26, lc: 2, brow: { c: 0.3, a: -16, y: 0.04 } }, extras: null },
    'Starrt': { big: { p: 1.15, hl: 2, k: 8, brow: { c: 0.5, a: 8, y: -0.06 } }, small: { p: 1.15, hl: 2, k: 8, brow: { c: 0.5, a: 8, y: -0.06 } }, extras: null },
    'Verträumt': { big: { lx: 0.75, ly: 0.2, k: 48, lc: 0, brow: { c: 0.35, a: 10, y: 0.04 } }, small: { lx: 0.75, ly: 0.2, k: 50, lc: 0, brow: { c: 0.35, a: 10, y: 0.04 } }, extras: null },
    'Grimmig': { big: { lx: 0.1, ly: 0.15, p: 0.85, l: 12, r: 30, brow: { c: 0.2, a: -22, y: 0.06 } }, small: { lx: -0.1, ly: 0.15, p: 0.85, l: 30, r: 12, brow: { c: 0.2, a: -22, y: 0.06 } }, extras: null },
    'Cool': { big: { p: 0.85, hl: 2, k: 42, lc: 0, brow: { c: 0.2, a: -12, y: 0.06 } }, small: { p: 0.85, hl: 2, k: 42, lc: 0, brow: { c: 0.2, a: -12, y: 0.06 } }, extras: null },
    'Großmaul': { big: { k: 10, brow: { c: 0.8, y: -0.22 } }, small: { k: 10, brow: { c: 0.8, y: -0.2 } }, extras: 'eyes:star' },
    'Beleidigt': { big: { lid: 'closed', brow: { c: 0.2, a: -14, y: 0.04 } }, small: { lid: 'closed', brow: { c: 0.2, a: -14, y: 0.02 } }, extras: null },
    'Linst': { big: { p: 1.3, lx: -0.35, ly: -0.25, hl: 2, k: 16, brow: { c: 0.45, a: 20, y: -0.06 } }, small: { p: 1.3, lx: -0.35, ly: -0.25, hl: 2, k: 16, brow: { c: 0.45, a: 20, y: -0.06 } }, extras: null },
    'Zeigt': { big: { ly: 1, lx: 0.1, k: 12, brow: { c: 0.5, a: 6, y: 0.02 } }, small: { ly: 1, lx: -0.1, k: 12, brow: { c: 0.5, y: 0.02 } }, extras: null },
    // Gimmicks (Pencil „Gimmicks im Rechner")
    'Kneift rechts': { big: { lid: 'none', ly: 0.1, brow: { c: 0.6, a: 8, y: -0.08 } }, small: { k: 38, lc: 3, ly: 0.15, p: 1.05, brow: { c: 0.35, a: 16, y: 0.1 } }, extras: null },
    'Schielt Finger': { big: { lx: 0.8, ly: -0.3, p: 1.05, lid: 'none', brow: { c: 0.6, a: 10, y: -0.12 } }, small: { lx: -0.8, ly: -0.3, p: 1.05, lid: 'none', brow: { c: 0.6, a: 10, y: -0.1 } }, extras: null },
    'Aua links': { big: { lid: 'squeeze', sq: 0.9, brow: { c: 0.2, a: -18, y: 0.08 } }, small: { lid: 'none', p: 0.7, brow: { c: 0.6, a: 14, y: -0.16 } }, extras: null },
    'Aua rechts': { big: { lid: 'none', p: 0.7, brow: { c: 0.6, a: 14, y: -0.16 } }, small: { lid: 'squeeze', sq: 0.9, brow: { c: 0.2, a: -18, y: 0.08 } }, extras: null },
    // Idle-Bibliothek (Pencil „Idle-Animationen im Rechner")
    'Schaut Aufgabe': { big: { ly: 1, k: 18, brow: { c: 0.45, y: 0.02 } }, small: { ly: 1, k: 18, brow: { c: 0.45, y: 0.02 } }, extras: null },
    'Hmm': { big: { ly: 1, k: 14, brow: { c: 0.6, a: 6, y: -0.14 } }, small: { ly: 1, k: 18, brow: { c: 0.45, y: 0.02 } }, extras: null },
    'Innen': { big: { lx: 0.7, ly: 0.2, k: 12, brow: { c: 0.5, a: 6, y: -0.04 } }, small: { lx: -0.7, ly: 0.2, k: 12, brow: { c: 0.5, a: 6, y: -0.04 } }, extras: null },
    'Außen': { big: { lx: -0.8, p: 1.1, lid: 'none', brow: { c: 0.65, a: 8, y: -0.14 } }, small: { lx: 0.8, p: 1.1, lid: 'none', brow: { c: 0.65, a: 8, y: -0.14 } }, extras: null },
    'Holt Luft': { big: { lid: 'both', l: 32, r: 32, kb: 30, brow: { c: 0.6, a: 6, y: -0.16 } }, small: { k: 26, brow: { c: 0.4, a: -6, y: 0.02 } }, extras: null },
    'Braue links': { big: { k: 42, lc: 2, brow: { c: 0.6, a: 10, y: -0.2 } }, small: { k: 10, brow: { c: 0.35, a: -8, y: 0.06 } }, extras: null },
    'Braue rechts': { big: { k: 10, brow: { c: 0.35, a: -8, y: 0.06 } }, small: { k: 42, lc: 2, brow: { c: 0.6, a: 10, y: -0.2 } }, extras: null },
    'Brauen hoch': { big: { k: 6, brow: { c: 0.65, a: 6, y: -0.2 } }, small: { k: 6, brow: { c: 0.65, a: 6, y: -0.2 } }, extras: null },
    'Na?': { big: { p: 1.15, hl: 2, k: 8, brow: { c: 0.65, a: 10, y: -0.16 } }, small: { p: 1.15, hl: 2, k: 8, brow: { c: 0.65, a: 10, y: -0.16 } }, extras: null },
  };
  // Augengrößen je Gefühl (Bild S3: "ein Auge groß, eins klein")
  const SIZE = { 'Verwirrt': [1.11, 0.77] };
  // Kneif-Falten statt Stress-Strichen (Bild 9/10)
  const EXTRAS_OVERRIDE = { 'Autsch!': 'falten:L|falten:R' };
  // Ruhe-Gesicht je Monster genau wie auf seiner Pencil-Karte („Die 9 Monster") – Name „Karte W0" … „Karte W8"
  Object.entries(window.CARD_DATA || {}).forEach(([id, c]) => {
    EXTRA['Karte ' + id] = { big: c.eyes.big, small: c.eyes.small, extras: c.star ? 'eyes:star' : null };
  });

  // Onboarding (Board Aa9jT „9 · Im Onboarding"): Varianten ohne eigene Extras – Tränen (F1rt5Z) und Schweißtropfen
  // (SJZZK) zeichnet app.js an den Board-Stellen; Ratsch = Board PVoMm (offen, große Pupillen mit Extra-Glanz)
  {
    const E0 = (window.EYES_DATA && window.EYES_DATA.emotions) || {};
    if (E0['Autsch!']) EXTRA['Autsch! Tränen'] = { big: E0['Autsch!'].big, small: E0['Autsch!'].small, extras: null };
    if (E0.Erschrocken) EXTRA['Erschrocken ohne Tropfen'] = { big: E0.Erschrocken.big, small: E0.Erschrocken.small, extras: null }; // Stress-Striche zeichnet app.js (#obScare .st, Board SJZZK)
    if (E0.Erleichtert) EXTRA.Puh = { big: E0.Erleichtert.big, small: E0.Erleichtert.small, extras: null };
    // Board CssOr: Augen wie 'Überrascht', ohne „!“, eigene Brauen (jtnIj / ojgih: tiefer, Strich 12,48 / 9,88, rot ±5)
    if (E0['Überrascht']) EXTRA.Huch = {
      big: { ...E0['Überrascht'].big, brow: { c: 0.8, a: 5, y: 0.02, t: 0.64 } },
      small: { ...E0['Überrascht'].small, brow: { c: 0.8, a: 5, y: 0.035, t: 0.63 } }, extras: null };
    // Board qygYW (Szene 3 · Zieh mich ab!): schielt auf das Band vor der Nase, Oberlid etwas zu, Brauen beide rot 10
    EXTRA['Erwartung Onboarding'] = {
      big: { lx: 1, ly: 0.3, p: 1, k: 14, brow: { c: 0.5, a: 10, y: 0, t: 0.56 } },
      small: { lx: -1, ly: 0.3, p: 1, k: 14, brow: { c: 0.5, a: -10, y: 0, t: 0.55 } }, extras: null };
    // Board B2x6pC (18 · Los geht's!, uMlbQ): offen, Ober- und Unterlid (Unterlid-Kante gerade auf halber Höhe), Pupille 35 leicht oben
    EXTRA['Freude Onboarding'] = {
      big: { ly: -0.3, lid: 'both', l: 10, r: 10, kb: 52, lk: 1, hl: 2, brow: { c: 0.7, y: -0.06 } },
      small: { ly: -0.3, lid: 'both', l: 13, r: 13, kb: 47, lk: 1, hl: 2, brow: { c: 0.7, y: -0.06 } },
      extras: 'sparkle:31.9,18.2,26.3|star:211,24,19.2' }; // Board wOHMG Funkeln 22 (Mitte 27|121) · wLHI2 Stern 16 (Mitte 358|128)
    // Board Z73Yr (17 · Meine Freunde): goldene Sterne größer als der Augapfel (btmdd 82 / TmXjc 65, wie Boss rUmgT), ohne Funkeln
    if (E0.Sternaugen) EXTRA['Sternaugen groß'] = { big: E0.Sternaugen.big, small: E0.Sternaugen.small, extras: 'eyes:starEye' };
    // Board A9MhXI (26 · Blitzblank!): offen, Oberlid bis zur Hälfte, Pupillen unten (y+40), Brauen QJtFy/cTVus ±28
    EXTRA.Blitzblank = {
      big: { ly: 1, p: 1, k: 38, brow: { c: 0.45, a: 28, y: 0, t: 0.87 } },
      small: { ly: 1, p: 1, k: 38, brow: { c: 0.45, a: 28, y: 0, t: 0.93 } }, extras: null };
    // Board gW9vS F (Alterswahl 0–8): offene Augen, große Pupille (≈ 1,4), Blick geradeaus
    EXTRA['Alter Onboarding'] = { big: { p: 1.4, hl: 2, brow: { c: 0.45 } }, small: { p: 1.4, hl: 2, brow: { c: 0.45 } }, extras: null };
    EXTRA.Ratsch = { big: { sq: 1.08, p: 1.15, hl: 2, lid: 'none', brow: { c: 0.5, a: 6, y: -0.12 } }, small: { sq: 1.08, p: 1.15, hl: 2, lid: 'none', brow: { c: 0.5, a: 6, y: -0.08 } }, extras: null };
    // r2 a2-boss-mampfen Nachbesserung (A2K-03): Kauen mit OFFENEN Augen – genüsslich halb geschlossene Lider (Ober- und Unterlid), Blick leicht
    // nach oben; beim Zubeißen kneifen die Lider sichtbar zusammen („Kaut fest“), dann geht es zurück zu „Kaut“ (vorher Halbmonde = Augen zu,
    // da sah man das Kneifen nicht)
    EXTRA.Kaut = { big: { ly: -0.1, p: 1.1, hl: 2, lid: 'both', l: 16, r: 20, kb: 34, lk: 0.6, brow: { c: 0.65, a: 12, y: -0.12 } }, small: { ly: -0.1, p: 1.1, hl: 2, lid: 'both', l: 20, r: 16, kb: 34, lk: 0.6, brow: { c: 0.65, a: 12, y: -0.1 } }, extras: null };
    EXTRA['Kaut fest'] = { big: { ly: -0.2, p: 0.95, hl: 2, lid: 'both', l: 56, r: 60, kb: 46, lk: 0.95, brow: { c: 0.4, a: -4, y: 0.06 } }, small: { ly: -0.2, p: 0.95, hl: 2, lid: 'both', l: 60, r: 56, kb: 46, lk: 0.95, brow: { c: 0.4, a: -4, y: 0.08 } }, extras: null };
  }

  function emotions() { return Object.assign({}, (window.EYES_DATA && window.EYES_DATA.emotions) || {}, EXTRA); }

  const KEYS = ['sq', 'p', 'lx', 'ly', 'hl1', 'hl2', 'upL', 'upR', 'lc', 'low', 'close', 'arc', 'sqz', 'tint', 'tr', 'tg', 'tb', 'ba', 'by', 'bc', 'bw', 'bx', 'bt', 'pN', 'pHeart', 'pStar', 'pSpiral', 'pX', 'sz', 'pHeartEye', 'pStarEye', 'lowk'];
  const OMEGA = { lx: 42, ly: 42, upL: 30, upR: 30, close: 30, arc: 26, sqz: 30, sz: 18, tr: 14, tg: 14, tb: 14 };
  // Tempo (22.11.): Feder gilt als angekommen, wenn Abstand UND Tempo unter diesem Wert liegen (dann kein Rechnen mehr)
  const EYE_REST = 1e-4;
  // Tempo: Form des Auges (Lider, Pupille, Braue …) wird nur neu geschrieben, wenn sich ein Gefühls-Wert um mehr als
  // EYE_EPS geändert hat (z. B. Blick 0,001 ≈ 0,03 px) – sonst bleibt das Bild stehen
  const EYE_EPS = 1e-3;
  // Tempo: ändert sich die Augengröße um höchstens EYE_SCALE_TOL (3 %, z. B. Atmen im Karussell ±0,75 %), wird die fertige Form nur
  // skaliert statt neu gebaut (alle Maße wachsen mit der Größe); bei größeren Sprüngen (Zoom, Gefühl) wird sie neu gezeichnet
  const EYE_SCALE_TOL = 0.03;
  // welche Gefühls-Werte zu welchem Teil gehören (Form sq → alles neu; Größe sz steckt in der Augengröße; Brauen-Lage ba/by/bx wird jedes Bild gesetzt)
  const EYE_SIZE_K = ['sq'];
  const EYE_PUPIL_K = ['p', 'lx', 'ly', 'hl1', 'hl2', 'pN', 'pHeart', 'pStar', 'pSpiral', 'pX', 'pHeartEye', 'pStarEye'];
  const EYE_LID_K = ['upL', 'upR', 'lc', 'low', 'close', 'arc', 'sqz', 'tint', 'tr', 'tg', 'tb', 'lowk'];
  const EYE_BROW_K = ['bc', 'bw', 'bt'];

  function resolve(e, pupilKind, sizeMul) {
    e = e || {};
    const lid = e.lid || 'up';
    const k = e.k != null ? e.k : DEFAULT_K;
    const l = e.l != null ? e.l : k, r = e.r != null ? e.r : k;
    const hl = e.hl != null ? e.hl : 1;
    const brow = e.brow || {};
    const v = {
      sq: e.sq != null ? e.sq : 1, p: e.p != null ? e.p : 1, lx: e.lx || 0, ly: e.ly || 0,
      hl1: hl >= 1 ? 1 : 0, hl2: hl >= 2 ? 1 : 0,
      upL: l, upR: r, lc: e.lc != null ? e.lc : 8, low: 0, close: 0, arc: 0, sqz: 0,
      tint: 0, tr: 90, tg: 42, tb: 58,
      ba: brow.a || 0, by: brow.y || 0, bc: brow.c != null ? brow.c : 0.45, bw: brow.w || 1, bx: brow.x || 0, bt: brow.t || 1,
      pN: 1, pHeart: 0, pStar: 0, pSpiral: 0, pX: 0, sz: sizeMul || 1,
      pHeartEye: 0, pStarEye: 0, lowk: e.lk != null ? e.lk : 0.5, // lk: Unterlid-Ecken in Anteil der Mitte (Standard: halb so hoch)
    };
    if (e.skin) { const c = G.hexToRgb(e.skin); v.tint = 1; v.tr = c[0]; v.tg = c[1]; v.tb = c[2]; }
    switch (lid) {
      case 'both': v.low = e.kb != null ? e.kb : 30; break;
      case 'low': v.upL = v.upR = -30; v.low = e.kb != null ? e.kb : 30; break;
      case 'none': v.upL = v.upR = -30; break;
      case 'closed': v.upL = v.upR = 125; v.close = 1; v.arc = -1; break;
      case 'happy': v.upL = v.upR = 125; v.close = 1; v.arc = 1; break;
      case 'squeeze': v.upL = v.upR = 125; v.close = 1; v.arc = 0; v.sqz = 1; break;
    }
    if (pupilKind && pupilKind !== 'normal') { v.pN = 0; v['p' + pupilKind[0].toUpperCase() + pupilKind.slice(1)] = 1; }
    return v;
  }

  function parseExtras(str) {
    const out = { list: [], pupil: 'normal' };
    if (!str) return out;
    str.split('|').forEach((part) => {
      const [kind, rest] = part.split(':');
      const a = (rest || '').split(',');
      if (kind === 'eyes') { out.pupil = a[0]; return; }
      out.list.push({ key: part, kind, a });
    });
    return out;
  }

  const ellipseD = (cx, cy, rx, ry) => `M${f(cx - rx)},${f(cy)} A${f(rx)},${f(ry)} 0 1 0 ${f(cx + rx)},${f(cy)} A${f(rx)},${f(ry)} 0 1 0 ${f(cx - rx)},${f(cy)} Z`;

  // ---------- ein Auge ----------
  class Eye {
    constructor(parent, side, defs) {
      this.side = side;
      this.cur = null; this.vel = {}; this.target = null;
      this.pos = { x: 0, y: 0, s: 100, rot: 0 };
      this.blink = 0;
      this.browLift = 0;
      const id = G.uid('eye');
      this.g = svg('g', { class: 'eye' }, parent);
      this.browG = svg('g', {}, parent);
      const ball = G.radGrad(defs, [['0', '#FFFAF0'], ['0.55', '#EADFC9'], ['1', '#BBA98C']], { cx: 0.38, cy: 0.32, r: 0.65, fx: 0.38, fy: 0.32 });
      this.lidGrad = G.radGrad(defs, [['0', '#6A5674'], ['0.5', '#48374F'], ['1', '#2C2133']], { gradientUnits: 'userSpaceOnUse' });
      this.lowGrad = G.radGrad(defs, [['0', '#6A5674'], ['0.5', '#48374F'], ['1', '#2C2133']], { gradientUnits: 'userSpaceOnUse' });
      const pup = G.radGrad(defs, [['0', '#3B3A44'], ['0.8', '#060608'], ['1', '#060608']], { cx: 0.4, cy: 0.35, r: 0.5 });
      const heart = G.radGrad(defs, [['0', '#FF9DB2'], ['0.55', '#F2466E'], ['1', '#C42350']], { cx: 0.35, cy: 0.3, r: 0.8 });
      const star = G.radGrad(defs, [['0', '#FFE38A'], ['0.6', '#F7B53A'], ['1', '#E08A1C']], { cx: 0.4, cy: 0.3, r: 0.8 });
      this.browGrad = G.linGrad(defs, [['0', '#2E2234'], ['1', '#0E0911']], { gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0 });
      const clip = svg('clipPath', { id: id + 'c' }, defs);
      this.clipE = svg('ellipse', {}, clip);

      // Augenhöhle + Schlagschatten (Pencil „Die 9 Monster“: Höhle 30 %, Schatten 32 %, y 7, blur 25 – deutlich leichter als vorher)
      this.socket = svg('ellipse', { fill: '#160F1A', opacity: 0.3 }, this.g);
      this.drop = svg('ellipse', { fill: '#000', opacity: 0.32 }, this.g);
      const inner = svg('g', { 'clip-path': `url(#${id}c)` }, this.g);
      this.ball = svg('ellipse', { fill: ball.url }, inner);
      this.rim = svg('path', { fill: '#7A6A50', opacity: 0.5, 'fill-rule': 'evenodd' }, inner);
      this.pupilG = svg('g', {}, inner);
      this.pupil = svg('circle', { fill: pup.url }, this.pupilG);
      this.hlA = svg('ellipse', { fill: '#FFFFFF', 'fill-opacity': 0.9 }, this.pupilG);
      this.hlB = svg('circle', { fill: '#FFFFFF', 'fill-opacity': 0.8 }, this.pupilG);
      this.hlC = svg('circle', { fill: '#FFFFFF', 'fill-opacity': 0.85 }, this.pupilG);
      this.heart = svg('path', { fill: heart.url }, this.pupilG);
      this.heartHl = svg('ellipse', { fill: '#fff', opacity: 0.7 }, this.pupilG);
      this.star = svg('path', { fill: star.url }, this.pupilG);
      this.spiral = svg('path', { fill: 'none', stroke: '#2A2030', 'stroke-linecap': 'round' }, this.pupilG);
      this.xMark = svg('path', { fill: 'none', stroke: '#2A2030', 'stroke-linecap': 'round' }, this.pupilG);
      this.lowLid = svg('path', { fill: this.lowGrad.url }, inner);
      this.lowTint = svg('path', {}, inner);
      this.lowLash = svg('path', { fill: '#0B070E' }, inner);
      this.lowHl = svg('ellipse', { fill: '#FFFFFF', 'fill-opacity': 0.2 }, inner);
      this.lidShadow = svg('path', { fill: '#12091A', opacity: 0 }, inner); // Variante B/C: weicher Schatten des Lids aufs Auge
      this.upLid = svg('path', { fill: this.lidGrad.url }, inner);
      this.upTint = svg('path', {}, inner);
      this.lash = svg('path', { fill: '#0B070E' }, inner);
      this.lidHl = svg('ellipse', { fill: '#FFFFFF', 'fill-opacity': 0.22 }, inner);
      this.lashes = svg('path', { fill: 'none', stroke: '#1B1222', 'stroke-linecap': 'round', opacity: 0 }, this.g); // Variante D: 3 Wimpern außen
      this.arcP = svg('path', { fill: 'none', stroke: '#1A0E14', 'stroke-linecap': 'round' }, inner);
      this.sqzP = svg('path', { fill: 'none', stroke: '#1A0E14', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, inner);
      // Boss: Herz-/Stern-Augen (Board m6Ob7 BCi8S/I2bzLj, rUmgT adPEO/tvamD „Augen-Form außen“) – Pfade in Board-Pixeln
      // eines 76er-Auges (wird mit s/76 skaliert), Leuchten + Schlagschatten + Verlauf + Glanz wie im Board
      this.shapeG = svg('g', { display: 'none' }, this.g);
      const shape = (d, tx, ty, box, top, bot, glow, glanz) => {
        const g = svg('g', { opacity: 0 }, this.shapeG), t = `translate(${tx},${ty})`;
        const lg = G.linGrad(defs, [['0', top], ['1', bot]], { gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: box });
        svg('path', { d, fill: glow, 'fill-opacity': 0.6, filter: G.blur(15.12), transform: t }, g);
        svg('path', { d, fill: '#000', 'fill-opacity': 0.35, filter: G.blur(5.04), transform: `translate(${tx},${ty + 3.36})` }, g);
        svg('path', { d, fill: lg.url, transform: t }, g);
        glanz.forEach(([cx, cy, rx, ry, rot, op]) => svg('ellipse', { cx, cy, rx, ry, fill: '#FFFFFF', 'fill-opacity': op, transform: rot ? `rotate(${rot} ${cx} ${cy})` : null }, g));
        return g;
      };
      this.heartEye = shape('M38 68.4c-21.28-15.2-34.96-28.88-34.96-44.08 0-12.92 9.12-20.52 19.76-20.52 7.6 0 12.16 4.56 15.2 10.64 3.04-6.08 7.6-10.64 15.2-10.64 10.64 0 19.76 7.6 19.76 20.52 0 15.2-13.68 28.88-34.96 44.08z',
        -38, -42.56, 76, '#FF7A93', '#E2365A', '#FF4F8A', [[-14.1, -32.65, 4.51, 3.51, -30, 0.7]]);
      this.starEye = shape('M41.04 4.104l10.096 25.445 27.415 1.806-21.095 17.483 6.731 26.511-23.147-14.61-23.147 14.61 6.731-26.511-21.095-17.483 27.415-1.806z',
        -41.04, -48.64, 82.08, '#FFD36B', '#F39A2B', '#FFB24A', [[-6.86, -15.05, 6.15, 3.7, -25, 0.7], [-0.85, -28.95, 2.05, 1.65, 0, 0.6]]);

      // Braue: runde Linie mit Verlauf (oben heller), kleiner Schlagschatten
      this.browShadow = svg('path', { fill: 'none', stroke: '#000', opacity: 0.4, 'stroke-linecap': 'round' }, this.browG);
      this.brow = svg('path', { fill: 'none', stroke: this.browGrad.url, 'stroke-linecap': 'round' }, this.browG);
      // Tempo: alle Teile des Auges werden nur hier per G.attr geändert → zuletzt geschriebene Werte merken (kein Zurücklesen)
      [this.g, this.browG, this.clipE, this.lidGrad.el, this.lowGrad.el, this.browGrad.el, ...this.g.querySelectorAll('*'), ...this.browG.querySelectorAll('*')].forEach(G.own);
      this.drawn = null; // zuletzt gezeichnete Eingangswerte (Form-Teil von draw wird übersprungen, solange sie gleich bleiben)
    }

    set(v, instant) {
      this.target = v;
      if (!this.cur || instant) {
        this.cur = Object.assign({}, v);
        KEYS.forEach((k) => { this.vel[k] = 0; });
      }
    }

    update(dt, gaze) {
      const c = this.cur, t = this.target;
      for (const k of KEYS) {
        let tv = t[k];
        if (gaze && (k === 'lx' || k === 'ly')) tv = lerp(t[k], gaze[k], gaze.w);
        if (dt === Infinity) { c[k] = tv; this.vel[k] = 0; continue; }
        // Feder ist angekommen (Abstand und Tempo winzig): einrasten statt weiterrechnen – unsichtbar, spart Rechenzeit
        if (Math.abs(c[k] - tv) < EYE_REST && Math.abs(this.vel[k]) < EYE_REST) { c[k] = tv; this.vel[k] = 0; continue; }
        const s = { v: c[k], vel: this.vel[k] };
        G.springStep(s, tv, dt, (OMEGA[k] || 24) * (this.snapUntil > G.now ? 3 : 1));
        c[k] = s.v; this.vel[k] = s.vel;
        // Schutz: falls eine Feder je ausreißt, sofort sauber auf den Zielwert setzen
        if (!isFinite(c[k]) || Math.abs(c[k] - tv) > 400) { c[k] = tv; this.vel[k] = 0; }
      }
      this.draw();
    }

    // Auge + Braue in eine eigene <svg>-Ebene (el) legen oder zurück (null). In der Ebene liegt der Augen-Mittelpunkt
    // bei (0,0); die Lage im Gesicht kommt als CSS-Verschiebung dazu (G.faceCss = Atmen des ganzen Gesichts).
    setLayer(el) {
      if (el === (this.layerEl || null)) return;
      this.layerEl = el; this.layerR = 0; this.layerCss = null;
      if (el) { el.appendChild(this.g); el.appendChild(this.browG); }
      if (this.cur) this.draw();
    }
    applyLayerCss(s) {
      const el = this.layerEl; if (!el) return;
      if (s != null) {
        const R = 40 * Math.ceil((1.5 * s + 40) / 40); // reicht für Höhle, Schatten und Braue
        if (R !== this.layerR) { this.layerR = R; attr(el, { width: 2 * R, height: 2 * R, viewBox: `${-R} ${-R} ${2 * R} ${2 * R}` }); }
      }
      const R = this.layerR, css = `${G.faceCss || ''} translate(${f(this.lx - R)}px,${f(this.ly - R)}px)`;
      if (css !== this.layerCss) { this.layerCss = css; el.style.transform = css; }
    }

    draw() {
      // Augen schwimmen frei im Gesicht (Pencil-Kopf: "Die Augen schwimmen frei im Gesicht herum")
      const c = this.cur, rot = this.pos.rot, x = this.pos.x + (this.fx || 0), y = this.pos.y + (this.fy || 0);
      const sNow = this.pos.s * c.sz;
      // Tempo (22.11.): nur die Teile neu formen, deren Werte sich geändert haben (Blinzeln → nur Lider, Blick → nur Pupille …);
      // ändert sich nichts (nur Schweben/Verschieben), wird die Form gar nicht angefasst (spart ~40 Attribute je Auge und Bild).
      // Kleine Größenänderungen (Atmen im Karussell) macht eine Skalierung der Gruppe statt neuer Form (dp.s = gezeichnete Größe).
      const dp = this.dirtyParts(sNow);
      const s = dp.s, k = sNow / s, sk = Math.abs(k - 1) < 1e-6 ? '' : ` scale(${f(k)})`;
      const W = s, H = s * c.sq, top = -H / 2, bot = H / 2;
      if (this.layerEl) { this.lx = x; this.ly = y; attr(this.g, { transform: `rotate(${f(rot || 0)})${sk}` }); this.applyLayerCss(sNow); } // eigene Ebene: nur Verschieben (Grafikkarte)
      else attr(this.g, { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot || 0)})${sk}` });
      this.browPlace(x, y, sNow, sNow * c.sq, rot, sk); // Lage der Braue: jedes Bild (Schweben, Brauen-Heben beim Sprechen)
      if (dp.none) { this.restBake(s); return; }
      if (dp.all) {
      attr(this.clipE, { cx: 0, cy: 0, rx: f(W / 2), ry: f(H / 2) });
      attr(this.ball, { cx: 0, cy: 0, rx: f(W / 2), ry: f(H / 2) });
      // Augenhöhle (1,24 × Auge, leicht nach unten) + Schlagschatten des Augapfels
      attr(this.socket, { cx: 0, cy: f(s * 0.04), rx: f(W * 0.62), ry: f(H * 0.62), filter: G.blur(Math.round(s * 0.35)) });
      attr(this.drop, { cx: 0, cy: f(s * 0.07), rx: f(W * 0.5), ry: f(H * 0.5), filter: G.blur(Math.round(s * 0.25)) });
      // Innenschatten unten rechts (#7A6A50, -3/-6, blur 10 bei 99 px)
      attr(this.rim, { d: ellipseD(0, 0, W, H) + ' ' + ellipseD(-s * 0.03, -s * 0.06, W / 2, H / 2), filter: G.blur(Math.round(s * 0.1)) });
      }

      if (dp.all || dp.pupil) {
      // Pupille: Durchmesser 0.46 · s · p, Versatz ±0.26 · s
      const d = 0.46 * s * c.p, rp = d / 2;
      attr(this.pupilG, { transform: `translate(${f(c.lx * 0.26 * s)},${f(c.ly * 0.26 * s)})` });
      attr(this.pupil, { r: f(rp), opacity: f(c.pN) });
      attr(this.hlA, { cx: f(-0.16 * d), cy: f(-0.22 * d), rx: f(0.16 * d), ry: f(0.14 * d), opacity: f(c.pN * c.hl1) });
      attr(this.hlB, { cx: f(0.155 * d), cy: f(0.175 * d), r: f(0.075 * d), opacity: f(c.pN * c.hl1) });
      attr(this.hlC, { cx: f(0.2 * d), cy: f(-0.24 * d), r: f(0.055 * d), opacity: f(c.pN * c.hl2) });
      const hs = 0.3 * s;
      attr(this.heart, { d: heartPath(hs), opacity: f(c.pHeart) });
      attr(this.heartHl, { cx: f(-hs * 0.42), cy: f(-hs * 0.45), rx: f(hs * 0.18), ry: f(hs * 0.12), opacity: f(0.7 * c.pHeart), transform: 'rotate(-30)' });
      attr(this.star, { d: starPath(0.33 * s, 0.15 * s), opacity: f(c.pStar) });
      attr(this.spiral, { d: c.pSpiral > 0.01 ? spiralPath(0.3 * s, G.now / 400) : '', 'stroke-width': f(0.045 * s), opacity: f(c.pSpiral) });
      const xs = 0.22 * s;
      attr(this.xMark, { d: `M${f(-xs)},${f(-xs)} L${f(xs)},${f(xs)} M${f(xs)},${f(-xs)} L${f(-xs)},${f(xs)}`, 'stroke-width': f(0.085 * s), opacity: f(c.pX) });
      const shapeOn = c.pHeartEye > 0.01 || c.pStarEye > 0.01;
      attr(this.shapeG, { display: shapeOn ? 'inline' : 'none', transform: shapeOn ? `scale(${f(s / 76)})` : null });
      if (shapeOn) { attr(this.heartEye, { opacity: f(clamp(c.pHeartEye, 0, 1)) }); attr(this.starEye, { opacity: f(clamp(c.pStarEye, 0, 1)) }); }
      }

      if (dp.all || dp.lid) {
      // Oberlid wie in Pencil: Ecken bei −8 % / 108 %, Kontrollpunkt = Mittel der Ecken + lc
      const b = this.blink;
      const upL = lerp(c.upL, 125, b), upR = lerp(c.upR, 125, b);
      const P = (pct) => top + (pct / 100) * H;
      const xL = -W / 2 - 0.08 * W, xR = W / 2 + 0.08 * W;
      const yl = P(upL - 2), yr = P(upR - 2);
      const cy = P((upL + upR) / 2 - 2 + c.lc);
      const lidD = `M${f(xL - 4)},${f(top - 10)} L${f(xL)},${f(yl)} Q0,${f(cy)} ${f(xR)},${f(yr)} L${f(xR + 4)},${f(top - 10)} Z`;
      attr(this.upLid, { d: lidD });
      attr(this.upTint, { d: lidD, fill: G.rgb(c.tr, c.tg, c.tb), opacity: f(0.85 * c.tint) });
      // Lid-Verlauf wie Pencil: wandert mit der Lidkante mit (Lid oben: Mitte 19 %, Höhe 0.35 · Lid halb zu: Mitte 36 %, Höhe 0.61)
      // → hängendes Lid bleibt weich gewölbt statt dunkler Balken mit hellem Fleck oben
      const edge = clamp((upL + upR) / 2 - 2 + c.lc * 0.5, 0, 110);
      const gx = -W / 2 + 0.42 * W, gy = top + (clamp(19 + (edge - 14) * 0.654, 12, 70) / 100) * H;
      const gry = (clamp(17.5 + (edge - 14) * 0.504, 14, 52) / 100) * H;
      attr(this.lidGrad.el, { cx: f(gx), cy: f(gy), r: f(0.575 * W), gradientTransform: `translate(${f(gx)},${f(gy)}) scale(1,${f(gry / (0.575 * W))}) translate(${f(-gx)},${f(-gy)})` });
      // Wimpernkante: dunkle Form UNTER der Lidkante, zu den Winkeln auslaufend (max. ~6.7 % der Augengröße)
      // Pencil-Test „Wimpernkante" (offen): 0 aktuell · A weiche Kante · B nur Schatten · C Lid mit Dicke · D Wimpern-Tupfer
      const LM = LASH[Eyes.lashMode] || LASH['0'];
      const open = clamp(1 - c.close * 1.15, 0, 1) * (1 - b * 0.5);
      const lt = LM.t * s * open;
      const ex0 = xL - 0.035 * W, ex1 = xR + 0.035 * W;
      const qy = (u) => { const a0 = yl, a1 = cy, a2 = yr; return (1 - u) * (1 - u) * a0 + 2 * (1 - u) * u * a1 + u * u * a2; };
      const qx = (u) => (1 - u) * (1 - u) * xL + u * u * xR;
      const crescent = (th) => `M${f(ex0)},${f(qy(-0.03))} Q0,${f(cy)} ${f(ex1)},${f(qy(1.03))} Q0,${f(cy + 2.1 * th)} ${f(ex0)},${f(qy(-0.03))} Z`;
      attr(this.lash, { d: crescent(lt), fill: LM.col, opacity: lt > 0.05 ? 1 : 0, filter: LM.soft ? G.blur(Math.max(1, Math.round(s * 0.012))) : 'none' });
      attr(this.lidShadow, { d: crescent(0.09 * s * open), opacity: f(LM.sh * open), filter: G.blur(Math.max(2, Math.round(s * 0.07))) });
      if (LM.lashes && open > 0.05) { // drei kleine Wimpern am äußeren Augenwinkel, schräg nach außen oben
        const outer = this.side === 'big' ? -1 : 1, L2 = 0.1 * s;
        let d = '';
        [0.07, 0.15, 0.23].forEach((u0, i) => {
          const u = outer < 0 ? u0 : 1 - u0, px = qx(u), py = qy(u), len = L2 * (1 - i * 0.18);
          d += `M${f(px)},${f(py)} q${f(outer * len * 0.05)},${f(-len * 0.6)} ${f(outer * len * 0.45)},${f(-len * 0.95)} `;
        });
        attr(this.lashes, { d, 'stroke-width': f(0.026 * s), opacity: f(open) });
      } else attr(this.lashes, { opacity: 0 });
      // Lid-Glanzpunkt oben links (weiß 22 %, weich)
      const gl = { x: (this.side === 'big' ? -0.19 : -0.15) * s, y: -0.33 * H };
      const edgeAt = qy(clamp((gl.x - xL) / (xR - xL), 0, 1));
      attr(this.lidHl, { cx: f(gl.x), cy: f(gl.y), rx: f(0.12 * s), ry: f(0.028 * s), transform: `rotate(${this.side === 'big' ? -8.8 : 8.8} ${f(gl.x)} ${f(gl.y)})`, opacity: f(clamp((edgeAt - gl.y - 0.04 * s) / (0.05 * s), 0, 1)), filter: G.blur(Math.max(1, Math.round(s * 0.036))) });

      // Unterlid (Bogen von unten = Freude)
      const low = c.low;
      const ycL = bot - (low * c.lowk / 100) * H, ym = bot - (low / 100) * H;
      const qyL = (4 * ym - 2 * ycL) / 2;
      const lowD = `M${f(xL - 4)},${f(bot + 10)} L${f(xL)},${f(ycL)} Q0,${f(qyL)} ${f(xR)},${f(ycL)} L${f(xR + 4)},${f(bot + 10)} Z`;
      attr(this.lowLid, { d: lowD, opacity: low > 0.5 ? 1 : 0 });
      attr(this.lowTint, { d: lowD, fill: G.rgb(c.tr, c.tg, c.tb), opacity: low > 0.5 ? f(0.85 * c.tint) : 0 });
      // Verlauf wie Pencil „Lidform" unten: Mitte bei (42 %, 65 %), Größe 1.15 × 0.6
      const lgx = -W / 2 + 0.42 * W, lgy = top + 0.65 * H;
      attr(this.lowGrad.el, { cx: f(lgx), cy: f(lgy), r: f(0.575 * W), gradientTransform: `translate(${f(lgx)},${f(lgy)}) scale(1,${f((0.2975 * H) / (0.575 * W))}) translate(${f(-lgx)},${f(-lgy)})` });
      // „Wimpernkante unten": dünne dunkle Sichel ÜBER der Unterlid-Kante
      const lt2 = 0.04 * s * clamp(low / 12, 0, 1) * clamp(1 - c.close * 1.15, 0, 1);
      attr(this.lowLash, { d: `M${f(xL - 0.03 * W)},${f(ycL + 1)} Q0,${f(qyL)} ${f(xR + 0.03 * W)},${f(ycL + 1)} Q0,${f(qyL - 2.1 * lt2)} ${f(xL - 0.03 * W)},${f(ycL + 1)} Z`, opacity: low > 2 ? 1 : 0 });
      const lhx = (this.side === 'big' ? -0.16 : -0.12) * s, lhy = (ycL + ym) / 2 + 0.06 * s;
      attr(this.lowHl, { cx: f(lhx), cy: f(lhy), rx: f(0.1 * s), ry: f(0.025 * s), opacity: low > 8 ? 1 : 0, filter: G.blur(Math.max(1, Math.round(s * 0.036))) });

      // Geschlossene Augen: Bogen (happy ∩ / closed ∪) oder "> <"
      const arcVis = G.smooth(clamp((c.close - 0.55) / 0.45, 0, 1));
      const blinkArc = G.smooth(clamp((b - 0.75) / 0.25, 0, 1)) * (1 - arcVis); // Bild I2: Lid zu, weicher Bogen
      const a = lerp(c.arc, -0.7, blinkArc), aw = 0.285 * s, dn = Math.max(0, -a); // Board: Bogen 0.57·s breit, Enden +0.027·s, Tiefe +0.2·s
      attr(this.arcP, { d: `M${f(-aw)},${f((0.05 * a + 0.02 + 0.057 * dn) * s)} Q0,${f((-0.17 * a + 0.02 + 0.01 * dn) * s)} ${f(aw)},${f((0.05 * a + 0.02 + 0.057 * dn) * s)}`, 'stroke-width': f(0.075 * s), opacity: f(Math.max(arcVis * (1 - c.sqz), blinkArc * 0.85)) });
      const dd = this.side === 'big' ? 1 : -1;
      attr(this.sqzP, { d: `M${f(-0.2 * s * dd)},${f(-0.19 * s)} L${f(0.19 * s * dd)},0 L${f(-0.2 * s * dd)},${f(0.19 * s)}`, 'stroke-width': f(0.075 * s), opacity: f(arcVis * c.sqz) });
      }

      if (dp.all || dp.brow) {
      // Braue: Sehne 0.76 · s, Dicke 0.13 · s, Bogenhöhe 0.13 · c · s
      const L = 0.76 * s * c.bw, T = Math.max(3, 0.13 * s * c.bt);
      const peak = 0.13 * c.bc * s;
      const bd = `M${f(-L / 2)},0 Q0,${f(-2 * peak)} ${f(L / 2)},0`;
      attr(this.browGrad.el, { y1: f(-peak - T / 2), y2: f(T / 2) });
      attr(this.brow, { d: bd, 'stroke-width': f(T) });
      attr(this.browShadow, { d: bd, 'stroke-width': f(T), transform: `translate(0,${f(0.04 * s)})`, filter: G.blur(Math.max(1, Math.round(0.04 * s))) });
      }
      this.restBake(s);
    }
    // Lage der Braue (hängt im Gesicht – ohne eigene Ebene – auch vom Schweben x/y ab)
    browPlace(x, y, s, H, rot, sk = '') { // sk: Skalierung der Brauen-Form (siehe dirtyParts)
      const c = this.cur;
      const browBase = y - H / 2 - (0.14 + this.browLift) * s + c.by * s;
      const r = (this.side === 'big' ? -c.ba : c.ba) + (rot || 0);
      attr(this.browG, { transform: (this.layerEl ? `translate(${f(c.bx * s)},${f(browBase - y)}) rotate(${f(r)})` : `translate(${f(x + c.bx * s)},${f(browBase)}) rotate(${f(r)})`) + sk });
    }
    // Welche Teile haben sich seit dem letzten Zeichnen geändert? (Grenzen siehe EYE_EPS oben) → { s: Größe, in der die Form
    // gezeichnet ist/wird, none | all (Größe/Form/Ebene) | pupil, lid, brow }. Gemerkt werden nur die Werte der neu gezeichneten Teile.
    // Weicht die Größe nur wenig ab (EYE_SCALE_TOL), bleibt die gezeichnete Größe – den Rest macht draw per Skalierung.
    dirtyParts(sNow) {
      const c = this.cur, D = this.drawn || (this.drawn = { c: {} });
      const ch = (keys) => keys.some((k) => !(Math.abs(D.c[k] - c[k]) <= EYE_EPS));
      const keep = (keys) => keys.forEach((k) => { D.c[k] = c[k]; });
      const all = G.perfOff || D.s == null || D.lash !== Eyes.lashMode || D.layer !== !!this.layerEl || !(Math.abs(sNow / D.s - 1) <= EYE_SCALE_TOL) || ch(EYE_SIZE_K);
      if (all) { D.s = sNow; D.b = this.blink; D.lash = Eyes.lashMode; D.layer = !!this.layerEl; keep(KEYS); return { s: sNow, all: true }; }
      const pupil = c.pSpiral > 0.01 || ch(EYE_PUPIL_K), lid = Math.abs(D.b - this.blink) > EYE_EPS || ch(EYE_LID_K), brow = ch(EYE_BROW_K); // Spirale dreht sich mit der Zeit
      if (pupil) keep(EYE_PUPIL_K);
      if (lid) { keep(EYE_LID_K); D.b = this.blink; }
      if (brow) keep(EYE_BROW_K);
      return { s: D.s, pupil, lid, brow, none: !pupil && !lid && !brow };
    }

    // Augen im Ruhezustand backen (Tempo am Handy, Optik gleich): Augenhöhle + Schlagschatten (hinter dem Auge) und
    // Augapfel + Innenschatten hängen nur von der Augengröße ab. Bleibt die gleich, werden sie als Bild gezeichnet;
    // Lider, Pupille, Glanz, Brauen bleiben live. Ändert sich die Größe (Gefühl, Zoom), wird wieder live gezeichnet.
    restBake(s) {
      // (eyeOkS/eyeOkQ: Toleranz für Größe ±20 % und Form ±15 %, siehe oben im Modul)
      if (!G.bakeGroup || !G.bakeOn) return;
      const B = this.rb || (this.rb = { shown: false, busy: false, still: 0, last: -1e9, urls: [], bakedS: 0, bakedSq: 0 });
      const sq = this.cur.sq;
      // Alles hier wächst genau mit der Augengröße s mit → ein gebackenes Bild wird beim Atmen/Zoomen einfach mitskaliert.
      // Die Augenform sq (Höhe/Breite) staucht nur senkrecht → Bild wird senkrecht mitgestreckt (bis ±15 %), statt beim
      // Gefühlswechsel (z. B. jeder Schnarch-Atemzug) auf die teure Live-Zeichnung mit großem Weichzeichner zu springen.
      if (B.bakedS && !B.fail && eyeOkS(s, B.bakedS) && eyeOkQ(sq, B.bakedSq)) {
        const k = s / B.bakedS;
        this.rbImgs.forEach((im) => attr(im, { transform: `scale(${f(k)},${f(k * sq / B.bakedSq)})` }));
        if (!B.shown) this.rbShow(true);
        return;
      }
      if (G.bakedSet && !B.fail) { // fertige Augen-Bilder: SOFORT (auch in Bewegung) das passendste nehmen
        let hit = null, best = 1e9; // lieber ein größeres Bild verkleinern (scharf) als ein kleineres vergrößern
        (G.bakedSet.eyes || []).forEach((x) => { if (!eyeOkS(s, x.s) || !eyeOkQ(sq, x.sq)) return; if (!G.bakedReady(G.bakedSet.dir + x.behind) | !G.bakedReady(G.bakedSet.dir + x.ball)) return; /* erst wenn geladen */ const d = (x.s >= s ? Math.log(x.s / s) : 3 * Math.log(s / x.s)) + 2 * Math.abs(Math.log(sq / x.sq)); if (d < best) { best = d; hit = x; } });
        if (hit) {
          this.rbSet(G.bakedSet.dir + hit.behind, G.bakedSet.dir + hit.ball, hit.boxB, hit.boxA, hit.s, hit.sq, false);
          const k = s / hit.s;
          this.rbImgs.forEach((im) => attr(im, { transform: `scale(${f(k)},${f(k * sq / hit.sq)})` }));
          if (!B.shown) this.rbShow(true);
          return;
        }
      }
      if (B.shown) this.rbShow(false);
      if (B.fail || G.bakedSet) return; // mit Vorab-Satz wird nie live gebacken
      B.still = B.prevS && Math.abs(s / B.prevS - 1) < 0.005 && Math.abs(sq - B.prevSq) < 0.003 ? B.still + 1 : 0;
      B.prevS = s; B.prevSq = sq;
      if (B.busy || B.still < 6 || performance.now() - B.last < 300) return;
      B.busy = true; B.last = performance.now();
      const rx = +this.socket.getAttribute('rx'), ry = +this.socket.getAttribute('ry'), cy = +this.socket.getAttribute('cy');
      const M = 0.55 * s + 8; // Platz für die weichen Ränder (Unschärfe 0,35 · s)
      const boxB = { x: -rx - M, y: Math.min(-ry, cy - ry) - M, w: 2 * rx + 2 * M, h: 2 * ry + Math.abs(cy) + 2 * M + 0.1 * s };
      const brx = +this.ball.getAttribute('rx'), bry = +this.ball.getAttribute('ry');
      const boxA = { x: -brx - 2, y: -bry - 2, w: 2 * brx + 4, h: 2 * bry + 4 };
      const s0 = s, sq0 = sq;
      Promise.all([G.bakeGroup([this.socket, this.drop], boxB), G.bakeGroup([this.ball, this.rim], boxA)]).then(([u1, u2]) => {
        B.busy = false;
        if (G.bakeExport) G.bakeExport.eyes.push({ s: s0, sq: sq0, boxB, boxA, behind: u1, ball: u2 });
        this.rbSet(u1, u2, boxB, boxA, s0, sq0, true);
      }).catch(() => { B.busy = false; B.fail = true; });
    }
    rbSet(u1, u2, boxB, boxA, s0, sq0, own) {
      const B = this.rb;
      {
        if (!this.rbImgs) {
          this.rbImgs = [svg('image', { preserveAspectRatio: 'none' }), svg('image', { preserveAspectRatio: 'none' })].map(G.own);
          this.g.insertBefore(this.rbImgs[0], this.socket);
          this.ball.parentNode.insertBefore(this.rbImgs[1], this.ball);
          this.rbImgs.forEach((im) => { im.style.display = 'none'; });
        }
        if (!G.bakeExport) B.urls.forEach((u) => URL.revokeObjectURL(u));
        B.urls = own ? [u1, u2] : [];
        attr(this.rbImgs[0], { href: u1, x: boxB.x, y: boxB.y, width: boxB.w, height: boxB.h });
        attr(this.rbImgs[1], { href: u2, x: boxA.x, y: boxA.y, width: boxA.w, height: boxA.h });
        B.bakedS = s0; B.bakedSq = sq0; // nächstes Bild zeigt es (mit passender Skalierung)
      }
    }
    rbShow(on) {
      this.rb.shown = on;
      [this.socket, this.drop, this.ball, this.rim].forEach((n) => { n.style.display = on ? 'none' : ''; });
      (this.rbImgs || []).forEach((im) => { im.style.display = on ? '' : 'none'; });
    }
  }

  const LASH = {
    '0': { t: 0.045, col: '#0B070E', soft: false, sh: 0 },
    A: { t: 0.03, col: '#24182C', soft: true, sh: 0 },
    B: { t: 0, col: '#0B070E', soft: false, sh: 0.6 },
    C: { t: 0.03, col: '#8F7B9B', soft: true, sh: 0.5 },
    D: { t: 0.03, col: '#1B1222', soft: true, sh: 0, lashes: true },
  };
  function heartPath(r) { return `M0,${f(r * 0.95)} C${f(-r * 1.6)},${f(-r * 0.1)} ${f(-r * 0.75)},${f(-r * 1.25)} 0,${f(-r * 0.45)} C${f(r * 0.75)},${f(-r * 1.25)} ${f(r * 1.6)},${f(-r * 0.1)} 0,${f(r * 0.95)} Z`; }
  function starPath(R, r, n = 5) {
    let d = '';
    for (let i = 0; i < n * 2; i++) { const rad = i % 2 ? r : R; const a = -Math.PI / 2 + (i * Math.PI) / n; d += (i ? 'L' : 'M') + f(Math.cos(a) * rad) + ',' + f(Math.sin(a) * rad); }
    return d + 'Z';
  }
  function sparklePath(r) { const k = r * 0.18; return `M0,${f(-r)} Q${f(k)},${f(-k)} ${f(r)},0 Q${f(k)},${f(k)} 0,${f(r)} Q${f(-k)},${f(k)} ${f(-r)},0 Q${f(-k)},${f(-k)} 0,${f(-r)} Z`; }
  function dropPath(h) { const w = h * 0.38; return `M0,${f(-h / 2)} C${f(w * 0.3)},${f(-h * 0.14)} ${f(w)},${f(h * 0.06)} ${f(w)},${f(h * 0.16)} C${f(w)},${f(h * 0.37)} ${f(w * 0.55)},${f(h / 2)} 0,${f(h / 2)} C${f(-w * 0.55)},${f(h / 2)} ${f(-w)},${f(h * 0.37)} ${f(-w)},${f(h * 0.16)} C${f(-w)},${f(h * 0.06)} ${f(-w * 0.3)},${f(-h * 0.14)} 0,${f(-h / 2)} Z`; }
  function spiralPath(R, rot) {
    let d = '';
    for (let i = 0; i <= 60; i++) { const t = i / 60, a = rot + t * 2.6 * Math.PI * 2, r = R * t; d += (i ? 'L' : 'M') + f(Math.cos(a) * r) + ',' + f(Math.sin(a) * r); }
    return d;
  }
  G.shapes = { heartPath, starPath, sparklePath, dropPath };

  // ---------- Augen-Paar ----------
  class EyePair {
    constructor(layer, opts = {}) {
      this.defs = svg('defs', {}, layer);
      this.root = svg('g', { class: 'eyes' }, layer);
      this.extrasG = svg('g', { class: 'eye-extras' }, layer);
      // Wangenröte liegt in einer eigenen Ebene (z. B. hinter dem Mund), damit sie nie auf Mundrand/Zähnen landet
      this.cheekG = opts.cheekLayer || (() => { const g = svg('g', { class: 'eye-cheeks' }); layer.insertBefore(g, this.root); return g; })();
      this.big = new Eye(this.root, 'big', this.defs);
      this.small = new Eye(this.root, 'small', this.defs);
      this.emotion = null;
      this.extras = new Map();
      this.gaze = null; this.gazeW = 0; this.gazeVel = 0;
      this.autoBlink = opts.autoBlink !== false;
      this.busy = false;
      this.nextBlink = G.now + G.rand(2500, 4000);
      this.blinkT = -1; this.blinkPattern = null;
      this.lastSaccade = -1e9;
      this.setEmotion(opts.emotion || 'Neutral', true);
    }

    // Hauptfigur (app.js): Augen in eigene Ebenen { big, small, extras } legen oder zurück ins Gesicht (null)
    setLayers(L) {
      this.big.setLayer(L ? L.big : null); this.small.setLayer(L ? L.small : null);
      if (L) L.extras.appendChild(this.extrasG);
      else { [this.big, this.small].forEach((e) => { this.root.appendChild(e.g); this.root.appendChild(e.browG); }); this.root.parentNode.insertBefore(this.extrasG, this.root.nextSibling); }
    }
    refreshLayers() { this.big.applyLayerCss(); this.small.applyLayerCss(); }
    place(which, x, y, s, rot) { Object.assign(this[which].pos, { x, y, s }); if (rot != null) this[which].pos.rot = rot; }
    placeBoth(p) { ['big', 'small'].forEach((k) => this.place(k, p[k].x, p[k].y, p[k].s, p[k].rot || 0)); }
    getPlace() { return { big: { ...this.big.pos }, small: { ...this.small.pos } }; }
    setBrowLift(v) { this.big.browLift = this.small.browLift = v; }
    // Lider haben die Hautfarbe des Monsters (Gurgle: lila, Knirsch: orange …)
    setLidColors(c) { [this.big, this.small].forEach((e) => [e.lidGrad, e.lowGrad].forEach((gr) => gr.el.querySelectorAll('stop').forEach((s, i) => s.setAttribute('stop-color', c[i])))); }
    // Augen "schnappen" (Bild 02: Augen schnappen weit auf) – Federn kurz dreimal so schnell
    snap(ms = 120) { this.big.snapUntil = this.small.snapUntil = G.now + ms; }

    setEmotion(name, instant = false) {
      const em = emotions()[name];
      if (!em) { console.warn('Unbekanntes Gefühl', name); return; }
      if (this.emotion === name && !instant) return;
      this.emotion = name;
      const ex = parseExtras(EXTRAS_OVERRIDE[name] || em.extras);
      const sz = SIZE[name] || [1, 1];
      this.big.set(resolve(em.big, ex.pupil, sz[0]), instant);
      this.small.set(resolve(em.small, ex.pupil, sz[1]), instant);
      this.setExtras(ex.list, instant);
    }

    lookAt(pt) {
      if (pt && (!this.gaze || Math.hypot(pt.x - this.gaze.x, pt.y - this.gaze.y) > 30)) this.lastSaccade = G.now;
      this.gaze = pt;
    }

    // Blinzeln: zu in 70 ms, kurz halten, auf in 110 ms (Bild I2) – optional doppelt (I5)
    blinkNow(double = false) {
      if (this.blinkT >= 0) return;
      this.blinkT = G.now;
      this.blinkPattern = double ? [0, 240] : [0];
    }

    setExtras(list, instant) {
      const keep = new Set(list.map((e) => e.key));
      this.extras.forEach((ex, key) => { if (!keep.has(key) && !ex.leaving) ex.leaving = G.now; });
      list.forEach((e) => {
        const old = this.extras.get(e.key);
        if (old && !old.leaving) return;
        if (old) old.el.remove();
        const el = G.own(makeExtra(e.kind === 'blush' ? this.cheekG : this.extrasG, e)); // Lage/Deckkraft nur über drawExtras
        this.extras.set(e.key, { ...e, el, born: instant ? G.now - 1000 : G.now, leaving: 0, seed: Math.random() * 6 });
      });
    }
    clearExtras() { this.extras.forEach((ex) => ex.el.remove()); this.extras.clear(); }

    gazeFor(eye) {
      if (!this.gazeTarget) return null;
      const dx = this.gazeTarget.x - eye.pos.x, dy = this.gazeTarget.y - eye.pos.y;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / (eye.pos.s * 1.2));
      return { lx: (dx / d) * m, ly: (dy / d) * m, w: this.gazeW };
    }

    update(dt) {
      // Blick: Gewicht weich ein/aus; Ziel springt (Sakkade), die Augen-Federn machen es rund
      const s = { v: this.gazeW, vel: this.gazeVel };
      G.springStep(s, this.gaze ? 1 : 0, dt === Infinity ? 1000 : dt, 30);
      this.gazeW = clamp(s.v, 0, 1); this.gazeVel = s.vel;
      if (this.gaze) this.gazeTarget = this.gaze;
      if (this.autoBlink && G.now > this.nextBlink && this.blinkT < 0) {
        const quiet = !this.busy && G.now - this.lastSaccade > 220 && this.big.cur.close < 0.5;
        if (quiet) this.blinkNow(Math.random() < 0.2);
        this.nextBlink = G.now + G.rand(2500, 4000);
      }
      let b = 0;
      if (this.blinkT >= 0) {
        const t = G.now - this.blinkT;
        const one = (tt) => (tt < 0 ? 0 : tt < 70 ? G.ease.inQuad(tt / 70) : tt < 110 ? 1 : tt < 220 ? 1 - G.ease.outCubic((tt - 110) / 110) : 0);
        this.blinkPattern.forEach((o) => { b = Math.max(b, one(t - o)); });
        if (t > this.blinkPattern[this.blinkPattern.length - 1] + 230) this.blinkT = -1;
      }
      this.big.blink = this.small.blink = b;
      // sanftes Schweben: jedes Auge auf eigener Bahn, ±2–3 px, nie synchron
      this.floatW = G.approach(this.floatW || 0, this.float && !G.reduced() ? 1 : 0, dt, 300); // d11: „Bewegung reduzieren“ = Augen schweben nicht
      const T = G.now / 1000, w = this.floatW * (1 + (this.talkK || 0)); // talkK: beim Sprechen wandern die Augen mehr (app.js talkLife)
      this.big.fx = w * 2.6 * Math.sin(T * 0.83 + 0.4); this.big.fy = w * 2.2 * Math.sin(T * 1.17 + 1.3);
      this.small.fx = w * 2.2 * Math.sin(T * 0.71 + 2.1); this.small.fy = w * 2.4 * Math.sin(T * 1.03 + 0.2);
      this.big.update(dt, this.gazeFor(this.big));
      this.small.update(dt, this.gazeFor(this.small));
      this.drawExtras();
    }

    mapTile(x, y) {
      const which = x < TILE.split ? 'big' : 'small';
      const ref = TILE[which], pos = this[which].pos;
      const k = pos.s / ref.s;
      return { x: pos.x + (x - ref.x) * k, y: pos.y + (y - ref.y) * k, k };
    }

    drawExtras() {
      this.extras.forEach((ex, key) => {
        let m;
        if (ex.kind === 'falten') {
          const e = ex.a[0] === 'L' ? this.big : this.small;
          const sgn = ex.a[0] === 'L' ? -1 : 1;
          m = { x: e.pos.x + sgn * e.pos.s * 0.6, y: e.pos.y - e.pos.s * 0.04, k: (e.pos.s / 150) * sgn };
        } else if (ex.kind === 'blush') {
          // Wange: unter dem Auge, leicht nach außen; Größe folgt dem Auge
          const which = +ex.a[0] < TILE.split ? 'big' : 'small', e = this[which];
          const s = e.pos.s, sgn = which === 'big' ? -1 : 1;
          m = { x: e.pos.x + (e.fx || 0) + sgn * 0.14 * s, y: e.pos.y + (e.fy || 0) + 0.8 * s, k: (0.8 * s) / +ex.a[2] };
          // kein Platz zwischen Auge und Mundrand (offener Mund) → Wangenröte blendet weich aus (wie in Pencil G-B2)
          m.fade = this.cheekLimit == null ? 1 : clamp((this.cheekLimit - (m.y + 0.2 * s) - 10) / 14, 0, 1);
        } else {
          const x = +ex.a[ex.kind === 'text' ? 1 : 0], y = +ex.a[ex.kind === 'text' ? 2 : 1];
          m = this.mapTile(x, y);
        }
        let sc = 1, op = 1;
        const age = G.now - ex.born;
        if (age < 300) { sc = G.ease.outBack(age / 300); op = Math.min(1, age / 140); }
        if (ex.leaving) {
          const la = (G.now - ex.leaving) / 180;
          if (la >= 1) { ex.el.remove(); this.extras.delete(key); return; }
          op = 1 - la; sc = 1 - la * 0.3;
        }
        if (ex.kind === 'sparkle' || ex.kind === 'star') sc *= 1 + 0.12 * Math.sin(G.now / 260 + ex.seed);
        let dy = 0;
        if (ex.kind === 'tear') dy = ((G.now / 30 + ex.seed * 10) % 14) * m.k * 0.3;
        const kx = m.k, ky = Math.abs(m.k);
        if (m.fade != null) { ex.fadeV = G.approach(ex.fadeV == null ? m.fade : ex.fadeV, m.fade, 16, 90); op *= ex.fadeV; }
        attr(ex.el, { transform: `translate(${f(m.x)},${f(m.y + dy)}) scale(${f(kx * sc)},${f(ky * sc)})`, opacity: f(op) });
      });
    }
  }

  function makeExtra(parent, e) {
    const g = svg('g', {}, parent);
    const n = (i) => +e.a[i];
    switch (e.kind) {
      case 'sparkle': svg('path', { d: sparklePath(n(2) / 2), fill: '#FFE6B0', filter: 'url(#glowSoft)' }, g); break;
      case 'star': svg('path', { d: starPath(n(2) / 2, n(2) / 4.4), fill: '#F6A93B', stroke: '#FFD27A', 'stroke-width': 0.8 }, g); break;
      case 'heart': svg('path', { d: heartPath(n(2) / 2.2), fill: '#FF5C82' }, g); break;
      case 'tear':
      case 'sweat': {
        const h = n(2);
        svg('path', { d: dropPath(h), fill: 'url(#gradDrop)' }, g);
        svg('ellipse', { cx: -h * 0.12, cy: h * 0.12, rx: h * 0.07, ry: h * 0.12, fill: '#fff', opacity: 0.7 }, g);
        break;
      }
      case 'blush': svg('ellipse', { cx: 0, cy: 0, rx: n(2) / 2, ry: n(2) * 0.22, fill: '#FF7A93', opacity: 0.5, filter: 'url(#blur3)' }, g); break;
      case 'stress':
      case 'stressL': {
        const p = svg('g', {}, g);
        // optional 3. Wert = Farbe (Board „Grrr!“ FMMb9: Ärger-Striche #FF6B6B)
        [[-22, -8], [0, 0], [22, 8]].forEach(([r, x]) => svg('rect', { x: x - 2, y: -16, width: 4, height: 13, rx: 2, fill: e.a[2] || '#F6EFE2', 'fill-opacity': e.a[2] ? 1 : 0.8, transform: `rotate(${r} ${x} -9)` }, p));
        if (e.kind === 'stressL') attr(p, { transform: 'scale(-1,1)' });
        break;
      }
      case 'falten':
        // drei dunkle Kneif-Falten an der Außenseite (Bild 9)
        [[-14, -22], [0, 0], [14, 22]].forEach(([r, y]) => svg('path', { d: `M0,${y} l-16,${y * 0.25}`, stroke: '#120B15', 'stroke-opacity': 0.75, 'stroke-width': 3.2, 'stroke-linecap': 'round', fill: 'none' }, g));
        break;
      case 'text': // optional 5. Wert = Farbe, 6. Wert = Drehung (Board „Hä?“: türkise Fragezeichen)
        svg('text', { x: 0, y: 0, 'font-size': n(3), 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: e.a[4] || '#F6EFE2', 'font-family': e.a[4] ? 'Lilita One' : 'Nunito', 'font-weight': e.a[4] ? 400 : 900, text: e.a[0], transform: e.a[5] ? `rotate(${-n(5)})` : null, style: e.a[4] ? 'filter:drop-shadow(0 3px 3px rgba(0,0,0,0.5))' : null }, g);
        break;
      case 'anger': { // Ärger-Ader (Board „Och nö“ FMMb9): vier rote Bögen, Verlauf #FF6B6B → #D8344A, Größe n(2)
        const r = n(2) / 2, q = r * 0.28, gr = G.linGrad(g, [['0', '#FF6B6B'], ['1', '#D8344A']], { gradientUnits: 'userSpaceOnUse', x1: 0, y1: -r, x2: 0, y2: r });
        [0, 90, 180, 270].forEach((a) => svg('path', { d: `M${f(q)},${f(-r * 0.9)} Q${f(q)},${f(-q)} ${f(r * 0.9)},${f(-q)}`, stroke: gr.url, 'stroke-width': f(r * 0.25), 'stroke-linecap': 'round', fill: 'none', transform: `rotate(${a - 10})` }, g));
        break;
      }
      case 'angerlines': { // Ärger-Striche „Grrr!“ (Board uYSus): 3 Rechtecke #FF6B6B 5,5 × 20 / 24 / 20, Drehung −38 / −52 / −66 um die linke obere Ecke;
        // Anker = Ecke des ersten Strichs, n(2) = Kachel-Einheiten je Board-px
        const u = n(2);
        [[0, 0, 20, -38], [33, 27, 24, -52], [52, 64, 20, -66]].forEach(([x, y, h, r]) => svg('rect', { x: f(x * u), y: f(y * u), width: f(5.5 * u), height: f(h * u), rx: f(2.75 * u), fill: '#FF6B6B', transform: `rotate(${-r} ${f(x * u)} ${f(y * u)})` }, g));
        break;
      }
    }
    return g;
  }

  window.Eyes = { EyePair, emotions, resolve, TILE, EXTRA, SIZE, lashMode: '0' };
  try { Eyes.lashMode = (location.search.match(/[?&]lash=(\w)/) || [])[1] || localStorage.getItem('gurgel-lash') || '0'; } catch (e) { /* Standard */ }
})();
