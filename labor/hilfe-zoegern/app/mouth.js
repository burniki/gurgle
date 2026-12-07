// Mund – exakt nach der Pencil-Datei (Board „Daumenkino · Gurgel → Rechner", Bild 16).
// Koordinaten im Mund ("lokal") = Koordinaten im Pencil-Frame „Rachen" (342 × 334, links oben = 0,0).
// Auf dem Bildschirm liegt lokal (0,0) im Rechen-Screen bei (24, 266).
(function () {
  const { svg, attr, f, lerp, clamp } = G;

  // Board Aa9jT (10 Zähne / Spiel-Screens): Ring falsch #FF6B6B, richtig #4ADE80, falsche Ziffer #D94F4F, Allein-Ziel-Rahmen weiß 4 px
  const TEAL = '#3FE3E0', TEAL_DARK = '#0E7C7B', RED = '#FF6B6B', RED_DIGIT = '#D94F4F', GREEN = '#4ADE80', SOFT = '#FFFFFF';
  // Leuchten hinter dem Ring = vorgebackene Bilder (assets/baked, Farbe im Dateinamen) – die neuen Ringfarben nutzen das nächstliegende
  const GLOW_KEY = { [TEAL]: TEAL, [RED]: '#E5484D', [GREEN]: '#7FE07F' };
  // r2 v2-tutorials Nachbesserung (T07): CALM = ruhige Lehr-Ansicht (Tutorial, app.js setzt mouth.calm). Dann ist nichts türkis:
  // Rahmen um Paar, Lücken und aktiven Zahn sind weiß (ohne Leuchten), das Plus der Spange ist weiß mit dunklem Plus, das „?“ dunkel.
  // Türkis bleibt nur Farbtupfer (Interface-Regeln B1) – im Spiel ändert sich (noch) nichts, das macht das Interface-Paket.
  let CALM = false;
  // r2 i1-system: auch im Spiel ist nichts mehr türkis – aktiver Zahn, Paar-Rahmen, Lücken und Spangen-Plus sind weiß wie im Tutorial
  // (Interface-Regeln B1: Türkis ist nie „das ist gerade dran“). Form, Dicke und Spotlight bleiben, nur die Farbe ist anders.
  const calmC = (c) => (c === TEAL ? SOFT : c);
  const glowKey = (c) => GLOW_KEY[c] || null;
  const LIT_MIN_OTHER = 0.5; // G15: ab dieser Spotlight-Deckkraft bleiben gelöste Zähne hell (darunter = Erklär-Zoom 0,35/0,45: alles außer dem Fokus dunkel)
  const CAM_CY = 433; // Bildschirm-Mitte des Rachens im Rechen-Screen (266 + 167)
  // Tempo (22.11.): ein Zahn wird nur neu geschrieben, wenn sich einer seiner Werte um mehr als TOOTH_EPS geändert hat (unsichtbar klein)
  const TOOTH_EPS = 1e-4;
  // Tempo (22.11.): Mundrand-Form (Lippe, Ausschnitte, Rand) wird erst neu geschrieben, wenn sich das Lippen-Rechteck um mehr als
  // LIP_EPS px bewegt hat; kleinere Reste werden spätestens nach LIP_SETTLE Bildern exakt nachgezogen (Ruhe-Form bleibt pixelgenau)
  const LIP_EPS = 0.3, LIP_SETTLE = 8;
  // Tempo: Rechenfläche der Weichzeichner wächst beim Sprech-Pulsieren in Stufen von FILTER_STEP px (größer schadet nicht, spart Neusetzen)
  const FILTER_STEP = 4;
  const lerpN = (a, b, t) => a + (b - a) * t;
  // Zahnfleisch-Lichtkante (#F08A9C 55 %, 2,5 breit, Weichzeichner σ 2) als Stapel weicher Linien nachgebaut – ohne SVG-Filter
  const HI_STACK = [[6.5, 0.04], [4.5, 0.135], [2.5, 0.31]]; // Breite · Deckkraft je Strich (zusammen wie die alte weichgezeichnete Linie)
  const mkHi = (g) => { const grp = svg('g', { fill: 'none', stroke: '#F08A9C', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g); grp.ps = HI_STACK.map(([w, o]) => svg('path', { 'stroke-width': w, 'stroke-opacity': o }, grp)); return grp; };
  const setHi = (grp, d, dy) => { if (grp._d === d && grp._dy === dy) return; grp._d = d; grp._dy = dy; attr(grp, { transform: `translate(0,${dy})` }); grp.ps.forEach((q) => attr(q, { d })); };
  const STRIP_SP = 60; // Board gW9vS G: Zahnabstand der geraden Reihen
  const STRIP_LEFT = 1 / 3; // linker Anschlag der geraden Reihe (in Zähnen): vordere 0 bei x 37 wie im Board G3/G6
  // L10: lange Zahlen – Zähne außerhalb des Fensters, die der Mundrand halb abschneidet, blenden aus (nur ganze Zähne zu sehen)
  const EDGE_IN = 46;   // so weit (px) innen vom Lippen-Rahmen muss die Zahn-MITTE liegen, damit der Zahn ganz zu sehen ist (Rand ≈ 18 + halber Zahn 28)
  const EDGE_FADE = 24; // über so viele px (Mitte weiter draußen) blendet ein angeschnittener Zahn aus
  const STRIP_DX = 10; // Board G1: die Reihen sitzen 10 px weiter rechts (rechter Zahn schließt mit dem Mundrand ab)
  // Board gW9vS F: Alters-Zähne bis 9 Jahre – Abstand 62, Wachsen 0,32 s, 3 px Nachfedern, Nachbarn rücken weich (≈ 0,3 s)
  // Bögen: oben wie im Spiel-Mund (Radius 1183), unten flacher (Zahnfleisch nur leicht gewölbt, 14 px über die Mundbreite)
  // Wachsen nach Board W1–W5 (Anteil nach 0 / 80 / 160 / 240 / 320 ms): Breite 35/50/75/100 %, Höhe 60/60/75/100 %, Nachbarn 41/55/77/100 %
  // Unterer Bogen wie im Board (Drehung ±1,24° innen → Radius ≈ 1430, Oberkante 250); Zahnfleisch-Kante: oben 30, unten 45 (Board: Zahn
  // unten ≈ 51 sichtbar, darunter ≈ 25 Zahnfleisch), glatte Stellen liegen auf Höhe der Zahnbett-Ecken (flat 0)
  const AGE_ROWS = { sp: 62, ms: 320, over: 3, overMs: 100, ru: 1183, rl: 1430, y0u: -1, y0l: 250, yU: 30, yL: 45, flat: 0,
    W: [[0, 0], [80, 0.35], [160, 0.5], [240, 0.75], [320, 1]], H: [[0, 0], [80, 0.6], [160, 0.6], [240, 0.75], [320, 1]], N: [[0, 0], [80, 0.41], [160, 0.55], [240, 0.77], [320, 1]] };
  // monotone kubische Kurve durch Keyframes [[t, v] …] (Fritsch-Carlson), Steigung am Ende 0 – keine Tempo-Sprünge, kein harter Stopp
  const smoothKeys = (K) => {
    const n = K.length, d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
    m[0] = d[0];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    m[n - 1] = 0;
    return (t) => {
      if (t <= K[0][0]) return K[0][1];
      if (t >= K[n - 1][0]) return K[n - 1][1];
      let i = 0; while (t > K[i + 1][0]) i++;
      const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m[i + 1];
    };
  };
  const keysAt = (K, t) => (K._f || (K._f = smoothKeys(K)))(t);
  const keysAtLinear = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const a = K[i - 1], b = K[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return K[K.length - 1][1]; };

  // Zähne aus Bild 16 (Pencil: x/y = linke obere Ecke, Drehung gegen den Uhrzeigersinn um diese Ecke)
  const UPPER = [
    { x: 23.8, y: -10.9, rot: -5.8 },
    { x: 83.4, y: -4.9, rot: -2.9 },
    { x: 143, y: -1, rot: 0 },
    { x: 202.7, y: -2.1, rot: 2.9 },
  ];
  const GAP = { x: 263.6, y: 18.75, rot: 5.8, w: 56, h: 60 };
  const LOWER = [
    { x: 57, y: 239.7, rot: -8.1 },
    { x: 114.4, y: 249.7, rot: -2.7 },
    { x: 171.7, y: 252.4, rot: 2.7 },
    { x: 229.6, y: 247.5, rot: 8.1 },
  ];
  const TW = 56, UH = 92, LH = 96;

  // Pfade aus Pencil (unverändert übernommen)
  const GUM_UP = 'M0 0l342 0 0 17.8q-7.5 22-19.5 18c-1-17-55-17-56 0l0-3q1 8-2.8 8-3.7 0-2.7-8l0-0.4c-1-17-55-17-56 0l0-0.4q1 8-3 8-4 0-3-8l0 3c-1-17-55-17-56 0l0-3q1 8-3 8-4 0-3-8l0 0.5c-1-17-55-17-56 0l0-3q1 8-3 8-4 0-3-8l0-1.8c-1-17-55-17-56 0q-12 4-19-18z';
  const GUM_UP_EDGE = 'M342 17.8q-7.5 22-19.5 18c-1-17-55-17-56 0l0-3q1 8-2.8 8-3.7 0-2.7-8l0-0.4c-1-17-55-17-56 0l0-0.4q1 8-3 8-4 0-3-8l0 3c-1-17-55-17-56 0l0-3q1 8-3 8-4 0-3-8l0 0.5c-1-17-55-17-56 0l0-3q1 8-3 8-4 0-3-8l0-1.8c-1-17-55-17-56 0q-12 4-19-18';
  const GUM_UP_SHADOW = 'M75 29.5l0-1.8c-1-17-55-17-56 0l0 8m118-3.7l0 0.5c-1-17-55-17-56 0l0-3m118 2.5l0 3c-1-17-55-17-56 0l0-3m118 0.8l0-0.4c-1-17-55-17-56 0l0-0.4';
  const GUM_LOW = 'M0 334l342 0 0-64.9q-37.9 24-49.9 28c-1 17-55 17-56 0l0 3q1-8-3.1-8-4.1 0-3.1 8l0 4.9c-1 17-55 17-56 0l0 3q1-8-2.9-8-3.9 0-2.9 8l0-3c-1 17-55 17-56 0l0-4.8q1-8-3.1-8-4 0-3 8l0-3c-1 17-55 17-56 0q-12-4-50-28z';
  const GUM_LOW_EDGE = 'M342 269.1q-37.9 24-49.9 28c-1 17-55 17-56 0l0 3q1-8-3.1-8-4.1 0-3.1 8l0 4.9c-1 17-55 17-56 0l0 3q1-8-2.9-8-3.9 0-2.9 8l0-3c-1 17-55 17-56 0l0-4.8q1-8-3.1-8-4 0-3 8l0-3c-1 17-55 17-56 0q-12-4-50-28';
  const GUM_LOW_SHADOW = 'M106 300.2l0-3c-1 17-55 17-56 0l0-8m118.1 18.8l0-3c-1 17-55 17-56 0l0-4.8m117.8-0.1l0 4.9c-1 17-55 17-56 0l0 3m118.2-18.9l0 8c-1 17-55 17-56 0l0 3';
  // Organischer Mundrand (Pencil „Mundrand" / „Rand-Maske", viewBox −31 0 554.5 507, skaliert auf das Lippen-Rechteck)
  const RIM_OUTER = 'M-18 63c13-50.5 45.311-63 79-63 0 0 108 8.5 185.5 9.5 77.5 1 186.5-9.5 186.5-9.5 33.689 0 79.5 11 85 63 5.5 52-10 363-10 363 0 33.689-24.5 57-75 68-50.5 11-230.5 12.5-186.5 12.5 44 0-152 0.5-185.5-12.5-33.5-13-65-34-69-80.5 0 0-23-300-10-350.5z';
  const RIM_INNER = 'M-3.4 73.76c12.28-47.64 42.81-59.44 74.63-59.44 0 0 102.04 8.02 175.26 8.97 73.21 0.94 176.19-8.97 176.19-8.97 31.83 0 75.11 10.38 80.31 59.44 5.19 49.06-9.45 342.49-9.45 342.49 0 31.79-23.15 53.78-70.86 64.16-47.71 10.38-217.76 11.8-176.19 11.8 41.57 0-143.61 0.47-175.26-11.8-31.64-12.26-61.4-32.08-65.18-75.95 0 0-21.730-283.05-9.45-330.7z';
  const RIM_OUTER_SEGS = G.parsePath(RIM_OUTER), RIM_INNER_SEGS = G.parsePath(RIM_INNER);
  // Rand dicht abtasten (für weiches Zupfen): Punkte auf der Kurve in viewBox-Koordinaten
  const samplePath = (segs, n) => {
    const pts = []; let cx = 0, cy = 0;
    for (const s of segs) {
      if (s.c === 'M' || s.c === 'L') { [cx, cy] = s.p; pts.push([cx, cy]); }
      else if (s.c === 'C') {
        const [x1, y1, x2, y2, x, y] = s.p;
        for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x, u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y]); }
        cx = x; cy = y;
      }
    }
    // doppelte/sehr nahe Punkte und kleine Rückwärts-Schlaufen entfernen
    const out = [];
    for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 3) out.push(p); }
    return out;
  };
  const RIM_OUTER_PTS = samplePath(RIM_OUTER_SEGS, 16), RIM_INNER_PTS = samplePath(RIM_INNER_SEGS, 16);
  // Schatten-Bänder (Mundwinkel ziehen): Gauß-Verlauf Φ und Deckkraft je Konturlinie
  const Phi = (x) => {
    const z = Math.abs(x) / Math.SQRT2, t = 1 / (1 + 0.3275911 * z);
    const e = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-z * z);
    return 0.5 * (1 + (x >= 0 ? e : -e));
  };
  // W = halbe Linienbreiten (absteigend), T(d) = gewünschte Deckkraft im Abstand d von der Kante.
  // Gestapelte Linien decken 1 − Π(1 − α) → α so wählen, dass jede Stufe in ihrer Mitte T trifft.
  const bandAlphas = (T, W) => { let rest = 1; return W.map((w, k) => { const m = (w + (W[k + 1] || 0)) / 2, a = clamp(1 - (1 - Math.min(0.999, T(m))) / rest, 0, 1); rest *= 1 - a; return a; }); };
  // n Halbbreiten gleichmäßig von 2,8 σ bis 0,15 σ (große Unschärfe braucht mehr Linien, sonst sieht man Stufen)
  const bandSteps = (s, n) => Array.from({ length: n }, (_, k) => s * (2.8 - (2.65 * k) / (n - 1)));
  // geschlossene, weiche Kurve durch Punkte (Catmull-Rom → Bézier)
  const smoothClosed = (P) => {
    const n = P.length, g = (i) => P[(i + n) % n];
    let d = 'M' + f(P[0][0]) + ',' + f(P[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      d += ' C' + f(p1[0] + (p2[0] - p0[0]) / 6) + ',' + f(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f(p2[0] - (p3[0] - p1[0]) / 6) + ',' + f(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f(p2[0]) + ',' + f(p2[1]);
    }
    return d + ' Z';
  };
  // Mittellinie des Rands (Punkt für Punkt zwischen Außen- und Innenkante) – dort greift man beim Zupfen
  const RIM_MID_SEGS = RIM_OUTER_SEGS.map((s, i) => ({ c: s.c, p: s.p.map((v, k) => (v + (RIM_INNER_SEGS[i] ? RIM_INNER_SEGS[i].p[k] : v)) / 2) }));
  const TONGUE = 'M10 66c2-38 42-58 90-58 27 0 40 12 46 24 2 5 6 5 8 0 6-12 19-24 46-24 48 0 88 20 90 58 2 34 5 62 6 74 1 8-5 10-14 10l-264 0c-9 0-15-2-14-10 1-12 4-40 6-74z';

  // ---------- Zahn (Pencil-Komponente „Zahn 3D") ----------
  // Fäulnis-Ebenen: belag, flecken, karies, riss, abgebrochen, zahnstein
  // ---------- Zähne als Bild (Tempo am Handy, Optik bleibt gleich) ----------
  // Jeder Zahn hat ~7 weiche Schatten. Weil das Gesicht ständig atmet, müsste der Browser sie bei JEDEM Bild neu
  // berechnen – auf dem iPhone die Hauptbremse. Deshalb wird jeder Zahntyp (oben/unten) beim Start EINMAL mit genau
  // denselben SVG-Teilen in hoher Auflösung gezeichnet und als Bild wiederverwendet. Live bleiben alles, was sich ändert
  // (Ziffer, Ring, Fäulnis-Ebenen, Gold, Rad). Klappt das Vorzeichnen nicht (alter Browser), bleibt die alte Zeichnung.
  // ?bake=0 schaltet es zum Vergleichen ab.
  const BAKE_ON = !/[?&]bake=0/.test(location.search);
  const BAKE_SCALE = 5, BAKE_M = 40; // Auflösung (× Mund-Pixel) und Rand für Schatten/Leuchten
  const bakeCache = {};
  // VORAB GEBACKEN (20.10.): Auf dem iPhone friert jedes Backen 240–790 ms ein. Deshalb werden die Bilder am PC
  // gebacken (node tools/prebake.js → assets/baked/*.png + js/baked.js) und hier nur noch geladen. Gibt es für einen
  // Zustand kein fertiges Bild, wird live gezeichnet – auf dem Handy wird NIE gebacken, sobald js/baked.js da ist.
  const BAKED = window.BAKED || null;
  const EXPORT = /[?&]bakeexport=1/.test(location.search); // nur fürs Werkzeug: backt live und merkt sich alles
  G.bakeExport = EXPORT ? { files: {}, eyes: [], mouths: [] } : null;
  const bakedUrl = (key) => (BAKED && !EXPORT && BAKED.files[key] ? BAKED.dir + BAKED.files[key] : null);
  // ein Bild holen: fertig gebacken, sonst live backen (lokal/Werkzeug), im Export-Modus merken
  // VORLADEN: ein fertiges Bild wird erst benutzt, wenn es wirklich geladen ist (sonst wäre die Stelle kurz leer =
  // Flackern). Beim Start werden alle im Hintergrund geladen (nicht dekodiert – das macht Safari bei Bedarf).
  const ready = new Set(), loading = new Map();
  const loadImg = (u) => {
    if (ready.has(u)) return Promise.resolve(u);
    if (!loading.has(u)) loading.set(u, new Promise((res, rej) => { const im = new Image(); im.onload = () => { ready.add(u); res(u); }; im.onerror = () => { loading.delete(u); rej(new Error('Bild fehlt: ' + u)); }; im.src = u; }));
    return loading.get(u);
  };
  G.bakedReady = (u) => { if (ready.has(u)) return true; loadImg(u).catch(() => {}); return false; };
  if (BAKED && !EXPORT) {
    // Reihenfolge: Augen zuerst (gleich in der ersten Szene sichtbar), dann Zahn-/Kopf-Teile, dann Münder
    const all = [...(BAKED.eyes || []).flatMap((e) => [e.behind, e.ball]), ...Object.values(BAKED.files), ...(BAKED.mouths || []).flatMap((m) => [m.under, m.over])].map((f) => BAKED.dir + f);
    let i = 0; const next = () => { const batch = all.slice(i, i + 6); i += 6; if (batch.length) Promise.all(batch.map((u) => loadImg(u).catch(() => {}))).then(next); };
    next(); // sofort, je 6 gleichzeitig
  }
  function getBaked(key, make) {
    const u = bakedUrl(key);
    if (u) return loadImg(u);
    if (BAKED && !EXPORT) return Promise.reject(new Error('nicht vorgebacken'));
    return make().then((url) => { if (EXPORT) G.bakeExport.files[key] = url; return url; });
  }
  G.bakedSet = BAKED && !EXPORT ? BAKED : null; G.bakeExportOn = EXPORT;
  let bakerSvg = null;
  function bakeRender(node, box, scale = BAKE_SCALE) {
    const T0 = performance.now(); // Zeitmessung fürs Tempo-Protokoll (?rec=1)
    // alles, worauf der Teil verweist (Verläufe, Weichzeichner, Ausschnitte), in eine eigene SVG-Datei kopieren
    const ids = new Set();
    const scan = (el) => {
      for (const a of el.attributes || []) { const m = String(a.value).match(/url\(#([^)]+)\)/); if (m) ids.add(m[1]); }
      for (const c of el.children || []) scan(c);
    };
    scan(node);
    const own = new Set([...node.querySelectorAll('[id]')].map((e) => e.id));
    let defs = '';
    ids.forEach((id) => { if (own.has(id)) return; const d = document.getElementById(id); if (d) defs += new XMLSerializer().serializeToString(d); });
    const W = Math.round(box.w * scale), H = Math.round(box.h * scale);
    const src = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}"><defs>${defs}</defs>${new XMLSerializer().serializeToString(node)}</svg>`;
    return new Promise((res, rej) => {
      const img = new Image();
      const T1 = performance.now();
      img.onload = () => {
        try {
          const T2 = performance.now();
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          cv.getContext('2d').drawImage(img, 0, 0, W, H);
          const T3 = performance.now();
          (G.bakeLog || (G.bakeLog = [])).push({ t0: T0, sync: T1 - T0, wait: T2 - T1, draw: T3 - T2, t3: T3, w: W, h: H });
          cv.toBlob((bl) => (bl ? res(URL.createObjectURL(bl)) : rej(new Error('leer'))), 'image/png');
        } catch (e) { rej(e); }
      };
      img.onerror = rej;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    });
  }
  // mehrere Teile zusammen als EIN Bild backen (Box in den Koordinaten ihres gemeinsamen Elternteils)
  function bakeGroup(nodes, box, prep, scale = 3) {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    nodes.forEach((n) => { const c = n.cloneNode(true); c.style.display = ''; g.appendChild(c); });
    if (prep) prep(g);
    return bakeRender(g, box, scale);
  }

  // Vorlage eines Zahntyps zeichnen und in Teil-Bilder zerlegen (je Teil nur das Nötige sichtbar)
  function bakeTooth(kind, h, defs) {
    const key = kind + h;
    if (bakeCache[key]) return bakeCache[key];
    if (!bakerSvg) {
      bakerSvg = svg('svg', { width: 1, height: 1, style: 'position:absolute;left:-9999px;top:0;overflow:hidden' });
      document.body.appendChild(bakerSvg);
    }
    const holder = svg('g', {}, bakerSvg);
    const t = new Tooth(holder, defs, { x: 0, y: 0, rot: 0, kind, h, index: -1, noBake: true });
    const box = { x: -BAKE_M, y: -BAKE_M, w: TW + 2 * BAKE_M, h: h + 2 * BAKE_M };
    const parts = { glow: t.glow, shadow: t.shadowEl, healthy: t.healthyEl, rotBase: t.rotBase, is: t.isGs, rotG: t.rotG, gold: t.goldEl, gloss: t.glossEl, label: t.label, wheel: t.wheelG, ring: t.ringEl };
    const all = [parts.glow, parts.shadow, parts.healthy, parts.rotBase, ...parts.is, parts.rotG, parts.gold, parts.gloss, parts.label, parts.wheel, parts.ring];
    const only = (list, extra) => { all.forEach((e) => attr(e, { display: list.includes(e) ? 'inline' : 'none' })); if (extra) extra(); };
    const job = async (list, extra, name) => getBaked(`tooth-${key}-${name}`, () => { only(list, extra); return bakeRender(t.g, box); });
    bakeCache[key] = (async () => {
      const out = { box };
      attr(t.g, { transform: '', opacity: 1 });
      out.base = await job([parts.shadow, parts.healthy, ...parts.is], () => attr(parts.rotBase, { opacity: 0 }), 'base');
      out.rotten = await job([parts.shadow, parts.healthy, parts.rotBase, ...parts.is], () => attr(parts.rotBase, { opacity: 1 }), 'rotten');
      out.gloss = await job([parts.gloss], null, 'gloss');
      const L = t.layers;
      out.fleck = await job([parts.rotG], () => { attr(parts.rotG, { opacity: 1, transform: '' }); Object.entries(L).forEach(([k, el]) => attr(el, { display: k === 'flecken' ? 'inline' : 'none' })); }, 'fleck');
      out.karies = await job([parts.rotG], () => { attr(parts.rotG, { opacity: 1, transform: '' }); Object.entries(L).forEach(([k, el]) => attr(el, { display: k === 'karies' ? 'inline' : 'none' })); }, 'karies');
      out.glow = {};
      for (const c of [TEAL, '#E5484D', '#7FE07F']) out.glow[c] = await job([parts.glow], () => attr(parts.glow, { stroke: c, opacity: 1 }), 'glow' + c.slice(1));
      holder.remove();
      return out;
    })();
    return bakeCache[key];
  }

  // Alterswahl: ein sauberer Zahn als ein einziges Bild. Beim Wachsen/Nachrücken wird so pro Zahn nur noch 1 Bild bewegt
  // (vorher 6 Bilder + 13 Formen + 1 Ausschnitt je Zahn → am iPhone ruckelte jedes + / −).
  // Bild nur so groß wie nötig: 3-fache Auflösung, 20 Rand (vorher 5-fach, 40 Rand = 680 × 860 Pixel je Zahn → bremste am iPhone).
  // Am PC vorab gebacken (node tools/prebake.js, Schlüssel tooth-upper92-clean / tooth-lower96-clean); fehlt das Bild, wird
  // es einmal hier zusammengesetzt.
  const CLEAN_M = 20, CLEAN_SCALE = 3;
  const ageBakeCache = {};
  function bakeCleanTooth(kind, h, defs) {
    const key = kind + h;
    if (ageBakeCache[key]) return ageBakeCache[key];
    const box = { x: -CLEAN_M, y: -CLEAN_M, w: TW + 2 * CLEAN_M, h: h + 2 * CLEAN_M };
    const load = (u) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = u; });
    const make = () => bakeTooth(kind, h, defs).then(async (b) => {
      const [base, gloss] = await Promise.all([load(b.base), load(b.gloss)]);
      const k = base.naturalWidth / b.box.w, cut = (CLEAN_M - BAKE_M) * -k; // Quelle: 5-fach mit 40 Rand → Ausschnitt mit 20 Rand
      const cv = document.createElement('canvas'); cv.width = Math.round(box.w * CLEAN_SCALE); cv.height = Math.round(box.h * CLEAN_SCALE);
      const c = cv.getContext('2d'), sw = box.w * k, sh = box.h * k;
      c.drawImage(base, cut, cut, sw, sh, 0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'source-atop'; c.drawImage(gloss, cut, cut, sw, sh, 0, 0, cv.width, cv.height); // Glanz nur auf dem Zahn (wie der Ausschnitt live)
      return new Promise((res, rej) => cv.toBlob((bl) => (bl ? res(URL.createObjectURL(bl)) : rej(new Error('leer'))), 'image/png'));
    });
    ageBakeCache[key] = getBaked(`tooth-${key}-clean`, make).catch(() => make()).then((url) => ({ url, box }));
    return ageBakeCache[key];
  }

  class Tooth {
    constructor(parent, defs, o) {
      Object.assign(this, o); // x, y, rot, kind: upper|lower, h
      this.w = TW; this.defs = defs; // r2 a2: für Wisch-Maske, Glanz und Karies-Fleck
      this.digit = null; this.digitColor = '#2B2330';
      this.rotten = 0; this.rottenT = 0; this.puff = 0;
      this.ring = null; this.ringA = 0; this.ringColor = TEAL;
      this.alpha = 1; this.alphaT = 1;
      this.wob = 0; this.bounce = 1; this.bounceV = 0;
      this.wheel = null;
      this.flipX = 1;      // Erklär-Zoom „Verwandeln": Karten-Flip (1 → 0 → 1)
      this.layers = {};
      this.kind = o.kind;
      const w = TW, h = o.h, up = o.kind === 'upper';
      const r = up ? [14, 14, 24, 24] : [24, 24, 12, 12];
      const d = G.rrect(0, 0, w, h, r);
      this.d = d;
      // Board edPX5 „Zahn-Unterlage“ (#8C1D2E, Zahnform): liegt hinter abgedunkelten Zähnen und wird NICHT mit abgedunkelt –
      // ein Zahn mit 60 % / 45 % mischt sich damit zu Mauve statt mit dem Zahnfleisch zu Lachs (nur sichtbar, solange alpha < 1)
      // this.g: Lage + Sichtbarkeit (display), this.body: alles Sichtbare des Zahns mit der Deckkraft this.alpha
      this.g = svg('g', {}, parent);
      this.under = svg('path', { d, fill: '#8C1D2E', opacity: 0 }, this.g); this.underOn = false;
      this.body = svg('g', {}, this.g);
      // Leuchten nur außen (Pencil: Außenschatten in Ringfarbe, blur 18) – liegt hinter dem Zahn
      this.glow = svg('path', { d, fill: 'none', 'stroke-width': 8, opacity: 0, filter: G.blur(18) }, this.body);
      this.inner = svg('g', {}, this.body);
      const id = G.uid('tooth');
      const cp = svg('clipPath', { id: id + 'c' }, this.inner);
      svg('path', { d }, cp);
      // Außenschatten
      this.shadowEl = svg('path', { d, fill: '#000', opacity: up ? 0.5 : 0.4, transform: `translate(0,${up ? 5 : -2})`, filter: G.blur(up ? 8 : 6) }, this.inner);
      // Grundfarbe gesund / verfault
      const healthy = up
        ? G.linGrad(defs, [['0', '#A08A70'], ['0.3', '#C4B294'], ['0.55', '#F2E9D8'], ['0.85', '#FFFBF2'], ['1', '#F1E7D5']])
        : G.linGrad(defs, [['0', '#FFFBF2'], ['0.5', '#F1E8D7'], ['1', '#D6C8AE']]);
      this.healthyEl = svg('path', { d, fill: healthy.url }, this.inner);
      const cg = svg('g', { 'clip-path': `url(#${id}c)` }, this.inner);
      this.rotBase = svg('path', { d, fill: G.linGrad(defs, [['0', '#D9CDB8'], ['1', '#B8A98F']]).url, opacity: 0 }, cg);
      // Innenschatten wie in Pencil
      this.isGs = (up
        ? [{ dx: 3, dy: -3, blur: 6, color: '#FFFFFF', opacity: 0.8 }, { dx: 0, dy: 32, blur: 14, color: '#7A2A2A', opacity: 0.5 }, { dx: -3, dy: 0, blur: 8, color: '#8F7A5A', opacity: 0.45 }]
        : [{ dx: 3, dy: 4, blur: 6, color: '#FFFFFF', opacity: 0.9 }, { dx: 0, dy: -30, blur: 14, color: '#7A2A2A', opacity: 0.5 }, { dx: -3, dy: 0, blur: 8, color: '#8F7A5A', opacity: 0.45 }]
      ).map((o2) => G.innerShadow(cg, d, o2).g);
      // Fäulnis
      this.rotG = svg('g', {}, cg);
      const L = this.layers;
      L.belag = svg('path', { d: G.rrect(0, 0, 56, 70, [24, 24, 4, 4]), fill: G.linGrad(defs, [['0', '#C9A240', 0.55], ['0.6', '#B8923A', 0.33], ['1', '#B8923A', 0]]).url }, this.rotG);
      L.flecken = svg('g', {}, this.rotG);
      [[3, 26, 15, 17, '#8A5A2B', 0.7], [6, 30, 7, 7, '#6B3F1C', 0.6], [41, 8, 10, 8, '#8A5A2B', 0.6], [40, 36, 12, 11, '#7A4A22', 0.65], [14, 46, 9, 7, '#8A5A2B', 0.5], [30, 4, 6, 5, '#6B3F1C', 0.5]]
        .forEach(([x, y, ew, eh, c, a]) => svg('ellipse', { cx: x + ew / 2, cy: y + eh / 2, rx: ew / 2, ry: eh / 2, fill: c, 'fill-opacity': a, filter: G.blur(2.4) }, L.flecken));
      L.karies = svg('g', {}, this.rotG);
      const kg = G.radGrad(defs, [['0', '#1E0E06'], ['0.6', '#3A1E0E'], ['1', '#7A4A22']], { cx: 0.45, cy: 0.45, r: 0.5 });
      svg('ellipse', { cx: 14.5, cy: 15.5, rx: 7.5, ry: 6.5, fill: kg.url }, L.karies);
      svg('ellipse', { cx: 15.5, cy: 17, rx: 6, ry: 4.6, fill: '#000', opacity: 0.35, filter: G.blur(2) }, L.karies);
      L.riss = svg('path', { d: 'M42 0l-4 8 3 5-6 9 2 4-4 8m5-26l-6 3', stroke: '#4A2A14', 'stroke-width': 1.8, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, this.rotG);
      L.abgebrochen = svg('g', {}, this.rotG);
      svg('path', { d: 'M34 -1l23 0 0 19q-7-2-9-8-6-1-7-6-5-1-7-5z', fill: '#4A0F1C' }, L.abgebrochen);
      svg('path', { d: 'M34 -1q2 4 7 5 1 5 7 6 2 6 9 8', stroke: '#9C8A66', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, L.abgebrochen);
      L.zahnstein = svg('path', { d: 'M0 58q4-6 8-1 4-4 8 1 5-4 9 1 4-5 9-1 4-5 8 0 5-4 8 0 4-4 6-1l0 11-56 0z', fill: G.linGrad(defs, [['0', '#C9A85A'], ['1', '#8E6E2C']]).url, stroke: '#6E5220', 'stroke-width': 1 }, this.rotG);
      // r2 a2-boss-mampfen: Krümel, die AM Zahn kleben (im Zahn-Ausschnitt – folgen Form, Kiefer und Hüpfen von selbst),
      // Karies-Fleck, der vom Krümel aus über den Zahn kriecht, und Glanz-Streifen nach dem Putzen. Alles ohne Weichzeichner.
      this.decals = svg('g', {}, cg);
      this.stainG = svg('g', { display: 'none' }, cg);
      this.shineG = svg('g', { opacity: 0 }, cg);
      this.crumbs = [];
      // Goldzahn-Überzug (nach dem Diplom)
      this.gold = false;
      this.goldEl = svg('path', { d, fill: G.linGrad(defs, [['0', '#FFF1B0'], ['0.45', '#F6C445'], ['1', '#C98A16']]).url, opacity: 0 }, cg);
      // Glanz
      const gy = up ? 50 : 14;
      this.glossEl = svg('ellipse', { cx: 16.5, cy: gy + 4, rx: 7.5, ry: 4, fill: '#FFFFFF', 'fill-opacity': 0.7, transform: `rotate(15 16.5 ${gy + 4})`, filter: G.blur(4) }, cg);
      this.cg = cg;
      // Ziffer: oben im unteren Teil (Padding 50/4), unten im oberen Teil (Padding 8/30)
      this.digitY = up ? 69 : 37;
      // faule Form (Boss D0 „Zahn Kariös A–D“, Bild aus js/boss-art.js): ersetzt den ganzen Zahnkörper, Ziffer bleibt darüber
      this.formEl = svg('image', { display: 'none', preserveAspectRatio: 'none' }, this.inner); this.form = null;
      this.over = svg('g', {}, this.inner); // r2 a2: Brocken, die über die Beißkante ragen (nicht ausgeschnitten)
      this.label = svg('text', { class: 'tooth-digit', x: 28, y: this.digitY }, this.inner);
      // Rad (Hilfe-Stufe 2)
      this.wheelG = svg('g', { opacity: 0 }, this.body);
      this.wheelTexts = [0, 1, 2, 3, 4].map(() => svg('text', { class: 'tooth-digit', x: 28, y: 0 }, this.wheelG));
      // Rand (aktiv / falsch / richtig) mit Leuchten
      this.ringEl = svg('path', { d, fill: 'none', 'stroke-width': 3.5, opacity: 0 }, this.body);
      // Tempo: diese Teile ändert nur update() per G.attr → zuletzt geschriebene Werte merken (this.g nicht: app.js setzt display direkt)
      [this.under, this.body, this.rotBase, this.goldEl, this.rotG, this.ringEl, this.glow, this.label, this.wheelG, ...this.wheelTexts].forEach(G.own);
      this.setLayers([]);
      if (BAKE_ON && !o.noBake) bakeTooth(o.kind, o.h, defs).then((b) => this.useBake(b)).catch(() => { /* bleibt live gezeichnet */ });
    }

    // fertige Bilder einsetzen, die gleichen SVG-Teile ausblenden (Reihenfolge bleibt wie vorher)
    useBake(b) {
      const box = b.box;
      const img = (parent, href, before) => { const el = svg('image', { href, x: box.x, y: box.y, width: box.w, height: box.h, preserveAspectRatio: 'none' }); parent.insertBefore(el, before || null); return el; };
      const hide = (el) => { el.style.display = 'none'; };
      this.bGlow = {};
      Object.keys(b.glow).forEach((c) => { this.bGlow[c] = G.own(img(this.body, b.glow[c], this.inner)); attr(this.bGlow[c], { opacity: 0 }); });
      hide(this.glow);
      this.bBase = img(this.inner, b.base, this.shadowEl);
      this.bRot = G.own(img(this.inner, b.rotten, this.shadowEl));
      this.drawnK = null; // nächstes update schreibt alles neu (neue Bilder)
      [this.shadowEl, this.healthyEl, this.rotBase, ...this.isGs].forEach(hide);
      const L = this.layers;
      [...L.flecken.children].forEach(hide); img(L.flecken, b.fleck);
      [...L.karies.children].forEach(hide); img(L.karies, b.karies);
      img(this.cg, b.gloss, this.glossEl); hide(this.glossEl);
      this.baked = true;
      attr(this.bRot, { opacity: f(this.rotten) }); // sofort richtig (nicht erst beim nächsten Bild)
      for (const c in this.bGlow) attr(this.bGlow[c], { opacity: c === glowKey(this.ringColor) ? f(this.ringA * 0.7) : 0 });
    }

    setLayers(list) {
      this.layerList = list;
      // r2 a2-boss-mampfen: dreckige Unterzähne bekommen Krümel, die die Bürste Zug für Zug abschlägt (fester Zufall je Platz + Muster,
      // nie über der Ziffer: oben in den Ecken bzw. unten am Zahnfleisch); sauber = keine Krümel, kein Fleck, keine Wisch-Maske
      if (this.crumbs) { this.clearCrumbs(); this.stainOff(); this.wipeEnd(); }
      // Nachbesserung A2K-14: EIN großer Krümel je Zahn (CONFIG.food.seedCrumbW, gut sichtbar auf dem Belag: rosa Zucker-Splitter oder dunkle
      // Schokolade) an der Oberkante in einer Ecke, ragt etwas über die Kante, dunkler Kontakt-Schatten – die Bürste schlägt ihn beim ersten Zug ab
      const FCs = (window.CONFIG && CONFIG.food) || {}, nSeed = FCs.seedCrumbs || 0;
      if (list.length && this.kind === 'lower' && this.index < 10 && nSeed && this.crumbs) {
        const SPOTS = [[44, 3, 18], [12, 4, -16]], IMGS = ['splitter', 'kruemelSchoko'];
        const h = (this.index + list.join().length) % 2;
        for (let k = 0; k < Math.min(nSeed, 2); k++) { const [x, y, r] = SPOTS[(h + k) % 2]; this.addCrumb(IMGS[(h + k) % 2], x, y, (FCs.seedCrumbW || 24) - k * 4, r, true, false, 0.5); }
      }
      Object.entries(this.layers).forEach(([k, el]) => attr(el, { display: list.includes(k) ? 'inline' : 'none' }));
      // Board dW2gy „Kaputt · 6 Varianten“: E/F sind gespiegelt ('mirror'), bei F sitzt das Loch unten mittig ('kariesLow')
      this.rotMirror = list.includes('mirror') ? -1 : 1;
      attr(this.layers.karies, { transform: list.includes('kariesLow') ? 'translate(-3,35)' : '' });
      this.rottenT = this.rotten = list.length ? 1 : 0;
    }
    setDigit(text, color) { this.digit = text; if (color) this.digitColor = color; }
    // name = 'kariesA'…'kariesD' oder null. Oben ist der Zahn gespiegelt (Krone zeigt nach unten).
    setForm(name) {
      if (name === this.form) return;
      this.formTok = (this.formTok || 0) + 1; this.formEl.removeAttribute('opacity'); // r2 a2: laufendes Ein-/Ausblenden abbrechen
      const a = name && window.BOSS_ART && BOSS_ART[name];
      this.form = a ? name : null;
      const body = [...this.inner.children].filter((n) => n !== this.label && n !== this.formEl && n.tagName !== 'clipPath');
      body.forEach((n) => { if (a) n.setAttribute('display', 'none'); else n.removeAttribute('display'); });
      if (!a) { attr(this.formEl, { display: 'none' }); return; }
      const k = this.h / 96, up = this.kind === 'upper';
      attr(this.formEl, { href: a.src, display: 'inline', x: -8, y: -8 * k, width: 72, height: 112 * k, transform: up ? `translate(0,${f(this.h)}) scale(1,-1)` : '' });
    }
    heal() { this.rottenT = 0; this.puff = 1; if (this.crumbs.length) this.clearCrumbs(true); if (this.wipeM) { this.rotten = 0; this.drawnK = null; this.wipeEnd(); } } // r2 a2: gewischter Belag ist schon weg – nicht wieder aufblitzen lassen

    // ---------- r2 a2-boss-mampfen: Krümel am Zahn, Wisch-Maske, Glanz, Karies-Fleck, faule Form weich ein/aus ----------
    // Krümel-Aufkleber: x/y = Mitte im Zahn (0…56 × 0…h), w = Breite, r = Drehung, over = ragt über die Kante (nicht ausgeschnitten)
    // pop = „Klatsch“: landet etwas zu groß und federt auf seine Größe. Kontakt-Schatten = Ellipse ohne Weichzeichner.
    addCrumb(name, x, y, w, r = 0, over = false, pop = false, shade = 0.28) {
      const a = window.BOSS_ART && BOSS_ART[name]; if (!a) return null;
      const h = (a.h * w) / a.w, tf = (k) => `translate(${f(x)},${f(y)}) rotate(${f(r)}) scale(${f(k)})`;
      const g = svg('g', { transform: tf(1) }, over ? this.over : this.decals);
      svg('ellipse', { cx: 1.2, cy: 1.8, rx: f(w * 0.42), ry: f(h * 0.36), fill: '#2A1206', opacity: shade }, g); // Kontakt-Schatten (shade = Deckkraft)
      svg('image', { href: a.src, x: f(-w / 2), y: f(-h / 2), width: f(w), height: f(h), preserveAspectRatio: 'none' }, g);
      const c = { g, name, x, y, w, r, over };
      this.crumbs.push(c);
      if (pop) {
        if (G.reduced()) { attr(g, { opacity: 0 }); G.tween({ dur: G.T.rm || 120, update: (e) => attr(g, { opacity: f(e) }) }); }
        else G.tween({ dur: 220, ease: G.curve.pop, update: (e) => attr(g, { transform: tf(G.lerp(1.35, 1, e)), opacity: f(Math.min(1, e * 3)) }) });
      }
      return c;
    }
    // Punkt im Zahn → Mund-Koordinaten (ohne Kiefer-Versatz); mit mouth.toScreen(x, y, kind) auf den Bildschirm
    localPoint(px, py) { const a = (-this.rot * Math.PI) / 180; return { x: this.x + px * Math.cos(a) - py * Math.sin(a), y: this.y + px * Math.sin(a) + py * Math.cos(a) }; }
    // den nächsten Krümel abschlagen (Bürste): wird entfernt, Rückgabe { name, w, p: Mund-Punkt } für die fliegende Kopie
    knockCrumb() {
      const c = this.crumbs.shift(); if (!c) return null;
      c.g.remove(); return { name: c.name, w: c.w, r: c.r, p: this.localPoint(c.x, c.y) };
    }
    clearCrumbs(fade = false) {
      const L = this.crumbs.splice(0);
      if (!fade || G.reduced()) { L.forEach((c) => c.g.remove()); return; }
      L.forEach((c) => G.tween({ dur: 140, update: (e) => { attr(c.g, { opacity: f(1 - e) }); if (e >= 1) c.g.remove(); } }));
    }
    // Belag weg-wischen (statt nur heller werden): x0 = linke Kante der noch dreckigen Fläche (−16 = alles dreckig … 60 = alles sauber)
    wipe(x0, ms = 70) {
      if (G.reduced()) return;
      if (!this.wipeM) {
        const defs = this.defs; if (!defs) return;
        const id = G.uid('wm'), m = svg('mask', { id, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 100, height: this.h + 40 }, defs);
        if (!Tooth.wipeGrad) { Tooth.wipeGrad = G.linGrad(defs, [['0', '#FFFFFF', 0], ['1', '#FFFFFF', 1]], { x1: 0, y1: 0, x2: 1, y2: 0 }); }
        const edge = svg('rect', { x: -16, y: -20, width: 14, height: this.h + 40, fill: Tooth.wipeGrad.url }, m);
        const body = svg('rect', { x: -2, y: -20, width: 120, height: this.h + 40, fill: '#FFFFFF' }, m);
        this.wipeM = { id, m, edge, body, x: -16 };
      }
      const W = this.wipeM, x1 = W.x;
      [this.rotG, this.rotBase, this.bRot].forEach((el) => { if (el) el.setAttribute('mask', `url(#${W.id})`); });
      W.tok = (W.tok || 0) + 1; const tok = W.tok;
      G.tween({ dur: ms, ease: G.curve.out, update: (e) => { if (tok !== W.tok || !this.wipeM) return; W.x = G.lerp(x1, x0, e); attr(W.edge, { x: f(W.x) }); attr(W.body, { x: f(W.x + 14) });
        if (e >= 1 && x0 >= 60) { this.rotten = this.rottenT = 0; this.drawnK = null; this.wipeEnd(); } } });
    }
    wipeEnd() {
      const W = this.wipeM; if (!W) return;
      [this.rotG, this.rotBase, this.bRot].forEach((el) => { if (el) el.removeAttribute('mask'); });
      W.m.remove(); this.wipeM = null;
    }
    // Glanz-Streifen fährt einmal über den sauberen Zahn (schräg, weißer Verlauf, ohne Weichzeichner)
    shine(ms = 260) {
      if (G.reduced()) return;
      if (!this.shineR) {
        const defs = this.defs; if (!defs) return;
        if (!Tooth.shineGrad) Tooth.shineGrad = G.linGrad(defs, [['0', '#FFFFFF', 0], ['0.5', '#FFFFFF', 0.85], ['1', '#FFFFFF', 0]], { x1: 0, y1: 0, x2: 1, y2: 0 });
        this.shineR = svg('rect', { x: -9, y: -40, width: 18, height: this.h + 80, fill: Tooth.shineGrad.url }, this.shineG);
      }
      const R = this.shineR, h2 = this.h / 2;
      G.tween({ dur: ms, ease: G.curve.move, update: (e) => { attr(R, { transform: `translate(${f(G.lerp(-24, 84, e))},0) rotate(18 0 ${f(h2)})` }); attr(this.shineG, { opacity: f(Math.sin(Math.PI * e)) }); } });
    }
    // Karies kriecht vom Punkt (x|y im Zahn) aus über den Zahn: s 0 … 1 (1 = ganzer Zahn bedeckt). Nachbesserung A2K-05: kein brauner
    // Verlaufs-Fleck mehr (war dunkler als die faule Endform – der Zahn sah aus, als würde er wieder heller). Jetzt wächst vorneweg ein
    // gelb-beiger Film, und dahinter erscheint schon die ECHTE faule Form (Board „Zahn Kariös A–D“, mit ihren dunklen Löchern) – durch
    // eine wellige Maske, die vom Krümel aus größer wird. So wird es nur schlimmer, nie wieder heller; die Ziffer bleibt obenauf.
    // form = 'kariesA' … 'kariesD'. Wellige Form, kein Weichzeichner.
    stain(s, x = 28, y = null, rot = 0, form = 'kariesA') {
      if (y == null) y = this.h / 2;
      const a = window.BOSS_ART && BOSS_ART[form], defs = this.defs;
      if (!a || !defs) return;
      if (!Tooth.stainD) {
        // wellige Kreise (einmal erzeugt, von allen Zähnen benutzt): Film mit 9 Beulen, Form-Fenster mit 7
        const blob = (n, r, amp) => { let d = ''; for (let i = 0; i <= 48; i++) { const q = (i / 48) * Math.PI * 2, rr = r * (1 + amp * Math.sin(q * n + 0.7) + amp * 0.5 * Math.sin(q * (n + 2) + 2.1)); d += (i ? 'L' : 'M') + f(Math.cos(q) * rr) + ',' + f(Math.sin(q) * rr); } return d + 'Z'; };
        Tooth.stainD = [blob(9, 1, 0.09), blob(7, 1, 0.12)];
      }
      if (!this.stainP) {
        this.stainP = svg('path', { d: Tooth.stainD[0], fill: '#D9C27A', opacity: 0.55 }, this.stainG); // gelb-beiger Film (Farbe der faulen Form)
        const id = G.uid('cm');
        this.creepM = svg('mask', { id, maskUnits: 'userSpaceOnUse', x: -40, y: -40, width: 140, height: this.h + 80 }, defs);
        this.creepP = svg('path', { d: Tooth.stainD[1], fill: '#FFFFFF' }, this.creepM);
        this.creepId = id;
      }
      if (this.form) return; // schon ganz faul
      const R = Math.hypot(Math.max(x, 56 - x) + 8, Math.max(y, this.h - y) + 8), up = this.kind === 'upper'; // so groß muss das Fenster am Ende sein
      const sf = Math.max(0.001, Math.min(1, s * 1.12)), sm = Math.max(0.001, G.clamp((s - 0.12) / 0.88, 0, 1));
      attr(this.stainG, { display: s > 0.001 ? 'inline' : 'none' });
      attr(this.stainP, { transform: `translate(${f(x)},${f(y)}) rotate(${f(rot)}) scale(${f(sf * R * 1.12)})` });
      // Form-Fenster: im Oberkiefer ist die Form gespiegelt (Krone nach unten) – das Fenster dann auch
      const k = this.h / 96;
      attr(this.formEl, { href: a.src, display: 'inline', x: -8, y: -8 * k, width: 72, height: 112 * k, transform: up ? `translate(0,${f(this.h)}) scale(1,-1)` : '', mask: `url(#${this.creepId})` });
      this.formEl.removeAttribute('opacity');
      attr(this.creepP, { transform: `translate(${f(x)},${f(up ? this.h - y : y)}) rotate(${f(-rot)}) scale(${f(sm * R)})` });
      this.creepOn = form;
    }
    // Kriechen fertig: Form ganz zeigen (ohne Maske), Film weg
    stainDone() { const fm = this.creepOn; this.stainOff(); if (fm) this.setForm(fm); }
    stainOff() {
      if (this.stainG) attr(this.stainG, { display: 'none' });
      if (this.creepOn) { this.creepOn = null; this.formEl.removeAttribute('mask'); if (!this.form) attr(this.formEl, { display: 'none' }); }
    }
    // faule Form weich einblenden (Zahnkörper bleibt darunter, bis die Form ganz da ist) bzw. weich wieder ausblenden
    formIn(name, ms = 140) {
      const a = name && window.BOSS_ART && BOSS_ART[name];
      if (!a || G.reduced() || this.form === name) { this.setForm(name); return; }
      const k = this.h / 96, up = this.kind === 'upper';
      attr(this.formEl, { href: a.src, display: 'inline', x: -8, y: -8 * k, width: 72, height: 112 * k, transform: up ? `translate(0,${f(this.h)}) scale(1,-1)` : '', opacity: 0 });
      const tok = (this.formTok = (this.formTok || 0) + 1);
      G.tween({ dur: ms, ease: G.curve.out, update: (e) => { if (tok !== this.formTok) return; attr(this.formEl, { opacity: f(e) }); if (e >= 1) { this.formEl.removeAttribute('opacity'); this.setForm(name); this.stainOff(); } } });
    }
    formOut(ms = 140) {
      if (!this.form || G.reduced()) { this.setForm(null); return; }
      const name = this.form;
      this.setForm(null); // Zahnkörper wieder an …
      const tok = (this.formTok = (this.formTok || 0) + 1);
      attr(this.formEl, { href: BOSS_ART[name].src, display: 'inline', opacity: 1 }); // … die Form liegt noch obendrauf und blendet aus
      G.tween({ dur: ms, ease: G.curve.in, update: (e) => { if (tok !== this.formTok) return; attr(this.formEl, { opacity: f(1 - e) }); if (e >= 1) attr(this.formEl, { display: 'none', opacity: 1 }); } });
    }

    center() { // Mitte im lokalen Mund-Koordinatensystem (ohne Kiefer-Versatz)
      const a = (-this.rot * Math.PI) / 180, cx = TW / 2, cy = this.h / 2;
      return { x: this.x + cx * Math.cos(a) - cy * Math.sin(a), y: this.y + cx * Math.sin(a) + cy * Math.cos(a) };
    }
    digitPoint() {
      const a = (-this.rot * Math.PI) / 180, cx = 28, cy = this.digitY;
      return { x: this.x + cx * Math.cos(a) - cy * Math.sin(a), y: this.y + cx * Math.sin(a) + cy * Math.cos(a) };
    }

    update(dt) {
      this.rotten = G.approach(this.rotten, this.rottenT, dt, 60);
      this.alpha = G.approach(this.alpha, this.alphaT, dt, 80);
      this.ringA = G.approach(this.ringA, this.ring ? 1 : 0, dt, 55);
      this.puff = G.approach(this.puff, 0, dt, 120);
      if (G.reduced() && Math.abs(this.bounceV) > 1.2) this.bounceV = Math.sign(this.bounceV) * 1.2; // d11 „Bewegung reduzieren“: Zähne hüpfen nur ganz leicht
      const s = { v: this.bounce, vel: this.bounceV };
      G.springStep(s, 1, dt, 26);
      this.bounce = s.v; this.bounceV = s.vel;
      // Tempo (22.11.): ruhender Zahn (nichts hat sich sichtbar geändert) → gar nichts schreiben
      const wv0 = this.wheel, K = [CALM, this.rotten, this.alpha, this.ringA, this.puff > 0.01 ? this.puff : 0, this.bounce, this.wob, this.flipX, this.x, this.y, this.rot, this.h,
        this.gold ? G.now : 0, this.ring, this.digit, this.digitColor, wv0 ? wv0.show : 0, wv0 ? wv0.v : 0, wv0 ? wv0.neighbors : 0, this.rotMirror, this.form, this.baked];
      const D = this.drawnK;
      if (D && !G.perfOff && K.every((v, i) => v === D[i] || (typeof v === 'number' && typeof D[i] === 'number' && Math.abs(v - D[i]) < TOOTH_EPS))) return;
      this.drawnK = K;
      const sc = this.bounce;
      const tf = `translate(${f(this.x)},${f(this.y)}) rotate(${f(-this.rot + this.wob)}) translate(28,${f(this.h / 2)}) scale(${f(sc * this.flipX)},${f(sc)}) translate(-28,${f(-this.h / 2)})`;
      attr(this.g, { transform: tf }); attr(this.body, { opacity: f(this.alpha) });
      const uOn = this.alpha < 0.995 && !this.form; // Boss-Formen (setForm) ohne Unterlage
      if (uOn !== this.underOn) { this.underOn = uOn; attr(this.under, { opacity: uOn ? 1 : 0 }); }
      // verpuffende Fäulnis: wird größer und blasser
      const pf = 1 + (1 - this.rotten) * 0.12 * (this.puff > 0.01 ? 1 : 0);
      attr(this.rotBase, { opacity: f(this.rotten) });
      attr(this.goldEl, { opacity: this.gold ? f(0.88 + 0.08 * Math.sin(G.now / 380)) : 0 });
      attr(this.rotG, { opacity: f(this.rotten), transform: `translate(28,${f(this.h / 2)}) scale(${f(pf * (this.rotMirror || 1))},${f(pf)}) translate(-28,${f(-this.h / 2)})` });
      if (this.ring) this.ringColor = this.ring === 'wrong' ? RED : this.ring === 'right' ? GREEN : this.ring === 'soft' ? SOFT : calmC(TEAL); // soft = Allein: weißer Rahmen um den Ziel-Zahn (Board j3hK68)
      attr(this.ringEl, { stroke: this.ringColor, opacity: f(this.ringA), 'stroke-width': this.ring === 'soft' ? 4 : 3.5 });
      attr(this.glow, { stroke: this.ringColor, opacity: f(glowKey(this.ringColor) ? this.ringA * 0.7 : 0) });
      if (this.baked) {
        attr(this.bRot, { opacity: f(this.rotten) });
        for (const c in this.bGlow) attr(this.bGlow[c], { opacity: c === glowKey(this.ringColor) ? f(this.ringA * 0.7) : 0 });
      }
      const wv = this.wheel;
      const show = wv ? wv.show : 0;
      // Text nur schreiben, wenn er sich ändert (vorher ~450× pro Sekunde – Safari musste jedes Mal die Schrift neu setzen)
      const lt = this.digit != null ? String(this.digit) : '';
      if (this.label.textContent !== lt) this.label.textContent = lt;
      if (this.digit != null) attr(this.label, { fill: this.digitColor === TEAL_DARK ? '#2B2330' : this.digitColor, opacity: f(1 - show) });
      attr(this.wheelG, { opacity: f(show) });
      if (wv && show > 0.01) {
        const v = wv.v, base = Math.round(v);
        this.wheelTexts.forEach((t, i) => {
          const dgt = base + i - 2, dist = Math.abs(dgt - v);
          const tt = String(((dgt % 10) + 10) % 10); if (t.textContent !== tt) t.textContent = tt;
          const big = clamp(1 - dist, 0, 1);
          attr(t, {
            y: f(this.digitY + (dgt - v) * 28),
            'font-size': f(12.8 + 15.2 * big),
            fill: big > 0.5 ? '#2B2330' : '#5A4A2E',
            opacity: f(big > 0.5 ? 1 : clamp(1.6 - dist, 0, 1) * 0.55 * (wv.neighbors != null ? wv.neighbors : 1)),
          });
        });
      }
    }
  }

  // ---------- Mund ----------
  class Mouth {
    constructor(layer) {
      this.root = svg('g', { class: 'mouth' }, layer);
      const defs = svg('defs', {}, this.root);
      this.defs = defs;
      // Lippe = äußeres Rechteck (Bildschirm), Rachen = 10 pt nach innen
      this.lipR = { x: 14, y: 256, w: 362, h: 354 };
      this.cam = { z: 1, px: 171, dy: 0 };   // Kamera: Zoom und Bildmitte (lokal)
      this.off = { up: 0, low: 0, tongue: 0 }; // Kiefer-Versatz (lokal, Pencil-Werte)
      this.tongueAlpha = 1; this.x11Alpha = 1;
      this.otherAlpha = 1;  // Deckkraft nicht beteiligter Zähne (Spotlight 0.6, Zoom 0.35)
      this.visible = true;
      this.pulse = 0;
      this.pulseUp = 0.5; // Anteil des Pulsierens, der nach oben geht (Sprechen mit Schlitz: 0.8 – unten hängt die Sprechblase)
      this.jawUp = 0;     // Sprechen ohne Platz nach unten: Oberlippe + obere Zähne heben sich so viele px
      this.shapeW = 0;    // Sprechen: Mundbreite (Anteil, + = breit bei i/e, − = rund bei o/u)
      this.shapeX = 0;    // Sprechen: Mund leicht seitlich verschoben (px) – etwas schief wirkt lebendiger
      this.tongueTalk = 0; // Sprechen: Zunge hebt sich so viele px
      this.grabs = []; // Zupfen: [{ ax, ay (Griffpunkt am Rand, px), x, y (Versatz, px) }]

      // Mundrand: organische dunkle Form mit Außenschatten (y −3, blur 6) und hellem Innenschatten (y −5, blur 8)
      this.lipG = svg('g', { filter: 'url(#lipShadow)' }, this.root);
      this.lip = svg('path', { d: RIM_OUTER, fill: '#120B15' }, this.lipG);
      const lipClipId = G.uid('lc');
      const lipClip = svg('clipPath', { id: lipClipId }, defs);
      this.lipClipP = svg('path', { d: RIM_OUTER }, lipClip);
      this.lipHlG = svg('g', { 'clip-path': `url(#${lipClipId})` }, this.root);
      // TEMPO (Mundwinkel-Ziehen): die drei großen Weichzeichner im Mund rechnen nur noch auf der Fläche Mund + Ziehweite
      // (vorher 220 % von Mund + 100/130 px Rahmen ≈ 37 Mio. Bildpunkte pro Bild am iPhone). Sichtbar ist nur das Innere des
      // Mundes (Ausschnitt), der Rand ist so gewählt, dass auch beim stärksten Ziehen nichts anders aussieht.
      const tight = (sd) => { const fl = svg('filter', { id: G.uid('tf'), filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1, height: 1 }, defs); svg('feGaussianBlur', { stdDeviation: sd }, fl); return fl; };
      this.tfHl = tight(4); this.tfThroat = tight(15); this.tfRing = tight(3); // = G.blur(8) / G.blur(30) / G.blur(6)
      this.lipHlB = svg('g', { filter: `url(#${this.tfHl.id})` }, this.lipHlG);
      this.lipHl = svg('path', { d: 'M-400,-400 h1400 v1400 h-1400 Z ' + RIM_OUTER, fill: '#FFFFFF', opacity: 0.14, 'fill-rule': 'evenodd' }, this.lipHlB);

      // Mundöffnung = Innenkante des Mundrands (= Pencil „Haut-Maske"); verformt sich beim Zupfen mit
      const outerId = G.uid('mo');
      const outerClip = svg('clipPath', { id: outerId }, defs); this.outerClipId = outerId;
      this.outerClipP = svg('path', { d: RIM_OUTER }, outerClip);
      const clipId = G.uid('mclip');
      const clip = svg('clipPath', { id: clipId }, defs);
      this.clipPath = svg('path', {}, clip);
      this.outerG = svg('g', { 'clip-path': `url(#${outerId})` }, this.root);
      this.clipG = svg('g', { 'clip-path': `url(#${clipId})` }, this.outerG);
      this.throatFill = svg('path', { fill: '#8C1D2E' }, this.clipG);
      this.throatShadow = svg('path', { fill: '#000', opacity: 0.9, 'fill-rule': 'evenodd', filter: `url(#${this.tfThroat.id})` }, this.clipG);
      this.content = svg('g', {}, this.clipG);
      const c = this.content;

      // Schlund + ×11 (bewegt sich mit dem Oberkiefer)
      this.throatG = svg('g', {}, c);
      svg('circle', { cx: 171, cy: 134, r: 115, fill: '#54101B' }, this.throatG);
      this.x11 = svg('g', {}, this.throatG);
      svg('text', { x: 171, y: 132, class: 'x11', fill: '#F39A2B', opacity: 0.5, filter: G.blur(16), text: '×11' }, this.x11);
      svg('text', { x: 171, y: 132, class: 'x11', fill: '#FFB15C', text: '×11' }, this.x11);

      // Zunge (eigener Versatz: kommt hinter den Unterzähnen hoch)
      this.tongueG = svg('g', {}, c);
      this.buildTongue(this.tongueG, defs);
      if (BAKE_ON) { // Zunge als Bild (Optik gleich, spart 5 Weichzeichner pro Bild)
        const parts = [...this.tongueG.children];
        const tbox = { x: -45, y: 130, w: 432, h: 215 };
        Promise.resolve().then(() => getBaked('tongue', () => bakeGroup(parts, tbox))).then((url) => {
          const img = svg('image', { href: url, x: tbox.x, y: tbox.y, width: tbox.w, height: tbox.h, preserveAspectRatio: 'none' });
          this.tongueG.insertBefore(img, this.tongueG.firstChild);
          parts.forEach((p) => { p.style.display = 'none'; });
        }).catch(() => { /* bleibt live */ });
      }

      // Oberkiefer: Zähne, Lücke, Zahnfleisch, Brücke
      this.upperJaw = svg('g', {}, c);
      this.upperTeethG = svg('g', {}, this.upperJaw);
      this.upper = UPPER.map((u, i) => new Tooth(this.upperTeethG, defs, { ...u, kind: 'upper', h: UH, index: i }));
      this.gap = this.buildGap(this.upperTeethG);
      // Pencil „Zahnspange 2.0": führende 0 ist keine Zahn-„0", sondern eine dunkle Lücke wie rechts (gespiegelt)
      this.slotGaps = UPPER.map((u, i) => this.buildSlotGap(this.upperTeethG, i));
      this.gaps = [...this.slotGaps, this.gap];   // Index = Oberzahn-Platz, Index 4 = rechte Lücke
      this.kinds = UPPER.map(() => 'tooth');
      // Riese (Pencil C4 „Oben 4"): echter Zahn an der Stelle der rechten Lücke, sonst versteckt
      this.extra = new Tooth(this.upperTeethG, defs, { x: 264.7, y: 7.9, rot: 5.8, kind: 'upper', h: UH, index: 4 });
      this.extra.hidden = true; attr(this.extra.g, { display: 'none' });
      // Zahnfleisch reicht über den Pfad hinaus (sonst sieht man im Zoom die Kante)
      svg('rect', { x: -200, y: -200, width: 742, height: 203, fill: '#7A1A2E' }, this.upperJaw);
      svg('path', { d: GUM_UP, fill: G.linGrad(defs, [['0', '#7A1A2E'], ['0.45', '#A72C44'], ['0.85', '#C9465E'], ['1', '#C9465E']], { gradientUnits: 'userSpaceOnUse', y1: 0, y2: 80 }).url }, this.upperJaw);
      svg('path', { d: GUM_UP_EDGE, stroke: '#F08A9C', 'stroke-opacity': 0.55, 'stroke-width': 2.5, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', transform: 'translate(0,-3)', filter: G.blur(2) }, this.upperJaw);
      svg('path', { d: GUM_UP_EDGE, stroke: '#3A0612', 'stroke-opacity': 0.75, 'stroke-width': 1.5, fill: 'none', 'stroke-linejoin': 'round' }, this.upperJaw);
      svg('path', { d: GUM_UP_SHADOW, stroke: '#5A1E22', 'stroke-opacity': 0.4, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', transform: 'translate(0,4)', filter: G.blur(5) }, this.upperJaw);
      // Zahnfleisch links/rechts über den Mund hinaus verlängern: im Erklär-Zoom sah man sonst die senkrechte Kante bei x = 0 / 342 (Blitzer, 20.10.)
      const gumUpExt = G.linGrad(defs, [['0', '#7A1A2E'], ['0.45', '#A72C44'], ['0.85', '#C9465E'], ['1', '#C9465E']], { gradientUnits: 'userSpaceOnUse', y1: 0, y2: 80 }).url;
      ['M0,-200 L-260,-200 L-260,17.8 L0,17.8 Z', 'M342,-200 L602,-200 L602,17.8 L342,17.8 Z'].forEach((d) => svg('path', { d, fill: gumUpExt }, this.upperJaw));
      ['M0,17.8 L-260,17.8', 'M342,17.8 L602,17.8'].forEach((d) => { svg('path', { d, stroke: '#F08A9C', 'stroke-opacity': 0.55, 'stroke-width': 2.5, fill: 'none', transform: 'translate(0,-3)', filter: G.blur(2) }, this.upperJaw); svg('path', { d, stroke: '#3A0612', 'stroke-opacity': 0.75, 'stroke-width': 1.5, fill: 'none' }, this.upperJaw); });
      this.bridgeG = svg('g', { opacity: 0 }, this.upperJaw);

      // Pfeil (Brücke F6) – zwischen den Kiefern
      this.arrowG = svg('g', { opacity: 0, filter: 'url(#arrowGlow)' }, c);
      this.arrowPath = svg('path', { fill: 'none', stroke: '#FFF4E0', 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, this.arrowG);
      this.arrowHead = svg('path', { fill: 'none', stroke: '#FFF4E0', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }, this.arrowG);

      // r2 a2 Nachbesserung A2K-13: Süßigkeiten, die auf der Zunge liegen – HINTER den unteren Zähnen und dem Zahnfleisch (Mund-Punkte)
      this.fxBack = svg('g', {}, c);
      // Unterkiefer
      this.lowerJaw = svg('g', {}, c);
      this.lowerTeethG = svg('g', {}, this.lowerJaw);
      this.lower = LOWER.map((l, i) => new Tooth(this.lowerTeethG, defs, { ...l, kind: 'lower', h: LH, index: i }));
      svg('rect', { x: -200, y: 331, width: 742, height: 250, fill: '#7A1A2E' }, this.lowerJaw);
      svg('path', { d: GUM_LOW, fill: G.linGrad(defs, [['0', '#C9465E'], ['0.35', '#C9465E'], ['0.7', '#A72C44'], ['1', '#7A1A2E']], { gradientUnits: 'userSpaceOnUse', y1: 244, y2: 334 }).url }, this.lowerJaw);
      svg('path', { d: GUM_LOW_EDGE, stroke: '#F08A9C', 'stroke-opacity': 0.55, 'stroke-width': 2.5, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', transform: 'translate(0,3)', filter: G.blur(2) }, this.lowerJaw);
      svg('path', { d: GUM_LOW_EDGE, stroke: '#3A0612', 'stroke-opacity': 0.75, 'stroke-width': 1.5, fill: 'none', 'stroke-linejoin': 'round' }, this.lowerJaw);
      svg('path', { d: GUM_LOW_SHADOW, stroke: '#5A1E22', 'stroke-opacity': 0.4, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', transform: 'translate(0,-4)', filter: G.blur(5) }, this.lowerJaw);
      const gumLowExt = G.linGrad(defs, [['0', '#C9465E'], ['0.35', '#C9465E'], ['0.7', '#A72C44'], ['1', '#7A1A2E']], { gradientUnits: 'userSpaceOnUse', y1: 244, y2: 334 }).url;
      ['M0,269.1 L-260,269.1 L-260,334 L0,334 Z', 'M342,269.1 L602,269.1 L602,334 L342,334 Z'].forEach((d) => svg('path', { d, fill: gumLowExt }, this.lowerJaw));
      ['M0,269.1 L-260,269.1', 'M342,269.1 L602,269.1'].forEach((d) => { svg('path', { d, stroke: '#F08A9C', 'stroke-opacity': 0.55, 'stroke-width': 2.5, fill: 'none', transform: 'translate(0,3)', filter: G.blur(2) }, this.lowerJaw); svg('path', { d, stroke: '#3A0612', 'stroke-opacity': 0.75, 'stroke-width': 1.5, fill: 'none' }, this.lowerJaw); });

      // Rand-Maske (dunkler Ring zwischen Außen- und Innenkante) + Innenschatten an der Öffnung
      this.ring = svg('path', { d: RIM_OUTER + ' ' + RIM_INNER, fill: '#120B15', 'fill-rule': 'evenodd' }, this.root);
      this.ringShadowG = svg('g', { filter: `url(#${this.tfRing.id})`, 'clip-path': `url(#${outerId})` }, this.root);
      this.ringShadow = svg('path', { d: RIM_INNER, fill: 'none', stroke: '#000', 'stroke-opacity': 0.6, 'stroke-width': 8 }, this.ringShadowG);

      this.buildBridge(defs);
      this.buildAge(defs);
      this.buildStrip(defs);
      this.fxIn = svg('g', {}, c); // r2 a2-boss-mampfen: Krümel und Süßigkeiten IM Mund (Mund-Punkte, verschwinden hinter dem Mundrand)
      if (BAKE_ON) this.bakeGums();
      this.activeSet = new Set();
      // Tempo: Teile, die nur update() per G.attr ändert → zuletzt geschriebene Werte merken (kein Zurücklesen pro Bild)
      [this.root, this.lip, this.lipClipP, this.outerClipP, this.ring, this.ringShadow, this.lipHl, this.clipPath, this.throatFill, this.throatShadow,
        this.tfHl, this.tfThroat, this.tfRing, this.content, this.throatG, this.upperJaw, this.lowerJaw, this.tongueG, this.arrowG, this.x11,
        this.bridgeG, this.wire, this.crossG, this.hintG, this.plus, this.cursorEl, this.arrowPath, this.arrowHead].forEach(G.own);
      this.gaps.forEach((gp) => [gp.g, gp.ring, gp.glow].forEach(G.own));
      this.brackets.forEach((b) => G.own(b.g));
      this.shapeK = null; // zuletzt gezeichnetes Lippen-Rechteck (siehe LIP_EPS)
    }

    // Steht der Mund ein paar Bilder lang still (gleiche Form), werden seine weichen Schatten als Bild gebacken
    // (darunter: Lippe mit Schlagschatten, Lippen-Glanz, Rachen + Rachen-Schatten · darüber: Rand + Rand-Schatten).
    // Sobald er sich bewegt (Öffnen, Zupfen), wird wieder live gezeichnet. Optik bleibt gleich.
    // Zahnfleisch (Fläche, Lichtkante, Fuge, Schatten, Verlängerung) je Kiefer als ein Bild – 4-fach (auch im Zoom scharf genug)
    bakeGums() {
      const jobs = [[this.upperJaw, { x: -90, y: -130, w: 522, h: 200 }], [this.lowerJaw, { x: -90, y: 230, w: 522, h: 200 }]];
      jobs.forEach(([jaw, box], ji) => {
        const parts = [...jaw.children].filter((n) => (n.tagName === 'path' || n.tagName === 'rect') && n !== this.cursorEl);
        Promise.resolve().then(() => getBaked(ji ? 'gum-low' : 'gum-up', () => bakeRender((() => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); parts.forEach((n) => g.appendChild(n.cloneNode(true))); return g; })(), box, 4))).then((url) => {
          const img = svg('image', { href: url, x: box.x, y: box.y, width: box.w, height: box.h, preserveAspectRatio: 'none' });
          jaw.insertBefore(img, parts[0]);
          parts.forEach((n) => { n.style.display = 'none'; n.dataset.baked = '1'; });
        }).catch(() => { /* bleibt live */ });
      });
    }

    restBake(L, active, picked) {
      if (!BAKE_ON) return;
      const B = this.rb || (this.rb = { key: null, still: 0, busy: false, shown: false, last: -1e9, urls: [], bakedL: null });
      // Gebackenes Bild passt, solange nicht gezupft wird und sich der Mund nur wenig streckt (Sprechen, Atmen):
      // dann wird es einfach auf die aktuelle Form gestreckt – die Form ist ja nur das gestreckte Pencil-Original.
      if (B.bakedL && !active && !B.fail) {
        const kx = L.w / B.bakedL.w, ky = L.h / B.bakedL.h;
        if (picked || (Math.abs(kx - 1) < 0.1 && Math.abs(ky - 1) < 0.15)) {
          const tf = `translate(${f(L.x)},${f(L.y)}) scale(${f(kx)},${f(ky)}) translate(${f(-B.bakedL.x)},${f(-B.bakedL.y)})`;
          this.rbImgs.forEach((im) => attr(im, { transform: tf }));
          if (!B.shown) this.rbShow(true);
          return;
        }
      }
      if (G.bakedSet && !active && !B.fail) { // fertige Mund-Bilder: SOFORT (auch beim Auf-/Zugehen) das ähnlichste nehmen
        let e = null, best = 1e9;
        // d12 Spiegel-Farben: mit this.tint zählt nur ein schon umgefärbtes Rachen-Bild als fertig (das Umfärben wird dabei angestoßen)
        const T = this.tint, dir = G.bakedSet.dir, okU = (u) => (T ? T.ready(dir + u) : G.bakedReady(dir + u));
        (G.bakedSet.mouths || []).forEach((x) => { const a = Math.abs(Math.log(L.w / x.L.w)), b = Math.abs(Math.log(L.h / x.L.h)); if (a < 0.095 && b < 0.14 && a + b < best && (okU(x.under) & G.bakedReady(dir + x.over))) { best = a + b; e = x; } }); // nur geladene
        if (e) { this.rbUse(e.box, T ? T.get(dir + e.under) : dir + e.under, dir + e.over, e.L); return this.restBake(L, active, true); } // r2: true = eben gewählt → sicher zeigen (sonst Endlos-Schleife, wenn die Höhe 15,0–15,03 % abweicht)
      }
      if (B.shown) { this.rbShow(false); B.still = 0; } // live-Teile wurden während des Bildes nicht nachgeführt → erst ein paar Bilder live, dann backen
      if (active || B.fail || G.bakedSet) return; // mit Vorab-Satz wird nie live gebacken
      // Werkzeug (?bakeexport=1): auch in Bewegung backen, sobald keine schon gebackene Form nahe genug ist
      // (so entstehen die Zwischenformen fürs Auf-/Zugehen); sonst erst, wenn die Form ein paar Bilder stillsteht
      const LR = this.lipR, key = [LR.x, LR.y, LR.w, LR.h].map((v) => Math.round(v * 2)).join(',');
      B.still = key === B.key ? B.still + 1 : 0; B.key = key;
      const covered = G.bakeExport && (G.bakeExport.mouths.concat(B.pending || [])).some((x) => Math.abs(Math.log(L.w / x.L.w)) < 0.07 && Math.abs(Math.log(L.h / x.L.h)) < 0.1);
      if (B.busy || (G.bakeExport ? covered : B.still < 6 || performance.now() - B.last < 300)) return;
      B.busy = true; B.last = performance.now();
      const m = 60, box = { x: L.x - m, y: L.y - m, w: L.w + 2 * m, h: L.h + 2 * m }, Lb = { ...L };
      B.pending = [{ L: Lb }];
      // Werkzeug: Uhr anhalten, solange gebacken wird – sonst springt die Animation über die Zwischenformen hinweg
      const hold = !!G.bakeExport && !G.paused; if (hold) G.paused = true;
      // unten: nur Rachen + Rachen-Schatten aus dem Mund-Inneren (Zähne/Zunge bleiben live)
      const sc = G.bakeExportMotion ? 2 : 3; // Zwischenformen (nur in Bewegung sichtbar): 2-fach reicht, spart Ladezeit
      const under = bakeGroup([this.lipG, this.lipHlG, this.outerG], box, (g) => { const cg = g.lastChild.firstElementChild; [...cg.children].slice(2).forEach((n) => n.remove()); }, sc);
      const over = bakeGroup([this.ring, this.ringShadowG], box, null, sc);
      Promise.all([under, over]).then(([u1, u2]) => {
        B.busy = false; if (hold && G.bakeExportRun) G.paused = false;
        if (G.bakeExport) G.bakeExport.mouths.push({ L: Lb, box, under: u1, over: u2 });
        this.rbUse(box, u1, u2, Lb, true);
      }).catch(() => { B.busy = false; B.fail = true; if (hold && G.bakeExportRun) G.paused = false; });
    }
    rbUse(box, u1, u2, Lb, own) {
      const B = this.rb;
      {
        if (!this.rbImgs) {
          this.rbImgs = [svg('image', { preserveAspectRatio: 'none' }), svg('image', { preserveAspectRatio: 'none' })].map(G.own);
          this.root.insertBefore(this.rbImgs[0], this.lipG);
          this.root.insertBefore(this.rbImgs[1], this.ringShadowG.nextSibling);
          this.rbImgs.forEach((im) => { im.style.display = 'none'; });
        }
        if (!G.bakeExport) B.urls.forEach((u) => URL.revokeObjectURL(u));
        B.urls = own ? [u1, u2] : [];
        this.rbImgs.forEach((im, k) => attr(im, { href: k ? u2 : u1, x: box.x, y: box.y, width: box.w, height: box.h }));
        B.bakedL = Lb; // ab dem nächsten Bild wird es gezeigt (passend gestreckt)
      }
    }
    // ---------- Mundwinkel ZIEHEN: weiche Schatten als Schatten-Bänder (31.10.) ----------
    // Beim Ziehen verformt sich der Mund in jedem Bild. Weichzeichner mussten dafür jedes Bild neu gerechnet werden
    // (erst SVG-Filter, dann CSS-Filter auf eigenen HTML-Ebenen: am iPhone zusammen ~12 Mio. Bildpunkte pro Bild → starkes Ruckeln).
    // Jetzt ersetzt beim Ziehen je Schatten ein Stapel halbtransparenter Konturlinien (gleiche Form, nach außen breiter) den
    // Weichzeichner: nachgebildeter Gauß-Verlauf mit denselben Werten (Versatz, Unschärfe, Deckkraft), ganz ohne Filter.
    // Alle Linien zeigen per <use> auf zwei Randpfade → pro Bild werden nur diese (+ 2 Flächen) neu gesetzt.
    //   Lippe: Außenschatten y −3, σ 3, 60 % · Lippen-Glanz: weiß 14 %, y −5, σ 4 (im Mundrand)
    //   Rachen-Schatten: schwarz 90 %, y +14, σ 15 (im Mund) · Rand-Schatten: Linie 8, 60 %, σ 3 (im Mundrand)
    // Ohne Ziehen: alles wie immer (SVG-Filter bzw. fertige Bilder).
    // WICHTIG (iPhone-Messung ?zieh=1, 31.10.): Die Weichzeichner-Teile beim Ziehen nur unsichtbar zu schalten (visibility) reicht
    // NICHT – Safari rechnet ihre Filter trotzdem jedes Bild neu (8 fps; ohne Filter 49). Darum beim Ziehen wirklich aus:
    // Filter-Attribut weg + display none (Attribut, damit rbShow mit style.display nicht dazwischenfunkt).
    pullView(p) {
      const live = [this.lipG, this.lipHlB, this.throatShadow, this.ringShadowG];
      if (!this.liveF) this.liveF = live.map((n) => n.getAttribute('filter'));
      if (!p) {
        if (this.pv && this.pv.on) {
          this.pv.on = false; this.pullLayers(false); this.pv.groups.forEach((g) => attr(g, { display: 'none' }));
          live.forEach((n, k) => { n.setAttribute('filter', this.liveF[k]); if (k) n.removeAttribute('display'); });
        }
        return;
      }
      if (!this.pv) {
        const defs = this.defs, oId = G.uid('po'), iId = G.uid('pi');
        const pOuter = svg('path', { id: oId }, defs), pInner = svg('path', { id: iId }, defs);
        // Konturlinien-Stapel: Verlauf T(d) über Halbbreiten W
        const stack = (parent, href, W, T, col) => { const al = bandAlphas(T, W); W.forEach((w, k) => svg('use', { href: '#' + href, fill: 'none', stroke: col, 'stroke-width': f(2 * w), 'stroke-opacity': f(al[k]), 'stroke-linejoin': 'round' }, parent)); return al; };
        const inset = (a, s) => (d) => a * Phi(-d / s); // Kante eines weichgezeichneten Bereichs: halbe Deckkraft an der Kante
        // Fläche außerhalb der (verschobenen) Kante: echter Verlauf geht dort von a/2 bis a → im Mittel ~0,65 a
        const hardOp = (a, al) => { const rest = al.reduce((r, x) => r * (1 - x), 1); return clamp(1 - (1 - 0.65 * a) / rest, 0, 1); };
        // Lippe: Außenschatten (unter der Lippe)
        const lipB = svg('g', { transform: 'translate(0,-3)', display: 'none' });
        this.root.insertBefore(lipB, this.lipG);
        stack(lipB, oId, bandSteps(3, 6), inset(0.6, 3), '#000');
        // Lippen-Glanz (im Mundrand, wie lipHlG)
        const hlB = svg('g', { transform: 'translate(0,-5)', display: 'none' }, this.lipHlG);
        const hlHard = svg('path', { fill: '#FFFFFF', 'fill-rule': 'evenodd' }, hlB);
        attr(hlHard, { 'fill-opacity': f(hardOp(0.14, stack(hlB, oId, bandSteps(4, 6), inset(0.14, 4), '#FFFFFF'))) });
        // Rachen-Schatten (im Mund, direkt über der Rachen-Fläche)
        const thB = svg('g', { transform: 'translate(0,14)', display: 'none' });
        this.clipG.insertBefore(thB, this.throatShadow.nextSibling);
        const thHard = svg('path', { fill: '#000', 'fill-rule': 'evenodd' }, thB);
        attr(thHard, { 'fill-opacity': f(hardOp(0.9, stack(thB, iId, bandSteps(15, 14), inset(0.9, 15), '#000'))) });
        // Rand-Schatten: weichgezeichnete Linie (Breite 8) → Verlauf um die Linienmitte (Halbbreiten 4 ± bis 2,6 σ)
        const rsB = svg('g', { 'clip-path': `url(#${this.outerClipId})`, display: 'none' });
        this.ringShadowG.after(rsB);
        stack(rsB, iId, Array.from({ length: 8 }, (_, k) => 11.8 - k * 1.6), (d) => 0.6 * (Phi((4 - d) / 3) - Phi((-4 - d) / 3)), '#000');
        this.pv = { on: false, pOuter, pInner, hlHard, thHard, groups: [lipB, hlB, thB, rsB] };
      }
      const V = this.pv;
      if (!V.on) { V.on = true; V.groups.forEach((g) => attr(g, { display: 'inline' })); live.forEach((n, k) => { n.removeAttribute('filter'); if (k) n.setAttribute('display', 'none'); }); }
      attr(V.pOuter, { d: p.outer }); attr(V.pInner, { d: p.inner });
      attr(V.hlHard, { d: p.hlD }); attr(V.thHard, { d: p.thD });
      this.pullLayers(true, p.inner);
    }
    // ---------- Zieh-Ebenen (31.10., iPhone-Messung ZIEH-TEST 2) ----------
    // Auch ohne Filter kostete das Ziehen ~20 ms pro Bild: Ändert sich der Mundausschnitt, zeichnet Safari ALLES im Mund neu
    // (Zähne ~5 ms, Bänder ~5, Lippe ~3, Rachen ~3 …). Darum liegt der Mund beim Ziehen auf fünf eigenen Ebenen direkt über #faceSvg:
    //   U Lippen-Außenschatten · Rd feste rote Rachen-Fläche · T Rachen-Schatten · C Mundinneres (Zähne, Zunge, Zahnfleisch, ×11) ·
    //   R Rand + Rand-Schatten (Lippe + Lippen-Glanz liegen beim Ziehen ganz verdeckt darunter → weggelassen, v163)
    // Rd, T und C schneidet ein CSS-Ausschnitt (clip-path) auf die Mundöffnung zu – das macht die Grafikkarte. Rd und C ändern sich beim Ziehen
    // nicht und wird deshalb nicht neu gezeichnet. Gleiche Reihenfolge, gleiche Koordinaten (Ebenen wie #faceSvg 390 × 844, gleiche
    // CSS-Verschiebung G.faceCss). Nur wenn das Gesicht in #faceSvg liegt (nicht im Karussell); nach dem Ziehen alles zurück an seinen Platz.
    pullLayers(on, inner) {
      const faceSvg = document.getElementById('faceSvg'), V = this.pv;
      if (!on || this.root.ownerSVGElement !== faceSvg) {
        if (!V.lay) return;
        V.lay = false;
        V.moved.forEach(([n, mk]) => mk.replaceWith(n)); V.moved = [];
        this.outerG.setAttribute('clip-path', V.clipAttr[0]); this.clipG.setAttribute('clip-path', V.clipAttr[1]);
        [this.lipG, this.lipHlG, this.throatFill].forEach((n) => n.removeAttribute('display'));
        V.layers.forEach((l) => { l.style.display = 'none'; });
        return;
      }
      if (!V.layers) {
        const NS = 'http://www.w3.org/2000/svg';
        V.layers = [0, 1, 2, 3, 4].map(() => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'pullLayer'); s.setAttribute('viewBox', '0 0 390 844'); s.setAttribute('width', '390'); s.setAttribute('height', '844'); s.setAttribute('aria-hidden', 'true'); return s; });
        // feste rote Rachen-Fläche (statt der jedes Bild neu geformten throatFill – der Ausschnitt macht die Form)
        svg('rect', { x: -200, y: -200, width: 800, height: 1300, fill: this.tint ? this.tint.col('#8C1D2E', 'mouth') : '#8C1D2E' }, V.layers[1]); // d12: Spiegel-Farbe
        faceSvg.after(...V.layers);
        V.moved = [];
      }
      const [U, Rd, T, C, R] = V.layers;
      if (!V.lay) {
        V.lay = true;
        // Platzhalter merken, dann umziehen (Reihenfolge innerhalb jeder Ebene wie im Mund)
        const move = (n, to) => { const mk = document.createComment('pv'); n.before(mk); V.moved.push([n, mk]); to.appendChild(n); };
        move(V.groups[0], U);              // Außenschatten der Lippe
        move(V.groups[2], T);              // Rachen-Schatten
        move(this.content, C);
        [this.ring, this.ringShadowG, V.groups[3]].forEach((n) => move(n, R));
        // Lippe + Lippen-Glanz liegen beim Ziehen ganz unter Rand und Mundinnerem (Vergleich hidecmp.js: max 9/255 an Kanten)
        // → weglassen; Rachen-Fläche ersetzt die feste Fläche in Rd
        [this.lipG, this.lipHlG, this.throatFill].forEach((n) => n.setAttribute('display', 'none'));
        V.clipAttr = [this.outerG.getAttribute('clip-path'), this.clipG.getAttribute('clip-path')];
        this.outerG.removeAttribute('clip-path'); this.clipG.removeAttribute('clip-path');
        V.layers.forEach((l) => { l.style.display = 'block'; });
        V.css = null; V.clip = null;
      }
      const fc = G.faceCss || '';
      if (V.css !== fc) { V.css = fc; V.layers.forEach((l) => { l.style.transform = fc; }); }
      const cp = `path('${inner}')`;
      if (V.clip !== cp) { V.clip = cp; [Rd, T, C].forEach((l) => { l.style.clipPath = cp; l.style.webkitClipPath = cp; }); }
    }
    // d12 Spiegel-Farben (js/mirror.js): t = { col(hex, teil) → hex, ready(url) → umgefärbtes Rachen-Bild fertig?, get(url) → seine Adresse }
    // oder null = normale Farben. Danach wählt der Mund sein Rachen-Bild neu (bis ein umgefärbtes fertig ist, zeichnet er kurz live).
    setTint(t) {
      this.tint = t || null;
      const B = this.rb;
      if (B) { if (B.shown) this.rbShow(false); B.bakedL = null; B.key = null; B.still = 0; }
      const r = this.pv && this.pv.layers && this.pv.layers[1].firstChild;
      if (r) r.setAttribute('fill', this.tint ? this.tint.col('#8C1D2E', 'mouth') : '#8C1D2E');
      this.shapeK = null; // Form im nächsten Bild neu schreiben
    }
    rbShow(on) {
      const B = this.rb; B.shown = on;
      [this.lipG, this.lipHlG, this.throatFill, this.throatShadow, this.ring, this.ringShadowG].forEach((n) => { n.style.display = on ? 'none' : ''; });
      (this.rbImgs || []).forEach((im) => { im.style.display = on ? '' : 'none'; });
    }

    buildTongue(g, defs) {
      // Zungen-Frame (21,150), Pfad bei (-28.3, 22) mit 356 × 137 (viewBox 300 × 150)
      const tf = `translate(${f(21 - 28.33)},172) scale(${f(356 / 300)},${f(137 / 150)})`;
      const shadow = svg('path', { d: TONGUE, transform: tf + ' translate(0,-4)', fill: '#2A040B', opacity: 0.8, filter: G.blur(12) }, g);
      const body = svg('g', { transform: tf }, g);
      const id = G.uid('tg');
      const cp = svg('clipPath', { id }, defs);
      svg('path', { d: TONGUE }, cp);
      svg('path', { d: TONGUE, fill: G.linGrad(defs, [['0', '#FF9480'], ['0.45', '#F2604E'], ['1', '#C9392E']]).url }, body);
      svg('path', { d: TONGUE, fill: G.linGrad(defs, [['0', '#7A1414', 0.4], ['0.18', '#7A1414', 0], ['0.82', '#7A1414', 0], ['1', '#7A1414', 0.4]], { x1: 0, y1: 0, x2: 1, y2: 0 }).url }, body);
      const ig = svg('g', { 'clip-path': `url(#${id})` }, body);
      svg('path', { d: `M-50,-50 h400 v300 h-400 Z ` + TONGUE, 'fill-rule': 'evenodd', fill: '#FFFFFF', opacity: 0.4, transform: 'translate(0,4)', filter: G.blur(5) }, ig);
      svg('path', { d: TONGUE, fill: 'none', stroke: '#B33A3A', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' }, body);
      svg('path', { d: 'M54 36c12-14 72-14 84 0', stroke: '#FFFFFF', 'stroke-opacity': 0.35, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round', filter: G.blur(3) }, body);
      svg('path', { d: 'M162 36c12-14 72-14 84 0', stroke: '#FFFFFF', 'stroke-opacity': 0.35, 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round', filter: G.blur(3) }, body);
      svg('path', { d: 'M150 38c-1 22 1 46 0 74', stroke: '#A8302C', 'stroke-opacity': 0.55, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round', filter: G.blur(3) }, body);
      return shadow;
    }

    buildGap(parent) {
      const g = svg('g', { transform: `translate(${GAP.x},${GAP.y}) rotate(${-GAP.rot})` }, parent);
      const d = G.rrect(0, 0, GAP.w, GAP.h, [10, 10, 22, 22]);
      const dark = [svg('path', { d, fill: '#000', 'fill-opacity': 0.35, stroke: '#FFFFFF', 'stroke-opacity': 0.14, 'stroke-width': 1.5 }, g),
        svg('text', { class: 'tooth-digit', x: 28, y: 34, fill: '#FFFFFF', 'fill-opacity': 0.16, text: '0' }, g)];
      const goldG = this.buildGoldGap(g, d);
      const glow = svg('path', { d, fill: 'none', 'stroke-width': 7, stroke: 'none', opacity: 0, filter: G.blur(18) }, g); // r2: weiß ohne Leuchten
      const ring = svg('path', { d, fill: 'none', 'stroke-width': 3.5, stroke: SOFT, opacity: 0 }, g);
      return { g, ring, glow, dark, goldG, ringA: 0, ring_on: false, alpha: 1, alphaT: 1, x: GAP.x, y: GAP.y, rot: GAP.rot, h: GAP.h,
        center() { const a = (-GAP.rot * Math.PI) / 180; return { x: GAP.x + 28 * Math.cos(a) - 30 * Math.sin(a), y: GAP.y + 28 * Math.sin(a) + 30 * Math.cos(a) }; } };
    }

    // Lücke an Oberzahn-Platz i (gleiche Optik wie die rechte Lücke, Drehung wie der Zahn dort)
    buildSlotGap(parent, i) {
      const u = UPPER[i], a = (-u.rot * Math.PI) / 180;
      const cx = u.x + 28 * Math.cos(a) - 46 * Math.sin(a), cy = 45.8;
      const g = svg('g', { transform: `translate(${f(cx)},${f(cy)}) rotate(${f(-u.rot)}) translate(-28,-30)`, display: 'none' }, parent);
      const d = G.rrect(0, 0, GAP.w, GAP.h, [10, 10, 22, 22]);
      const dark = [svg('path', { d, fill: '#000', 'fill-opacity': 0.35, stroke: '#FFFFFF', 'stroke-opacity': 0.14, 'stroke-width': 1.5 }, g),
        svg('text', { class: 'tooth-digit', x: 28, y: 34, fill: '#FFFFFF', 'fill-opacity': 0.16, text: '0' }, g)];
      const goldG = this.buildGoldGap(g, d);
      const glow = svg('path', { d, fill: 'none', 'stroke-width': 7, stroke: 'none', opacity: 0, filter: G.blur(18) }, g); // r2: weiß ohne Leuchten
      const ring = svg('path', { d, fill: 'none', 'stroke-width': 3.5, stroke: SOFT, opacity: 0 }, g);
      return { g, ring, glow, dark, goldG, ringA: 0, ring_on: false, alpha: 1, alphaT: 1, slot: i, center: () => ({ x: cx, y: cy }) };
    }
    // Goldzahn (nach dem Diplom, Agim 1.11.): die „0“-Lücken links/rechts werden zu Goldzähnen – Farben wie der bisherige
    // Goldzahn-Überzug (Tooth.goldEl) auf der gesunden Zahnfarbe, Glanz, „0“ dunkel wie die anderen Ziffern. Form = Lücke,
    // damit Leuchten/Ring beim Aufgabe-Zeigen genau passen. Optik nach Board k9hWJ, Sternenstaub nach PZsiI (setGoldGaps sparkle).
    buildGoldGap(g, d) {
      const defs = this.defs;
      const gg = svg('g', { display: 'none' }, g);
      // Board k9hWJ „Goldzahn“: metallischer Verlauf (oben dunkel → Mitte hell → unten Gold), Rand #6B4006, warmes Leuchten #FFD15C
      svg('path', { d, fill: '#FFD15C', 'fill-opacity': 0.8, filter: G.blur(11) }, gg);
      svg('path', { d, fill: this._goldTooth || (this._goldTooth = G.linGrad(defs, [['0', '#4A2A02'], ['0.28', '#9A600A'], ['0.46', '#E0A21C'], ['0.62', '#FFF3BF'], ['0.76', '#F2B62E'], ['1', '#B9760E']]).url), stroke: '#6B4006', 'stroke-width': 1.5 }, gg);
      const id = G.uid('gclip'), cp = svg('clipPath', { id }, defs); svg('path', { d }, cp);
      const inner = svg('g', { 'clip-path': `url(#${id})` }, gg);
      // Innenschatten wie im Board: weiß oben rechts, rötlich unten
      svg('path', { d: `M-40,-40 h140 v140 h-140 Z ${d}`, 'fill-rule': 'evenodd', fill: '#FFFFFF', 'fill-opacity': 0.8, transform: 'translate(3,-3)', filter: G.blur(3) }, inner);
      svg('path', { d: `M-40,-40 h140 v140 h-140 Z ${d}`, 'fill-rule': 'evenodd', fill: '#7A2A2A', 'fill-opacity': 0.5, transform: 'translate(0,21)', filter: G.blur(7) }, inner);
      svg('ellipse', { cx: 16.5, cy: 40, rx: 7.5, ry: 4, fill: '#FFFFFF', 'fill-opacity': 0.95, transform: 'rotate(-15 16.5 40)', filter: G.blur(1) }, gg);
      // Sternenstaub (Board PZsiI „Glanzstreifen“, nur mit dem Zahnfee-Geschenk): Schein, schräger Lichtstreifen, 4 Sternchen
      const sp = svg('g', { 'clip-path': `url(#${id})`, display: 'none' }, gg);
      const k = GAP.h / 92; // Board-Zahn ist 92 hoch, die Lücke 60
      svg('ellipse', { cx: 23.2, cy: 48.6 * k, rx: 55.3, ry: 72.9 * k, fill: (this._goldSheen || (this._goldSheen = G.radGrad(defs, [['0', '#FFD84D', 0.35], ['1', '#FFD84D', 0]]))).url }, sp);
      const streak = svg('g', {}, sp);
      const sx = 56 / 65.01, sy = (92 / 97.19) * k;
      svg('path', { d: 'M27.3,0 L45.5,0 L19.5,97.2 L1.3,97.2 Z', transform: `scale(${f(sx)},${f(sy)})`, fill: (this._goldStreak || (this._goldStreak = G.linGrad(defs, [['0', '#FFFFFF', 0], ['0.5', '#FFFFFF', 0.7], ['1', '#FFFFFF', 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }))).url }, streak);
      svg('path', { d: 'M53.3,0 L58.5,0 L32.5,97.2 L27.3,97.2 Z', transform: `scale(${f(sx)},${f(sy)})`, fill: '#FFFFFF', 'fill-opacity': 0.25 }, streak);
      const STAR = 'M12 0c1 8 4 11 12 12-8 1-11 4-12 12-1-8-4-11-12-12 8-1 11-4 12-12z';
      [[7, 10, 13], [36, 22, 10], [40, 60, 9], [7, 64, 8]].forEach(([x, y, w]) => {
        const t = `translate(${x},${f(y * k)}) scale(${f(w / 24)})`;
        svg('path', { d: STAR, transform: t, fill: '#FFE58A', 'fill-opacity': 0.8, filter: G.blur(3) }, sp);
        svg('path', { d: STAR, transform: t, fill: '#FFFFFF' }, sp);
      });
      gg._sparkle = sp; gg._streak = streak;
      svg('text', { class: 'tooth-digit', x: 28, y: 34, fill: '#4A2A02', text: '0' }, gg);
      return gg;
    }
    // sparkle = Sternenstaub-Glanz (Zahnfee-Geschenk, Board Z9wKA): Lichtstreifen fährt alle 3 s einmal über das Gold
    setGoldGaps(on, sparkle = false) {
      this.gaps.forEach((gp) => { attr(gp.goldG, { display: on ? 'inline' : 'none' }); attr(gp.goldG._sparkle, { display: on && sparkle ? 'inline' : 'none' }); gp.dark.forEach((e) => attr(e, { display: on ? 'none' : 'inline' })); });
      this._sparkleOn = on && sparkle;
      if (this._sparkleOn && !this._sparkleTick) {
        this._sparkleTick = G.onTick(() => {
          if (!this._sparkleOn) { this._sparkleTick(); this._sparkleTick = null; return; }
          const u = (G.now % 3000) / 800, x = u >= 1 ? 0 : u < 0.5 ? 140 * u : -70 + 140 * (u - 0.5);
          const tf = `translate(${f(x)},0)`;
          if (tf !== this._sparkleTf) { this._sparkleTf = tf; this.gaps.forEach((gp) => attr(gp.goldG._streak, { transform: tf })); }
        });
      }
    }
    clearForms() { [...this.upper, ...this.lower, this.extra].forEach((t) => t.setForm(null)); }
    // Welche Oberzahn-Plätze sind Zahn / Lücke / leer ('tooth' | 'gap' | 'none')
    setUpperKinds(kinds) {
      this.kinds = kinds.slice();
      const ex = kinds[4] === 'tooth';
      this.extra.hidden = !ex; attr(this.extra.g, { display: ex ? 'inline' : 'none' }); attr(this.gap.g, { display: ex ? 'none' : 'inline' });
      this.upper.forEach((t, i) => { t.hidden = kinds[i] !== 'tooth'; attr(t.g, { display: t.hidden ? 'none' : 'inline' }); });
      this.slotGaps.forEach((gp, i) => { attr(gp.g, { display: kinds[i] === 'gap' ? 'inline' : 'none' }); gp.ring_on = false; });
    }
    // Mitte (lokal) eines Oberzahn-Platzes 0–4 (4 = rechte Lücke)
    slotCenter(i) {
      if (i >= UPPER.length) return this.kinds[4] === 'tooth' ? this.extra.center() : this.gap.center();
      return this.kinds[i] === 'tooth' ? this.upper[i].center() : this.slotGaps[i].center();
    }

    // ---------- Zahnspange 2.0 (Pencil „Zahnspange 2.0 · Brücke für alle Welten") ----------
    // Brackets nur an den Zähnen, die mitrechnen · Schild unter jedem verwandelten Zahn (orange = was passiert, weiß = neue Zahl)
    // · Punkte: 5er-Stern, Minus, Übertrag · Pfeil zum Ziel-Zahn, „nur die letzte Ziffer" bei zweistelliger Summe
    buildBridge(defs) {
      const g = this.bridgeG;
      const metal = (this.metal = G.linGrad(defs, [['0', '#F2F4F7'], ['0.6', '#9AA1AC'], ['1', '#5E6470']]));
      this.wireMetal = G.linGrad(defs, [['0', '#F2F4F7'], ['1', '#8A919C']], { x1: 0, y1: 0, x2: 0, y2: 1 });
      this.wire = svg('path', { fill: 'none', stroke: this.wireMetal.url, 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#metalShadow)' }, g);
      this.crossG = svg('g', {}, this.content); // W7: Kreuz-Drähte zu den Mal-Kugeln (liegen über der Zunge)
      this.brackets = [0, 1].map(() => {
        const b = svg('g', {}, g);
        svg('rect', { x: -10, y: -5.5, width: 20, height: 11, rx: 3, fill: metal.url, stroke: '#FFFFFF', 'stroke-opacity': 0.4, 'stroke-width': 0.8, filter: 'url(#metalShadow)' }, b);
        svg('rect', { x: -6, y: -3.2, width: 12, height: 1.6, rx: 0.8, fill: '#FFFFFF', opacity: 0.75 }, b);
        return { g: b, s: 0, a: 1, x: 0, y: 0, fly: null, on: true };
      });
      this.plus = svg('g', { opacity: 0 }, g);
      this.plusDisc = svg('circle', { r: 13, fill: '#FFFFFF' }, this.plus); // r2: weiß mit dunklem Plus
      this.plusIcon = svg('path', { d: 'M-5.5,0 H5.5 M0,-5.5 V5.5', stroke: '#1E1430', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, this.plus);
      this.signsG = svg('g', {}, g);          // Schilder + Punkte unter den Zähnen
      this.hintG = svg('g', { opacity: 0 }, this.content); // „nur die letzte Ziffer" auf dem Pfeil
      this.bridge = { wire: 0, plus: 0, arrow: 0, alpha: 0, arrowPulse: 1, signs: 0, hint: 0 };
      this.signEls = [];
      // Mal-Kugeln (W7 Zwei-Finger): orange Kugeln im Rachen auf Höhe der Zunge
      this.ballsG = svg('g', { display: 'none' }, this.content);
      this.ballEls = [[14 + 19, 176 + 19], [342 - 14 - 19, 176 + 19]].map(([x, y]) => {
        const b = svg('g', { transform: `translate(${x},${y})` }, this.ballsG);
        svg('circle', { r: 19, fill: '#F39A2B', opacity: 0.55, filter: G.blur(12) }, b);
        svg('circle', { r: 19, fill: '#F39A2B' }, b);
        svg('ellipse', { cx: -6, cy: -8, rx: 6, ry: 3.5, fill: '#FFFFFF', opacity: 0.35, transform: 'rotate(-30 -6 -8)' }, b);
        const t = svg('text', { x: 0, y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': 20, fill: '#3A2006' }, b);
        return { g: b, t, x, y };
      });
      // Übertrag-Münzen am Zahn (groß, oben rechts am kaputten Unterzahn) – liegen im Unterkiefer
      this.coinG = svg('g', {}, this.lowerJaw);
      // Kopf-Modus: Eingabe-Strich unter dem nächsten Zahn (Pencil C3 „Eingabe-Strich", 30 × 4, türkis)
      this.cursorJ = -1;
      this.cursorEl = svg('rect', { x: -15, y: -2, width: 30, height: 4, rx: 2, fill: '#FFFFFF', opacity: 0 }, this.lowerJaw);
      this.coins = this.lower.map(() => ({ el: null, v: 0, k: 0, kv: 0 }));
    }
    // goldene/rote Münze (Stern, Übertrag, Minus) als SVG-Gruppe
    coin(parent, kind, text, r) {
      const g = svg('g', {}, parent);
      if (kind === 'minus') svg('circle', { r, fill: '#FF9C9C', stroke: '#FFD6D6', 'stroke-width': 1.5 }, g);
      else svg('circle', { r, fill: this.goldGrad().url, stroke: '#FFF4C2', 'stroke-width': 1.5 }, g);
      svg('text', { x: 0, y: 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': r > 12 ? 11 : 10, fill: kind === 'minus' ? '#5A0E14' : '#5A3A00', text }, g);
      return g;
    }
    goldGrad() { return this._gold || (this._gold = G.radGrad(this.defs, [['0', '#FFE58A'], ['1', '#F3B630']], { cx: 0.4, cy: 0.35, r: 0.7 })); }
    // T07: ruhige Lehr-Ansicht umschalten – Plus der Spange weiß (dunkles Plus, ohne Leuchten), Lücken-Rahmen weiß ohne Leuchten
    applyCalm(on) {
      CALM = on;
      // r2 i1-system: Plus und Lücken sind jetzt immer weiß (auch außerhalb der Lehr-Ansicht)
      if (this.plusDisc) attr(this.plusDisc, { fill: '#FFFFFF', filter: 'none' });
      if (this.plusIcon) attr(this.plusIcon, { stroke: '#1E1430' });
      (this.gaps || []).forEach((gp) => { attr(gp.ring, { stroke: SOFT }); attr(gp.glow, { stroke: 'none' }); });
      if (this.extra && this.extra.ring !== undefined) this.extra.drawnK = null;
    }
    // zweiteiliges Schild: [Verwandlung | Wert]
    sign(parent, ops, val, gold) {
      const g = svg('g', {}, parent);
      const opTxt = ops.map((o) => (o === 'odd' ? 'odd' : o)).join('  '), valTxt = String(val);
      const wL = Math.max(22, 6.6 * opTxt.length + 14), wR = Math.max(26, 9.5 * valTxt.length + 16), W = wL + wR, H = 24;
      const id = G.uid('sg'), cp = svg('clipPath', { id }, this.defs);
      svg('rect', { x: -W / 2, y: 0, width: W, height: H, rx: 12 }, cp);
      svg('rect', { x: -W / 2, y: 0, width: W, height: H, rx: 12, fill: TEAL, opacity: 0, filter: G.blur(8) }, g); // r2: kein türkises Leuchten mehr // T07: in der Lehr-Ansicht ohne türkises Leuchten
      svg('rect', { x: -W / 2, y: 2, width: W, height: H, rx: 12, fill: '#000', opacity: 0.45, filter: G.blur(4) }, g);
      const inner = svg('g', { 'clip-path': `url(#${id})` }, g);
      svg('rect', { x: -W / 2, y: 0, width: wL, height: H, fill: gold ? '#F3B630' : '#F39A2B' }, inner);
      svg('rect', { x: -W / 2 + wL, y: 0, width: wR, height: H, fill: gold ? '#FFE58A' : '#FFF8EC' }, inner);
      svg('rect', { x: -W / 2, y: 0, width: W, height: H, rx: 12, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2 }, g);
      svg('text', { x: -W / 2 + wL / 2, y: H / 2 + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': 11, fill: '#3A2006', text: opTxt }, g);
      svg('text', { x: -W / 2 + wL + wR / 2, y: H / 2 + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': 15, fill: '#2B1F2E', text: valTxt }, g);
      return { g, w: W };
    }
    // Mal-Kugeln setzen (W7) – [] = aus
    setBalls(balls) {
      this.balls = balls || [];
      attr(this.ballsG, { display: this.balls.length ? 'inline' : 'none' });
      this.ballEls.forEach((b, i) => { b.t.textContent = this.balls[i] != null ? this.balls[i] : ''; });
    }
    // Übertrag-Münze am Unterzahn j (v = 0: weg). from = Unterzahn, von dem sie „herüberspringt"
    setCoin(j, v, from) {
      const c = this.coins[j];
      if (!c) return;
      if (c.el) { c.el.remove(); c.el = null; }
      c.v = v; c.k = 0; c.kv = 0; c.from = from;
      if (v > 0) { c.el = this.coin(this.coinG, 'gold', '+' + v, 15); c.t0 = G.now; }
    }
    clearCoins() { this.coins.forEach((c, j) => this.setCoin(j, 0)); }

    // Spange für Ergebnis-Zahn i nach Rezept (rules.js): { anchors:[{i, ops, val, star, minus, gold, ball}], plus, times, knob, cross, carryIn, twoDigit }
    setRecipe(i, rz) {
      this.recipe = rz;
      const A = (rz && rz.anchors) || [];
      const pos = (k) => { const c = this.slotCenter(k); const isGap = k >= UPPER.length ? this.kinds[4] !== 'tooth' : this.kinds[k] !== 'tooth'; return { x: c.x, y: isGap ? 70 : 82 + (k >= UPPER.length ? 14 : 0) }; };
      // Brackets (1 oder 2)
      this.brackets.forEach((b, n) => {
        const a = A[n];
        b.on = !!a;
        if (a) { const p = pos(a.i); b.x = p.x; b.y = p.y; }
      });
      const two = A.length >= 2;
      if (A.length) {
        const p0 = pos(A[0].i), p1 = two ? pos(A[A.length - 1].i) : p0;
        this.pairX = (p0.x + p1.x) / 2; this.pairY = (p0.y + p1.y) / 2;
        attr(this.wire, { d: two ? `M${f(p0.x)},${f(p0.y)} L${f(p1.x)},${f(p1.y)}` : '' });
      } else { const c = this.lower[i].center(); this.pairX = c.x; this.pairY = 82; attr(this.wire, { d: '' }); }
      this.plusOn = two;
      attr(this.plusIcon, { d: rz && rz.times ? 'M-4.5,-4.5 L4.5,4.5 M4.5,-4.5 L-4.5,4.5' : 'M-5.5,0 H5.5 M0,-5.5 V5.5' });
      // Schilder + Punkte unter den Zähnen
      this.signsG.innerHTML = ''; this.signEls = []; this.signX = {};
      this.crossG.innerHTML = '';
      let lowest = A.length ? Math.max(...A.map((a) => pos(a.i).y)) + 6 : 96;
      const col = (x, y0, items, d) => { // senkrechte Spalte: Schild, dann Punkte-Reihe
        let y = y0;
        items.forEach((it) => {
          if (it.sign) { const s = this.sign(this.signsG, it.sign.ops, it.sign.val, it.sign.gold); this.signEls.push({ g: s.g, x, y, d }); y += 28; }
          if (it.dots && it.dots.length) {
            const n = it.dots.length, sp = 28;
            it.dots.forEach((dt, k) => { const g = this.coin(this.signsG, dt.kind, dt.text, 13); this.signEls.push({ g, x: x + (k - (n - 1) / 2) * sp, y: y + 13, d: d + 0.08 * k }); });
            y += 30;
          }
        });
        lowest = Math.max(lowest, y);
      };
      if (rz && rz.knob) { // W8: ein Schild „×2 │ 56" mittig unter dem ×-Knopf
        col(this.pairX, this.pairY + 16, [{ sign: { ops: rz.knob.ops, val: rz.knob.val } }], 0.15);
      } else {
        // Schild-Breiten vorab schätzen und bei Überlappung nach außen schieben
        const wOf = (a) => (a.ops && a.ops.length ? Math.max(22, 6.6 * a.ops.join('  ').length + 14) + Math.max(26, 9.5 * String(a.gold ? '+' + a.val : a.val).length + 16) : 0);
        const xs = A.map((a) => pos(a.i).x);
        if (A.length === 2 && wOf(A[0]) && wOf(A[1])) {
          const need = (wOf(A[0]) + wOf(A[1])) / 2 + 6, have = xs[1] - xs[0];
          if (have < need) { xs[0] -= (need - have) / 2; xs[1] += (need - have) / 2; }
        }
        A.forEach((a, n) => {
          const p = { x: xs[n], y: pos(a.i).y }, items = [], dots = [];
          if (a.ops && a.ops.length) items.push({ sign: { ops: a.ops, val: a.gold ? '+' + a.val : a.val, gold: a.gold } });
          if (a.star) dots.push({ kind: 'gold', text: '+5' });
          if (a.minus) dots.push({ kind: 'minus', text: '−' + a.minus });
          if (!two && rz.carryIn) dots.push({ kind: 'gold', text: '+' + rz.carryIn });
          if (dots.length) items.push({ dots });
          col(p.x, p.y + 10, items, 0.15 + n * 0.12);
          (this.signX = this.signX || {})[a.i] = p.x;
        });
      }
      // kleiner Übertrag-Punkt unter dem Plus (bzw. neben dem W8-Schild)
      if (rz && rz.carryIn && (two || !A.length)) {
        const g = this.coin(this.signsG, 'gold', '+' + rz.carryIn, 11);
        const y = rz.knob ? this.pairY + 28 : Math.max(lowest + 4, this.pairY + 36);
        this.signEls.push({ g, x: rz.knob ? this.pairX + 52 : this.pairX, y, d: 0.4 });
        lowest = Math.max(lowest, y + 12);
      }
      // W7: Kreuz-Drähte vom Schild zur Kugel
      if (this.balls && this.balls.length) {
        A.forEach((a) => {
          if (a.ball == null) return;
          const p = { x: (this.signX && this.signX[a.i]) || pos(a.i).x, y: pos(a.i).y }, bl = this.ballEls[a.ball];
          const sx = p.x, sy = p.y + 34;
          this.crossG.appendChild(svg('path', { d: `M${f(sx)},${f(sy)} Q${f((sx + bl.x) / 2)},${f(Math.min(sy, bl.y) - 30)} ${f(bl.x)},${f(bl.y - 19)}`, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2.5, opacity: 0.85, 'stroke-linecap': 'round', class: 'cross' }));
        });
      }
      // Pfeil: von unter der Spange bis kurz ÜBER den Ziel-Zahn (mit Abstand – nicht hinter und nicht auf den Zahn, Wunsch Agim 20.10.)
      const ARROW_GAP = 16; // Abstand Pfeilspitze → Zahn-Oberkante (inkl. Leucht-Rand)
      const px = this.pairX, tc = this.lower[i].center(), tx = tc.x, ty = tc.y - this.lower[i].h / 2 - ARROW_GAP;
      const sy = Math.min(lowest + 6, ty - 40);
      this.arrowFrom = { x: px, y: sy };
      const straight = Math.abs(tx - px) < 14;
      attr(this.arrowPath, { d: straight ? `M${f(px)},${f(sy)} L${f(tx)},${f(ty)}` : `M${f(px)},${f(sy)} Q${f(px + (tx - px) * 0.1)},${f((sy + ty) / 2 + 10)} ${f(tx)},${f(ty)}`, 'stroke-width': 4 });
      // Spitze zeigt in die Richtung, aus der der Pfeil ankommt (sonst wirkt sie bei schrägen Pfeilen wie ein Haken)
      const cx = straight ? px : px + (tx - px) * 0.1, cy = straight ? sy : (sy + ty) / 2 + 10;
      const dl = Math.hypot(tx - cx, ty - cy) || 1, ux = (tx - cx) / dl, uy = (ty - cy) / dl;
      const hb = (s) => `${f(tx - ux * 11 + s * -uy * 9)},${f(ty - uy * 11 + s * ux * 9)}`;
      attr(this.arrowHead, { d: `M${hb(1)} L${f(tx)},${f(ty)} L${hb(-1)}`, 'stroke-width': 4 });
      // „nur die letzte Ziffer" auf dem Pfeil
      this.hintG.innerHTML = '';
      if (rz && rz.twoDigit) {
        // Board jFqWd „Einer-Hinweis“: Innenabstand 4/10, Lucide corner-left-down 13 #FFD15C, Abstand 5, Text 12/900 #FFF4E0
        const label = window.I18N ? I18N.t('only the last digit') : 'only the last digit';
        const mc = this._hintMc || (this._hintMc = document.createElement('canvas').getContext('2d')); mc.font = '900 12px Nunito';
        const w = Math.round(10 + 13 + 5 + mc.measureText(label).width + 10), hy = (sy + ty) / 2 + 4;
        // Schild bleibt im Mund und weicht den Mal-Kugeln (W7) aus
        const hx = clamp((px + tx) / 2, this.balls && this.balls.length ? 42 + w / 2 + 4 : w / 2 + 4, this.balls && this.balls.length ? 342 - 42 - w / 2 - 4 : 342 - w / 2 - 4);
        const h = svg('g', { transform: `translate(${f(hx)},${f(hy)})` }, this.hintG);
        svg('rect', { x: -w / 2, y: -12, width: w, height: 24, rx: 10, fill: '#2B1F2E', 'fill-opacity': 0.9, stroke: '#FFD15C', 'stroke-width': 1.5 }, h);
        svg('path', { d: 'm14 15-5 5-5-5 M20 4h-7a4 4 0 0 0-4 4v12', fill: 'none', stroke: '#FFD15C', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `translate(${f(-w / 2 + 10)},-6.5) scale(${f(13 / 24)})` }, h);
        svg('text', { x: f(-w / 2 + 28), y: 0.5, 'text-anchor': 'start', 'dominant-baseline': 'central', 'font-family': 'Nunito', 'font-weight': 900, 'font-size': 12, fill: '#FFF4E0', text: label }, h);
      }
    }
    // Erklär-Zoom (Pencil „Z-B Verwandeln"): Schild „9− ×2 +5 │ 3 → 17" unter jedem verwandelten Zahn; d = Reihenfolge
    zoomSigns(rz) {
      this.signsG.innerHTML = ''; this.signEls = []; this.crossG.innerHTML = ''; this.hintG.innerHTML = '';
      const A = (rz && rz.anchors) || [];
      if (rz && rz.knob) {
        const a = A[0], b = A[1];
        const s = this.sign(this.signsG, ['×2'], `${a.val * b.val} → ${rz.knob.val}`);
        this.signEls.push({ g: s.g, x: this.pairX - 12, y: this.pairY + 18, d: 0, n: 0 });
        return;
      }
      let n = 0;
      A.forEach((a) => {
        const ops = (a.ops || []).filter((o) => o !== 'odd').slice();
        if (a.gold) ops.push('odd');
        if (a.star) ops.push('+5');
        if (a.minus) ops.push('−' + a.minus);
        if (!ops.length) return;
        const c = this.slotCenter(a.i), y = a.i >= UPPER.length || this.kinds[a.i] !== 'tooth' ? 70 : 82;
        const nv = a.gold ? 5 : a.val + (a.star || 0) - (a.minus || 0);
        const s = this.sign(this.signsG, ops, `${a.d} → ${nv}`, a.gold);
        this.signEls.push({ g: s.g, x: c.x, y: y + 12, d: n, n: n });
        a._n = n; n++;
      });
    }
    // alte Schnittstelle (Onboarding-Tutorial): einfache ×11-Spange über Zahn i und rechten Nachbarn
    setBridgePair(i) {
      const L = UPPER.length, Z = (k) => (k >= L ? 0 : +(this.upper[k].digit || 0));
      this.setRecipe(i, { anchors: [{ i, ops: [], val: Z(i) }, { i: i + 1, ops: [], val: Z(i + 1) }], plus: true, carryIn: 0, twoDigit: Z(i) + Z(i + 1) >= 10 });
    }

    // ---------- Alter = Zähne (Onboarding O8a–O8e) ----------
    // Benutzt den ECHTEN Spiel-Mund (Rachen, Zunge, Kiefer, Zahn-Komponente) – nur die Zähne sitzen auf den
    // gewölbten Zahnbögen aus dem Baukasten (Pencil „Kurze und lange Aufgaben", RU 1183 / RL 732), und das
    // Zahnfleisch wird wie dort aus den Zahnplätzen gebaut (gleiche Verläufe, Lichtkante, Fuge wie im Spiel).
    // Pro Jahr ploppt ein SAUBERER Zahn heraus: oben 6 Plätze von links, ab 7 unten von der Mitte aus.
    // Ab 13 Jahren: oben und unten je die Hälfte in einer Reihe, der Mund wird zum Wisch-Fenster.
    buildAge(defs) {
      const A = (this.ageS = { on: false, shown: false, upN: 0, lowN: 0, many: false, relayout: false, scroll: 0, scrollV: 0, drag: false, free: false, manual: false, up: [], low: [], sp: 60, spL: 58, w: 56 }); // Board uuaci/kMlqB: Zähne 56 breit, oben 60 Abstand, unten 58
      A.defs = defs;
      A.upG = svg('g', { display: 'none' }); A.upGum = svg('g', { display: 'none' });
      this.upperJaw.insertBefore(A.upG, this.upperTeethG.nextSibling); this.upperJaw.insertBefore(A.upGum, this.bridgeG);
      A.lowG = svg('g', { display: 'none' }); this.lowerJaw.insertBefore(A.lowG, this.lowerTeethG.nextSibling); A.lowGum = svg('g', { display: 'none' }, this.lowerJaw);
      const gumUpFill = G.linGrad(defs, [['0', '#7A1A2E'], ['0.45', '#A72C44'], ['0.85', '#C9465E'], ['1', '#C9465E']], { gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: -40, y2: 60 });
      const gumLowFill = G.linGrad(defs, [['0', '#C9465E'], ['0.35', '#C9465E'], ['0.7', '#A72C44'], ['1', '#7A1A2E']], { gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: 230, y2: 360 });
      const mkGum = (g, fill) => ({
        fill: svg('path', { fill }, g),
        hi: mkHi(g), // Lichtkante ohne Weichzeichner (Filter kostete am iPhone bei jedem Bild viel Zeit)
        line: svg('path', { fill: 'none', stroke: '#3A0612', 'stroke-opacity': 0.75, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g),
      });
      A.gumU = mkGum(A.upGum, gumUpFill.url); A.gumL = mkGum(A.lowGum, gumLowFill.url);
      // Zahnplätze erst bei Bedarf (bei 99 Jahren sind es 50 + 49)
      A.mk = (kind) => {
        const arr = kind === 'upper' ? A.up : A.low, i = arr.length;
        const w = svg('g', { display: 'none' }, kind === 'upper' ? A.upG : A.lowG);
        const pop = svg('g', {}, w); // Plopp-Skalierung aus dem Zahnfleisch heraus
        const t = new Tooth(pop, defs, { x: 0, y: 0, rot: 0, kind, h: kind === 'upper' ? 92 : 96, index: i });
        t.setLayers([]); t.setDigit(null); t.ring = null; // sauber: kein Belag, keine Ziffer
        const img = svg('image', { display: 'none', preserveAspectRatio: 'none' }, pop); // fertiges Bild (bakeCleanTooth), sobald es da ist
        const s = { w, pop, t, img, k: 0, kv: 0, on: false, dx: 0, dxv: 0, lastOff: null, M: null };
        arr.push(s);
        return s;
      };
      for (let i = 0; i < 6; i++) { A.mk('upper'); A.mk('lower'); }
    }
    setAgeTeeth(up, low, many = false) {
      const A = this.ageS;
      while (A.up.length < up) A.mk('upper');
      while (A.low.length < low) A.mk('lower');
      const setN = (arr, n) => arr.forEach((s, i) => {
        const on = i < n;
        if (on && !s.on) { s.on = true; s.k = many ? 0 : s.k; s.kv = many ? 9 : 0; s.t0 = G.now; s.g0 = s.g || 0; } // Pop-Scale 0 → 1.1 → 1 (Wisch-Reihen)
        if (!on && s.on) { s.on = false; s.t0 = G.now; s.g0 = s.g || 0; }
      });
      setN(A.up, up); setN(A.low, low);
      A.upN = up; A.lowN = low;
      if (many !== A.many) { A.many = many; A.relayout = true; [...A.up, ...A.low].forEach((q) => { q.vis = undefined; q.key = null; q.off = null; }); A.gumKey = null; } // Umsortieren: Zähne gleiten an ihre neuen Plätze
      A.manual = false; A.free = false; // Regler bewegt → Fenster zeigt wieder die neuesten Zähne
    }
    // größte Wisch-Position: so weit, dass der letzte Zahn rechts im Mund steht (oben 5 Plätze)
    ageScrollMax() { const A = this.ageS; return A.many ? Math.max(0, A.upN - 5) : 0; }
    // Spiel-Zähne/-Zahnfleisch aus- bzw. wieder einblenden (nur Stil, die App-Werte bleiben unberührt)
    ageShow(on) {
      const A = this.ageS;
      if (A.shown === on) return;
      A.shown = on;
      const own = [A.upG, A.upGum, A.lowG, A.lowGum];
      [...this.upperJaw.children].forEach((n) => { if (n !== this.bridgeG && !own.includes(n) && !(n.dataset && n.dataset.baked)) n.style.display = on ? 'none' : ''; });
      [...this.lowerJaw.children].forEach((n) => { if (n !== this.coinG && n !== this.cursorEl && !own.includes(n) && !(n.dataset && n.dataset.baked)) n.style.display = on ? 'none' : ''; });
      own.forEach((n) => attr(n, { display: on ? 'inline' : 'none' }));
    }
    drawAge(dt) {
      const A = this.ageS;
      this.ageShow(A.on);
      if (!A.on) return;
      // Zahnplätze nach und nach im Voraus bauen (je Bild 1 oben + 1 unten bis 50 + 49), damit beim schnellen Ziehen
      // des Alter-Reglers nicht viele Zähne auf einmal gebaut werden müssen (Hänger)
      if (A.many && A.up.length < 50) A.mk('upper'); // erst ab 10 Zähnen (Wisch-Reihen) nach und nach vorbauen
      if (A.many && A.low.length < 49) A.mk('lower');
      if (!A.bk) { A.bk = {}; if (BAKE_ON) ['upper', 'lower'].forEach((k) => bakeCleanTooth(k, k === 'upper' ? 92 : 96, A.defs).then((b) => { A.bk[k] = b; }).catch(() => { /* bleibt live gezeichnet */ })); }
      if (!A.many) { this.drawAgeRows(dt); return; }
      const RU = 1183, RL = 615, Y0U = -1, Y0L = 252.5, SP = A.sp, SPL = A.spL, W = A.w; // Bögen wie im Spiel-Mund (oben 2,9°, unten 5,4° je Zahn)
      const LOW_ORDER = [1, 2, 0, 3]; // Board 9: oben 5 Plätze, unten 4 – erst die beiden mittleren, dann links und rechts

      // Wisch-Fenster: Finger bewegt direkt, danach Schwung mit Gummiband; ohne Wischen folgt es den neuesten Zähnen
      const maxS = this.ageScrollMax(), st = Math.min(dt, 40);
      if (A.drag) { /* Finger hält das Fenster */ }
      else if (A.free) {
        A.scroll += (A.scrollV * st) / 1000; A.scrollV *= Math.exp(-st / 325);
        const edge = A.scroll < 0 ? 0 : A.scroll > maxS ? maxS : null;
        if (edge != null) { const sp = { v: A.scroll, vel: A.scrollV }; G.springStep(sp, edge, dt, 16, 1); A.scroll = sp.v; A.scrollV = sp.vel; }
        if (Math.abs(A.scrollV) < 0.08 && (edge == null || Math.abs(A.scroll - edge) < 0.003)) { A.free = false; A.scrollV = 0; A.scroll = G.clamp(A.scroll, 0, maxS); }
      } else {
        const target = A.manual ? G.clamp(A.scroll, 0, maxS) : maxS;
        const sp = { v: A.scroll, vel: A.scrollV }; G.springStep(sp, target, dt, 9, 0.9); A.scroll = sp.v; A.scrollV = sp.vel;
      }

      // Platz eines Zahns auf dem Bogen (wie im Baukasten: Seiten höher, Zähne fächern auf)
      const placeSlot = (s, sOff, R, y0) => {
        const th = sOff / R, xc = 171 + R * Math.sin(th), yt = y0 - R * (1 - Math.cos(th)), deg = (-th * 180) / Math.PI, k = W / 56;
        s.M = new DOMMatrix().translateSelf(xc, yt).rotateSelf(deg).translateSelf(-W / 2, 0).scaleSelf(k, 1);
        attr(s.w, { transform: `translate(${f(xc)},${f(yt)}) rotate(${f(deg)}) translate(${f(-W / 2)},0) scale(${f(k)},1)` });
      };
      const offOf = (i, upper) => (upper ? (i - (A.many ? A.scroll : 0) - 2) * SP : ((A.many ? i - A.scroll : LOW_ORDER[i] != null ? LOW_ORDER[i] : i) - 1.5) * SPL);
      const step = (s) => { const sp = { v: s.k, vel: s.kv }; G.springStep(sp, s.on ? 1 : 0, dt, 20, 0.45); s.k = Math.max(0, sp.v); s.kv = sp.vel; };
      const row = (arr, upper) => {
        const vis = [];
        arr.forEach((s, i) => {
          step(s);
          let off = offOf(i, upper);
          if (A.relayout) { s.dx = s.lastOff == null ? 0 : s.lastOff - off; s.dxv = 0; }
          const sp = { v: s.dx, vel: s.dxv }; G.springStep(sp, 0, dt, 14, 0.9); s.dx = sp.v; s.dxv = sp.vel;
          off += s.dx; s.lastOff = off;
          const show = s.k > 0.01 && Math.abs(off) < 200;
          attr(s.w, { display: show ? 'inline' : 'none' });
          if (!show) return;
          placeSlot(s, off, upper ? RU : RL, upper ? Y0U : Y0L);
          const k = Math.min(1.15, s.k), oy = upper ? 0 : 66; // oben wächst der Zahn aus dem Zahnfleisch nach unten, unten nach oben
          attr(s.pop, { transform: `translate(28,${oy}) scale(${f(k)}) translate(-28,${-oy})` });
          const bk = A.bk[upper ? 'upper' : 'lower'];
          if (bk && !s.baked) { s.baked = true; attr(s.img, { href: bk.url, x: bk.box.x, y: bk.box.y, width: bk.box.w, height: bk.box.h, display: 'inline' }); attr(s.t.g, { display: 'none' }); }
          if (!s.baked) { s.t.alphaT = 1; s.t.update(dt); } // als Bild: nichts mehr zu zeichnen
          if (s.k > 0.05) vis.push(s);
        });
        return vis;
      };
      const visU = row(A.up, true), visL = row(A.low, false);
      A.relayout = false;

      // Zahnfleisch (Board 9a/9/9b): über jedem Zahn ein Bogen mit weicher Spitze dazwischen, auf leeren Plätzen ein glatter,
      // gewölbter Rand (Board 9a „nur gewölbtes Zahnfleisch, oben und unten“) – entlang derselben Bögen wie die Zähne
      const virt = (vis, upper) => {
        const R0 = upper ? RU : RL, y0 = upper ? Y0U : Y0L, sp = upper ? SP : SPL, out = vis.map((v) => ({ M: v.M }));
        for (let k = -6; k <= 6; k++) {
          const o = (k + (upper ? 0 : 0.5)) * sp;
          if (vis.some((v) => Math.abs(v.lastOff - o) < sp * 0.6)) continue;
          const th = o / R0, xc = 171 + R0 * Math.sin(th), yt = y0 - R0 * (1 - Math.cos(th));
          out.push({ M: new DOMMatrix().translateSelf(xc, yt).rotateSelf((-th * 180) / Math.PI).translateSelf(-W / 2, 0), virt: true });
        }
        return out;
      };
      const gu = this.slotGum(virt(visU, true), true, Y0U, Y0L), gl = this.slotGum(virt(visL, false), false, Y0U, Y0L);
      attr(A.gumU.fill, { d: gu.fill }); setHi(A.gumU.hi, gu.e, -3); attr(A.gumU.line, { d: gu.e });
      attr(A.gumL.fill, { d: gl.fill }); setHi(A.gumL.hi, gl.e, 3); attr(A.gumL.line, { d: gl.e });
    }

    // Board gW9vS F (Alter 0–9): Zähne im Zweierpack (1+2 oben, 3+4 unten, 5+6 oben, 7+8 unten), jede Reihe mittig, Abstand 62.
    // Ein neuer Zahn kommt rechts an die Reihe: sein Zahnbett wölbt sich aus der glatten Zahnfleisch-Kante, er wächst in Breite und
    // Höhe heraus, die Nachbarn rücken weich zur Seite, am Ende federt er 3 px nach (0,32 s). „−“ läuft rückwärts (letzter Zahn geht).
    drawAgeRows(dt) {
      const A = this.ageS, R = AGE_ROWS;
      const grow = (s) => { // 0 → 1 in R.ms (zeitbasiert, rückwärts bei „−“)
        const e = Math.min(1, (G.now - (s.t0 || 0)) / R.ms), g0 = s.g0 || 0;
        s.g = s.on ? g0 + (1 - g0) * e : g0 * (1 - e);
        return s.g;
      };
      const row = (arr, upper) => {
        const n = arr.filter((s) => s.on).length, Rr = upper ? R.ru : R.rl, y0 = upper ? R.y0u : R.y0l;
        let k = 0, out = [], moving = false;
        arr.forEach((s) => {
          const g = grow(s);
          const target = s.on ? (k++ - (n - 1) / 2) * R.sp : s.off != null ? s.off : ((n - 1) / 2 + 1) * R.sp;
          if (s.off == null) { s.off = target; s.slide = null; } // erster Auftritt: gleich am Platz
          if (!s.slide || s.slide.to !== target) s.slide = { from: s.off, to: target, t0: G.now }; // Nachbarn rücken nach Board-Kurve (0,32 s)
          const prev = s.off, sl = s.slide;
          s.off = sl.from + (sl.to - sl.from) * keysAt(R.N, G.now - sl.t0);
          const show = g > 0.005;
          if (show !== s.vis) { s.vis = show; attr(s.w, { display: show ? 'inline' : 'none' }); }
          if (!show) return;
          const th = s.off / Rr, xc = 171 + Rr * Math.sin(th), yt = y0 - Rr * (1 - Math.cos(th)), deg = (-th * 180) / Math.PI;
          s.M = new DOMMatrix().translateSelf(xc, yt).rotateSelf(deg).translateSelf(-A.w / 2, 0);
          // Wachsen: Breite und Höhe aus dem Zahnfleisch heraus nach den Board-Bildern; danach federt er 3 px nach (Board W5)
          const tm = g * R.ms, since = G.now - (s.t0 || 0);
          const over = s.on && g >= 1 && since < R.ms + R.overMs ? Math.sin(((since - R.ms) / R.overMs) * Math.PI) * R.over / 96 : 0;
          const sx = Math.max(0.03, keysAt(R.W, tm)), sy = Math.max(0.03, keysAt(R.H, tm) + over), oy = upper ? 0 : 66;
          const key = `${f(xc)},${f(yt)},${f(deg)},${f(sx)},${f(sy)}`;
          if (key !== s.key) { s.key = key; moving = true;
            attr(s.w, { transform: `translate(${f(xc)},${f(yt)}) rotate(${f(deg)}) translate(${f(-A.w / 2)},0)` });
            attr(s.pop, { transform: `translate(28,${oy}) scale(${f(sx)},${f(sy)}) translate(-28,${-oy})` });
          }
          const bk = A.bk[upper ? 'upper' : 'lower'];
          if (bk && !s.baked) { s.baked = true; attr(s.img, { href: bk.url, x: bk.box.x, y: bk.box.y, width: bk.box.w, height: bk.box.h, display: 'inline' }); attr(s.t.g, { display: 'none' }); }
          if (!s.baked && ((s.tN = (s.tN || 0) + 1) < 40 || s.tN % 30 === 0)) { s.t.alphaT = 1; s.t.update(dt); } // live nur bis das Bild fertig ist
          out.push({ M: s.M, g: Math.min(1, keysAt(R.W, tm)), lastOff: s.off });
          if (Math.abs(prev - s.off) > 0.01 || (g > 0 && g < 1)) moving = true;
        });
        return { out, moving, Rr, y0 };
      };
      const U = row(A.up, true), Lw = row(A.low, false);
      if (!U.moving && !Lw.moving && A.gumKey === A.upN + ',' + A.lowN) return; // nichts bewegt sich → Zahnfleisch nicht neu bauen
      A.gumKey = U.moving || Lw.moving ? null : A.upN + ',' + A.lowN;
      // glatte Plätze links und rechts der Reihe (Zahnfleisch läuft über die ganze Breite)
      const virt = (r) => {
        const out = r.out.slice();
        for (let k = -7; k <= 7; k++) {
          const o = k * R.sp + (r.out.length % 2 ? 0 : R.sp / 2);
          if (r.out.some((v) => Math.abs(v.lastOff - o) < R.sp * 0.75)) continue;
          const th = o / r.Rr, xc = 171 + r.Rr * Math.sin(th), yt = r.y0 - r.Rr * (1 - Math.cos(th));
          out.push({ M: new DOMMatrix().translateSelf(xc, yt).rotateSelf((-th * 180) / Math.PI).translateSelf(-A.w / 2, 0), virt: true });
        }
        return out;
      };
      const gu = this.slotGum(virt(U), true, R.y0u, R.y0l, R.yU, R.yL, R.flat), gl = this.slotGum(virt(Lw), false, R.y0u, R.y0l, R.yU, R.yL, R.flat);
      attr(A.gumU.fill, { d: gu.fill }); setHi(A.gumU.hi, gu.e, -3); attr(A.gumU.line, { d: gu.e });
      attr(A.gumL.fill, { d: gl.fill }); setHi(A.gumL.hi, gl.e, 3); attr(A.gumL.line, { d: gl.e });
    }

    // Zahnfleisch aus Zahnplätzen (wie im Baukasten): Bogen über jedem Zahn, weiche Spitze dazwischen. yU/yL = Höhe der Kante am Zahn
    slotGum(slots, upper, Y0U, Y0L, yU = 30, yL = 58, flat = 13) { // flat: glatte Stellen so viel ins Zahnfleisch zurückversetzt
      // Lichtkante/Fuge nur so breit wie der Mund (sichtbar −10…352) + Rand: die Lichtkante hat einen Weichzeichner, der sonst
      // bei jedem Bild über 1200 Punkte Breite neu gerechnet wurde (Ruckeln beim Alter-Regler). Die Fläche (ohne Filter) bleibt groß.
      const XL = -40, XR = 382;
      if (!slots.length) { const y = upper ? Y0U + (flat === 13 ? 30 : yU - flat) : Y0L + (flat === 13 ? 58 : yL + flat); /* Standard wie bisher */ const e = `M${XL},${y} L${XR},${y}`; return { e, fill: upper ? `M-400,-400 L800,-400 L800,${y} L-400,${y} Z` : `M-400,800 L800,800 L800,${y} L-400,${y} Z` }; }
      const pts = slots.map((s) => {
        const P = (x, y) => s.M.transformPoint({ x, y });
        if (s.virt) { const y = upper ? yU - flat : yL + flat; return { R: P(56, y), L: P(0, y), virt: true }; } // leerer Platz: glatter Bogen
        const g = s.g == null ? 1 : Math.min(1, s.g / 0.6), hw = 28 * Math.max(0.12, g); // Zahnbett wölbt sich mit dem wachsenden Zahn (Board W2–W4)
        const e0 = upper ? lerpN(yU - flat, yU, g) : lerpN(yL + flat, yL, g), cc = upper ? lerpN(yU - flat, yU - 17, g) : lerpN(yL + flat, yL + 17, g);
        return { R: P(28 + hw, e0), c1: P(28 + hw - 1, cc), c2: P(28 - hw + 1, cc), L: P(28 - hw, e0) };
      }).sort((a, b) => b.R.x - a.R.x); // von rechts nach links
      let e = '';
      pts.forEach((p, i) => {
        if (i === 0) e += `M${f(Math.max(p.R.x + 20, XR))},${f(p.R.y)} L${f(p.R.x)},${f(p.R.y)}`;
        else if (p.virt || pts[i - 1].virt) e += ` L${f(p.R.x)},${f(p.R.y)}`;
        else { const q = pts[i - 1].L, mx = (q.x + p.R.x) / 2, my = (q.y + p.R.y) / 2 + (upper ? 8 : -8); e += ` Q${f(mx)},${f(my)} ${f(p.R.x)},${f(p.R.y)}`; }
        e += p.virt ? ` L${f(p.L.x)},${f(p.L.y)}` : ` C${f(p.c1.x)},${f(p.c1.y)} ${f(p.c2.x)},${f(p.c2.y)} ${f(p.L.x)},${f(p.L.y)}`;
      });
      const last = pts[pts.length - 1].L;
      e += ` L${f(Math.min(last.x - 20, XL))},${f(last.y)}`;
      return { e, fill: upper ? `M${f(last.x - 400)},-400 L${f(pts[0].R.x + 400)},-400 ` + e.replace(/^M/, 'L') + ' Z' : `M${f(last.x - 400)},800 L${f(pts[0].R.x + 400)},800 ` + e.replace(/^M/, 'L') + ' Z' };
    }

    // ---------- Boss-Bogen (Pencil D0 K10–K13): das ganze Riese-Gebiss auf dem Zahnbogen, wischbar wie beim Alter ----------
    // Die Fenster-Zähne (4 oben + Extra, 4 unten) bleiben die Spiel-Zähne (Rand, Brücke, Eingabe); jede andere Stelle bekommt
    // einen eigenen Zahn auf demselben Bogen. pos = welche Stelle gerade am linken Fenster-Platz steht; sie gleitet weich zum
    // aktiven Fenster (w), lässt sich mit dem Finger wischen (Schwung + Gummiband) und mit den Pfeilen um 3 Zähne schieben.
    // Bögen aus den Spiel-Plätzen: oben 2,9° je Zahn (Radius 1178, Mitte Platz 2), unten 5,4° je Zahn (Radius 609, Mitte 1,5).
    buildStrip(defs) {
      const S = (this.strip = { on: false, shown: false, w: 0, pos: 0, vel: 0, drag: false, free: false, hold: null, holdUntil: 0, max: 0, up: [], low: [], U: [], R: [] });
      S.upG = svg('g', { display: 'none' }); this.upperTeethG.insertBefore(S.upG, this.upperTeethG.firstChild);
      S.lowG = svg('g', { display: 'none' }); this.lowerTeethG.insertBefore(S.lowG, this.lowerTeethG.firstChild);
      S.gumUpG = svg('g', { display: 'none' }); this.upperJaw.insertBefore(S.gumUpG, this.bridgeG);
      S.gumLowG = svg('g', { display: 'none' }); this.lowerJaw.insertBefore(S.gumLowG, this.coinG);
      const mkGum = (g, fill) => ({
        fill: svg('path', { fill }, g),
        hi: mkHi(g), // Lichtkante ohne Weichzeichner (Filter kostete am iPhone bei jedem Bild viel Zeit)
        line: svg('path', { fill: 'none', stroke: '#3A0612', 'stroke-opacity': 0.75, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g),
      });
      S.gumU = mkGum(S.gumUpG, G.linGrad(defs, [['0', '#7A1A2E'], ['0.45', '#A72C44'], ['0.85', '#C9465E'], ['1', '#C9465E']], { gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: -40, y2: 60 }).url);
      S.gumL = mkGum(S.gumLowG, G.linGrad(defs, [['0', '#C9465E'], ['0.35', '#C9465E'], ['0.7', '#A72C44'], ['1', '#7A1A2E']], { gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: 230, y2: 360 }).url);
      // ein Zahn je Stelle (Index = Stelle im Riese-Gebiss), erst bei Bedarf gebaut
      S.tooth = (kind, m) => {
        const arr = kind === 'upper' ? S.up : S.low;
        if (!arr[m]) { const t = new Tooth(kind === 'upper' ? S.upG : S.lowG, defs, { x: 0, y: 0, rot: 0, kind, h: kind === 'upper' ? UH : LH, index: 10 + m }); t.setLayers([]); arr[m] = t; }
        return arr[m];
      };
      this.helpK = 1;
    }
    // Zahn auf den Bogen setzen: u = Platz im Fenster (0 … 4 oben, 0 … 3 unten), auch dazwischen und außerhalb
    placeArc(t, u, upper) {
      // Board gW9vS G: lange Zahlen in Geführt/Allein/Kopf – gerade Reihen ohne Neigung, 56 breit, Abstand 60 (Boss bleibt auf dem Bogen)
      if (this.strip && this.strip.straight) { t.x = 171 + STRIP_DX + (u - (upper ? 2 : 1.5)) * STRIP_SP - 28; t.y = upper ? -1.6 : 250.7; t.rot = 0; return; }
      const th = ((u - (upper ? 2 : 1.5)) * (upper ? 2.9 : 5.4) * Math.PI) / 180, R = upper ? 1178 : 609, y0 = upper ? -1.6 : 250.7;
      const xc = 171 + R * Math.sin(th), yt = y0 - R * (1 - Math.cos(th));
      t.x = xc - 28 * Math.cos(th); t.y = yt + 28 * Math.sin(th); t.rot = (th * 180) / Math.PI;
    }
    // Daten vom Spiel: Fenster w, je Stelle { digit, form, color } für oben (U) und unten (R)
    setStripData(w, U, R) {
      const S = this.strip;
      if (!S.on) { S.pos = w; S.vel = 0; S.base = w; S.prebuild = 0; } // beim Einschalten nicht von irgendwo hergleiten
      S.w = w; S.U = U; S.R = R; S.max = Math.max(0, R.length - 4);
      S.min = S.straight ? STRIP_LEFT : 0; // Board gW9vS G3/G6: ganz links liegt die vordere 0 am inneren Mundrand (⅓ Zahn weiter)
      if (S.base == null) S.base = w;
    }
    stripNudge(d) { const S = this.strip; S.free = false; S.hold = G.clamp(Math.round(S.pos) + d, S.min || 0, S.max); S.holdUntil = G.now + 3500; }
    stripHome() { const S = this.strip; S.hold = null; S.holdUntil = 0; S.free = false; }
    // Spiel-Zahnfleisch (feste Form für 4 Plätze) aus, Zahnfleisch aus den Bogen-Plätzen an
    stripShow(on) {
      const S = this.strip;
      if (S.shown === on) return;
      S.shown = on;
      const keepU = [this.upperTeethG, this.bridgeG, S.gumUpG], keepL = [this.lowerTeethG, this.coinG, this.cursorEl, S.gumLowG];
      [...this.upperJaw.children].forEach((n) => { if (!keepU.includes(n) && !(n.dataset && n.dataset.baked)) n.style.display = on ? 'none' : ''; });
      [...this.lowerJaw.children].forEach((n) => { if (!keepL.includes(n) && !(n.dataset && n.dataset.baked)) n.style.display = on ? 'none' : ''; });
      [S.upG, S.lowG, S.gumUpG, S.gumLowG].forEach((n) => attr(n, { display: on ? 'inline' : 'none' }));
      this.gaps.forEach((gp) => { gp.g.style.display = on ? 'none' : ''; }); // dunkle Lücken gibt es auf dem Bogen nicht
      if (!on) { // Spiel-Plätze zurück
        this.upper.forEach((t, i) => Object.assign(t, UPPER[i]));
        this.lower.forEach((t, i) => Object.assign(t, LOWER[i]));
        Object.assign(this.extra, { x: 264.7, y: 7.9, rot: 5.8 });
        this.helpK = 1; attr(this.coinG, { opacity: 1 }); attr(this.cursorEl, { display: 'inline' });
      }
    }
    drawStrip(dt) {
      const S = this.strip;
      this.stripShow(S.on);
      if (!S.on) return;
      const mx = S.max, mn = S.min || 0, st = Math.min(dt, 40);
      // Zähne nach und nach im Voraus bauen (je Bild 1 oben + 1 unten), solange nichts gewischt wird – sonst ruckelt das erste Wischen
      if (!S.drag && !S.free && S.U && (S.prebuild || 0) < S.U.length) { const m = S.prebuild || 0; S.tooth('upper', m); if (m < S.R.length) S.tooth('lower', m); S.prebuild = m + 1; }
      if (S.drag) { /* Finger (oder Kamerafahrt) hält den Bogen */ }
      else if (S.free) {
        S.pos += (S.vel * st) / 1000; S.vel *= Math.exp(-st / 325);
        const edge = S.pos < mn ? mn : S.pos > mx ? mx : null;
        if (edge != null && !S.edgeHit) { S.edgeHit = true; S.vel *= 0.25; } // Anschlag: Schwung fast ganz weg (fester Gummiband-Anschlag)
        if (edge == null) S.edgeHit = false;
        if (edge != null) { const sp = { v: S.pos, vel: S.vel }; G.springStep(sp, edge, dt, 16, 1); S.pos = sp.v; S.vel = sp.vel; }
        if (Math.abs(S.vel) < 0.08 && (edge == null || Math.abs(S.pos - edge) < 0.003)) {
          S.free = false; S.vel = 0; S.hold = G.clamp(S.straight ? S.pos : Math.round(S.pos), mn, mx); S.holdUntil = G.now + (S.stay ? 1e9 : 2600); // kurz liegen lassen, dann zurück zum aktiven Paar (Allein: bleibt liegen)
        }
      } else {
        const target = G.now < S.holdUntil && S.hold != null ? S.hold : S.straight && S.base != null ? S.base : S.w; // base: Ruhe-Lage nur bei geraden Reihen (aktives Paar mittig); Boss folgt dem Fenster
        const sp = { v: S.pos, vel: S.vel }; G.springStep(sp, target, dt, 9, 0.9); S.pos = sp.v; S.vel = sp.vel;
        if (Math.abs(S.pos - target) < 0.002 && Math.abs(S.vel) < 0.01) { S.pos = target; S.vel = 0; }
      }
      // Hilfen (Brücke, Pfeil, Münzen) gehören zum Fenster: beim Wegwischen ausblenden
      this.helpK = G.clamp(1 - Math.abs(S.pos - (S.straight && S.base != null ? S.base : S.w)) * 2.5, 0, 1);
      attr(this.coinG, { opacity: f(this.helpK) }); attr(this.cursorEl, { display: this.helpK > 0.5 ? 'inline' : 'none' });
      const act = this.activeSet, aOther = act.size ? this.otherAlpha : 1;
      const visU = [], visL = [], slot = (t) => ({ M: new DOMMatrix().translateSelf(t.x, t.y).rotateSelf(-t.rot) });
      this.upper.forEach((t, k) => { this.placeArc(t, S.w + k - S.pos, true); if (!t.hidden) visU.push(slot(t)); });
      if (!this.extra.hidden) { this.placeArc(this.extra, S.w + 4 - S.pos, true); visU.push(slot(this.extra)); }
      this.lower.forEach((t, k) => { this.placeArc(t, S.w + k - S.pos, false); visL.push(slot(t)); });
      const LR = this.lipR, eLo = LR.x + EDGE_IN, eHi = LR.x + LR.w - EDGE_IN;
      const edgeK = (t, kind) => { if (!S.straight) return 1; const sx = this.toScreen(t.x + 28, t.y, kind).x, d = Math.max(eLo - sx, sx - eHi, 0); return clamp(1 - d / EDGE_FADE, 0, 1); };
      const row = (kind, data, from, inWin) => {
        const upper = kind === 'upper', arr = upper ? S.up : S.low;
        for (let m = 0; m < Math.max(data.length, arr.length); m++) {
          const u = m - S.pos, d = data[m];
          const show = m >= from && d && !inWin(m) && u > -2.6 && u < (upper ? 6.6 : 5.6);
          if (!show) { if (arr[m]) attr(arr[m].g, { display: 'none' }); continue; }
          const t = S.tooth(kind, m);
          attr(t.g, { display: 'inline' });
          t.setDigit(d.digit, d.color || '#2B2330'); t.setForm(d.form || null);
          const lk = (d.layers || []).join(); if (lk !== t._lk) { t._lk = lk; t.setLayers(d.layers || []); } // dreckige Zähne (Board gW9vS G)
          this.placeArc(t, u, upper); t.alphaT = aOther * edgeK(t, kind); t.update(dt);
          (upper ? visU : visL).push(slot(t));
        }
      };
      row('upper', S.U, S.straight ? 0 : 1, (m) => m >= S.w && m <= S.w + 4); // gerade Reihen: auch die linke Null als Zahn
      row('lower', S.R, 0, (m) => m >= S.w && m <= S.w + 3);
      // Zahnfleisch wie im Spiel: Kante oben 34 (Bogen 17), unten 51 – passt zu den festen Spiel-Plätzen
      const gu = this.slotGum(visU, true, -1, 252, 34, 51), gl = this.slotGum(visL, false, -1, 252, 34, 51);
      attr(S.gumU.fill, { d: gu.fill }); setHi(S.gumU.hi, gu.e, -3); attr(S.gumU.line, { d: gu.e });
      attr(S.gumL.fill, { d: gl.fill }); setHi(S.gumL.hi, gl.e, 3); attr(S.gumL.line, { d: gl.e });
    }
    // Zahn, der gerade Stelle m zeigt (Fenster- oder Bogen-Zahn) – für Glitzer/Hüpfen
    stripToothAt(kind, m) {
      const S = this.strip, k = m - S.w;
      if (kind === 'upper') { if (k >= 0 && k < 4) return this.upper[k]; if (k === 4) return this.extra; return S.up[m] || null; }
      if (k >= 0 && k < 4) return this.lower[k];
      return S.low[m] || null;
    }

    // Brücke an Zahnpaar i, i+1 (Bild F4–F6)
    // Brücke über die beteiligten Oberzähne (Index = Zahn, Index 4 = Lücke) zum Ziel-Zahn i
    setBridgePair(i, inv, tags) {
      inv = inv && inv.length ? inv : [i, i + 1];
      const tx0 = (k) => (this.upper[k] ? this.upper[k].x + 28 : GAP.x + 28);
      const ax = tx0(Math.min(...inv)), bx = tx0(Math.max(...inv));
      this.tags = (tags || []).slice(0, 2).map((g) => ({ x: tx0(g.i), t: g.t }));
      this.tagEls.forEach((el, k) => { const tg = this.tags[k]; if (!tg) return; el.t.textContent = tg.t; const w = Math.max(30, 9 * tg.t.length + 14); attr(el.r, { x: -w / 2, width: w }); });
      this.brackets[0].x = ax; this.brackets[1].x = bx;
      this.brackets[0].y = this.brackets[1].y = 89.5;
      this.pairX = (ax + bx) / 2;
      attr(this.wire, { x: f(ax + 3), y: 87, width: f(Math.max(0, bx - ax - 6)) });
      const px = this.pairX;
      const tc0 = this.lower[i].center(), tx = tc0.x, tip = tc0.y - this.lower[i].h / 2 - 16; // Spitze mit Abstand über dem Zahn
      attr(this.arrowPath, { d: `M${f(px - 0.2)},122 Q${f(px + 8.8 + (tx - px) * 0.3)},${f((122 + tip) / 2)} ${f(tx + 0.8 - (tx - px) * 0.2)},${f(tip - 4)}` });
      const hx = tx + 0.8 - (tx - px) * 0.2;
      attr(this.arrowHead, { d: `M${f(hx - 10)},${f(tip - 14)} L${f(hx)},${f(tip)} L${f(hx + 11)},${f(tip - 13)}` });
    }

    // lokal → Bildschirm (mit Kiefer-Versatz und Kamera)
    toScreen(x, y, part) {
      const z = this.cam.z; // Sprechen: Unterkiefer (jaw) und Oberlippe (jawUp) verschieben die Zähne mit – Tipps/Blicke treffen weiter
      const o = part === 'upper' ? this.off.up - (this.jawUp || 0) / z : part === 'lower' ? this.off.low + (this.jaw || 0) / z : 0;
      return { x: 195 + (x - this.cam.px) * z, y: CAM_CY + this.cam.dy + (y + o - 167) * z, z };
    }
    // r2 a2: Bildschirm-Punkt → Mund-Punkt (Umkehrung von toScreen, ohne Kiefer-Versatz)
    fromScreen(x, y) { const z = this.cam.z; return { x: (x - 195) / z + this.cam.px, y: (y - CAM_CY - this.cam.dy) / z + 167 }; }
    toothScreen(kind, i) {
      const t = kind === 'upper' ? (this.upper[i] || this.gap) : this.lower[i];
      if (!t) return this.toScreen(171, 167, kind); // kein Zahn an dieser Stelle (z. B. Index -1 zwischen zwei Aufgaben): Mundmitte statt Absturz
      const c = t.center();
      return this.toScreen(c.x, c.y, kind);
    }
    // nächster Punkt auf der Mundrand-Mittellinie (zwischen Außen- und Innenkante) – für das Zupfen
    nearestRim(p) {
      const L = this.lipR, sx = L.w / 554.5, sy = L.h / 507;
      let best = null, bd = 1e9;
      const take = (x, y) => { const X = L.x + (x + 31) * sx, Y = L.y + y * sy, d = Math.hypot(X - p.x, Y - p.y); if (d < bd) { bd = d; best = { x: X, y: Y }; } };
      let cx = 0, cy = 0;
      for (const s of RIM_MID_SEGS) {
        if (s.c === 'M' || s.c === 'L') { [cx, cy] = s.p; take(cx, cy); }
        else if (s.c === 'C') {
          const [x1, y1, x2, y2, x, y] = s.p;
          for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; take(u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x, u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y); }
          cx = x; cy = y;
        }
      }
      return { ...best, d: bd };
    }
    digitScreen(i) { if (!this.lower[i]) return this.toothScreen('lower', i); const p = this.lower[i].digitPoint(); return this.toScreen(p.x, p.y, 'lower'); }

    // Spotlight: aktives Paar + Ziel-Zahn voll, Rest durchsichtig
    setActive(j, inv) {
      this.activeSet = new Set(j == null || j < 0 ? [] : [...(inv || [j, j + 1]).map((k) => 'u' + k), 'l' + j]);
    }

    lipD(r) { return G.rrect(r.x, r.y, r.w, r.h, [110, 110, 120, 120]); }

    update(dt) {
      if (CALM !== !!this.calm) this.applyCalm(!!this.calm); // T07: ruhige Lehr-Ansicht an/aus
      // hidden = liegt komplett unter dem Klebeband (app.js tapeCoversMouth) → unsichtbar, also gar nicht zeichnen (Tempo am iPhone)
      attr(this.root, { display: this.visible && !this.hidden ? 'inline' : 'none' });
      if (!this.visible || this.hidden) { this.pullView(null); return; }
      // Sprechen: Mundöffnung pulsiert (Onboarding)
      const L0 = this.lipR, ph = L0.h * this.pulse, J = this.jaw || 0, U = this.jawUp || 0; // jaw: Unterkiefer beim Sprechen nach unten (Board gW9vS E1–E3, px) · jawUp: Oberlippe hoch
      const SW = this.shapeW || 0, SX = this.shapeX || 0;
      const L = { x: L0.x - (L0.w * SW) / 2 + SX, y: L0.y - ph * this.pulseUp - U, w: L0.w * (1 + SW), h: L0.h + ph + J + U };
      const R = { x: L.x + 10, y: L.y + 10, w: Math.max(0, L.w - 20), h: Math.max(0, L.h - 20) };
      // Mundrand-Form auf das Lippen-Rechteck skalieren und an den Griffpunkten verformen (Zupfen, Pencil M1–M5 – überall am Rand)
      const sx = Math.max(0.001, L.w / 554.5), sy = Math.max(0.001, L.h / 507);
      const grabs = this.grabs;
      const fr = Math.max(26, 46 * Math.min(1, L.w / 362)), fr2 = 2 * fr * fr;

      const base = (vx, vy) => [L.x + (vx + 31) * sx, L.y + vy * sy];
      const disp = (X, Y) => {
        let dx = 0, dy = 0;
        // je weiter gezogen, desto breiter die Beule (rund wie Gummi statt spitz)
        for (const g of grabs) { const r = fr + 0.75 * Math.hypot(g.x, g.y), k = Math.exp(-((X - g.ax) ** 2 + (Y - g.ay) ** 2) / (2 * r * r)); dx += g.x * k; dy += g.y * k; }
        return [dx, dy];
      };
      // Verformen: ohne Zupfen exakt die Pencil-Form; beim Zupfen wird der dicht abgetastete Rand
      // Punkt für Punkt verschoben und weich neu gezeichnet (keine Knicke/Spitzen, z. B. Mitte Unterlippe)
      const plain = (segs) => G.buildPath(segs, base);
      const bent = (pts) => smoothClosed(pts.map(([vx, vy]) => { const [X, Y] = base(vx, vy); const [dx, dy] = disp(X, Y); return [X + dx, Y + dy]; }));
      const active = grabs.some((g) => Math.abs(g.x) + Math.abs(g.y) > 0.05);
      // Tempo (22.11.): Form nur neu bauen, wenn sich das Lippen-Rechteck spürbar bewegt hat (LIP_EPS) – kleine Reste werden nach
      // LIP_SETTLE Bildern exakt nachgezogen. Beim Zupfen immer neu.
      const S = this.shapeK;
      const dL = S ? Math.max(Math.abs(L.x - S.x), Math.abs(L.y - S.y), Math.abs(L.w - S.w), Math.abs(L.h - S.h)) : Infinity;
      const keep = !!S && !G.perfOff && !active && !S.active && (dL < 1e-3 || (dL < LIP_EPS && ++S.age < LIP_SETTLE));
      let outer, inner;
      if (keep) { outer = S.outer; inner = S.inner; }
      else {
        outer = active ? bent(RIM_OUTER_PTS) : plain(RIM_OUTER_SEGS); inner = active ? bent(RIM_INNER_PTS) : plain(RIM_INNER_SEGS);
        this.shapeK = { x: L.x, y: L.y, w: L.w, h: L.h, outer, inner, active, age: 0 };
      }
      const Ld = keep ? { x: S.x, y: S.y, w: S.w, h: S.h } : L; // Rechteck, zu dem die geschriebene Form gehört
      // zuerst entscheiden, ob das gebackene Bild Lippe/Rand/Rachen zeigt (dann sind diese live-Teile ausgeblendet)
      this.restBake(Ld, active);
      // Ausschnitte (Mundöffnung) braucht das Mundinnere immer
      attr(this.outerClipP, { d: outer }); attr(this.clipPath, { d: inner });
      const live = active || G.perfOff || !(this.rb && this.rb.shown);
      // Rahmen für die weichen Innenschatten nur so groß wie nötig (vorher 1400 × 1400 – riesige Weichzeichner-Fläche, Hauptbremse am Handy)
      const LR = this.lipR, frame = (m) => `M${f(LR.x - m)},${f(LR.y - m)} h${f(LR.w + 2 * m)} v${f(LR.h + 2 * m)} h${f(-LR.w - 2 * m)} Z `;
      let hlD = '', thD = '';
      if (live) { // Tempo: ausgeblendete Teile (gebackenes Bild sichtbar) nicht jedes Bild neu formen – beim Einblenden wird sofort nachgeführt
        hlD = frame(100) + outer; thD = frame(130) + inner;
        attr(this.lip, { d: outer }); attr(this.lipClipP, { d: outer });
        attr(this.ring, { d: outer + ' ' + inner }); attr(this.ringShadow, { d: inner });
        attr(this.lipHl, { d: hlD, transform: 'translate(0,-5)' });
        attr(this.throatFill, { d: outer });
        attr(this.throatShadow, { d: thD, transform: 'translate(0,14)' });
        // Rechenfläche der Weichzeichner: Mund + 70 px Ziehweite + 3 × Unschärfe (+ Sprech-Pulsieren, in FILTER_STEP-Stufen)
        const pa = Math.ceil(Math.abs(ph) / FILTER_STEP) * FILTER_STEP, reg = (m, dy = 0) => ({ x: f(LR.x - m), y: f(LR.y - m - pa - dy), width: f(LR.w + 2 * m), height: f(LR.h + 2 * m + 2 * pa) });
        attr(this.tfHl, reg(70 + 14 + 10)); attr(this.tfThroat, reg(70 + 46, 14)); attr(this.tfRing, reg(70 + 10 + 4));
      }
      this.pullView(active ? { outer, inner, hlD, thD } : null);
      // Onboarding (Board zmXBS/U9pujc/PVoMm): schmaler Mund = dunkle Lippe #120B15 mit rotem Rachenstreifen
      // (10 vom Rand, Radius 7) – keine Zähne, kein Rachen dahinter
      const slit = !!this.slitLook && L0.h <= 40;
      if (slit && !this.slitG) {
        const defs = this.root.ownerSVGElement.querySelector('defs') || svg('defs', {}, this.root.ownerSVGElement);
        this.slitG = svg('g', { display: 'none' }, this.clipG);
        this.slitDark = svg('rect', { fill: '#120B15' }, this.slitG);
        // Farben am Board-Bild gemessen (Rachen #8C1D2E + Zahnfleisch-Verlauf unter dem dunklen Innenschatten)
        this.slitStripe = svg('rect', { fill: G.linGrad(defs, [['0', '#742836'], ['0.35', '#953345'], ['0.65', '#87273A'], ['1', '#581623']]).url }, this.slitG);
      }
      if (this.slitG && slit !== !!this.slitOn) { this.slitOn = slit; attr(this.slitG, { display: slit ? 'inline' : 'none' }); attr(this.content, { display: slit ? 'none' : 'inline' }); }
      if (slit) {
        const sh = Math.max(0, L.h - 20), r = Math.min(7, sh / 2);
        attr(this.slitDark, { x: f(L.x - 4), y: f(L.y - 4), width: f(L.w + 8), height: f(L.h + 8) });
        attr(this.slitStripe, { x: f(L.x + 10), y: f(L.y + 10), width: f(Math.max(0, L.w - 20)), height: f(sh), rx: f(r) });
      }
      this.drawAge(dt);
      this.drawStrip(dt);
      const z = this.cam.z;
      attr(this.content, { transform: `translate(195,${f(CAM_CY + this.cam.dy)}) scale(${f(z)}) translate(${f(-this.cam.px)},-167)` });
      attr(this.throatG, { transform: `translate(0,${f(this.off.up)})` });
      attr(this.upperJaw, { transform: `translate(0,${f(this.off.up - U / z)})` }); // obere Zähne gehen mit der Oberlippe hoch
      attr(this.lowerJaw, { transform: `translate(${f(this.off.lowX || 0)},${f(this.off.low + J / z)})` }); // r2 a2: lowX = Unterkiefer mahlt seitlich // Unterkiefer: untere Zähne + Zahnfleisch gehen mit
      attr(this.tongueG, { transform: `translate(0,${f(this.off.tongue + (J - (this.tongueTalk || 0)) / z)})`, opacity: f(this.tongueAlpha) });
      attr(this.arrowG, { transform: `translate(0,${f((this.off.up + this.off.low + (J - U) / z) / 2)})` }); // Pfeil bleibt mittig zwischen den Reihen, wenn er spricht
      // ×11 pulsiert bei einer Serie (Streak)
      this.x11Pulse = G.approach(this.x11Pulse || 0, 0, dt, 700);
      const xs = G.reduced() ? 1 : 1 + 0.14 * this.x11Pulse * Math.abs(Math.sin(G.now / 110)); // d11: „Bewegung reduzieren“ = kein Pulsieren
      attr(this.x11, { opacity: f(this.x11Alpha), transform: `translate(171,132) scale(${f(xs)}) translate(-171,-132)` });
      const act = this.activeSet, other = this.otherAlpha;
      this.upper.forEach((t, i) => { t.alphaT = act.size && !act.has('u' + i) ? other : 1; t.update(dt); });
      if (!this.extra.hidden) { this.extra.alphaT = act.size && !act.has('u4') ? other : 1; this.extra.update(dt); }
      // G15: gelöste untere Zähne strahlen weiß (nicht abgedunkelt) – nur beim normalen Spotlight, im Erklär-Zoom bleibt der Fokus
      const litOk = other >= LIT_MIN_OTHER && typeof this.lit === 'function';
      this.lower.forEach((t, i) => { t.alphaT = act.size && !act.has('l' + i) && !(litOk && this.lit(i)) ? other : 1; t.update(dt); });
      // Lücken (linke Lücke(n) an Zahn-Plätzen + rechte Lücke)
      this.gaps.forEach((gp, k) => {
        gp.alphaT = act.size && !act.has('u' + k) ? other : 1;
        gp.alpha = G.approach(gp.alpha, gp.alphaT, dt, 80);
        gp.ringA = G.approach(gp.ringA, gp.ring_on ? 1 : 0, dt, 55);
        attr(gp.g, { opacity: f(gp.alpha * 0.6 / 0.6) });
        attr(gp.ring, { opacity: f(gp.ringA * 0.8) });
        attr(gp.glow, { opacity: f(gp.ringA * 0.5) });
      });
      // Brücke
      const B = this.bridge;
      attr(this.bridgeG, { opacity: f(B.alpha * this.helpK) });
      this.brackets.forEach((b) => {
        let tx = b.x, ty = b.y, rot = 0, s = b.on ? b.s : 0, a = b.a;
        if (b.fly) {
          const t = (G.now - b.fly.t0) / 420;
          if (t < 1) { tx += b.fly.vx * t * 70; ty += -110 * t + 150 * t * t; rot = b.fly.r * t * 220; a = 1 - G.smooth(clamp((t - 0.6) / 0.4, 0, 1)); }
          else s = 0;
        }
        attr(b.g, { transform: `translate(${f(tx)},${f(ty)}) rotate(${f(rot)}) scale(${f(s)})`, opacity: f(a) });
      });
      attr(this.wire, { opacity: f(B.wire * this.brackets[0].a) });
      // Schilder + Punkte ploppen nacheinander auf (B.signs 0 → 1)
      this.signEls.forEach((s) => {
        const k = clamp((B.signs - s.d) / 0.35, 0, 1), e = k <= 0 ? 0 : G.ease.outBack(k);
        attr(s.g, { transform: `translate(${f(s.x)},${f(s.y)}) scale(${f(e / Math.max(1, z * 0.85))})`, opacity: f(Math.min(1, k * 2)) });
      });
      attr(this.crossG, { opacity: f(clamp(B.signs * 1.5 - 0.5, 0, 1) * 0.95 * B.alpha) });
      attr(this.hintG, { opacity: f(B.hint * B.arrowPulse * B.alpha * this.helpK) });
      if (this.pairX != null) {
        // Plus wächst im Zoom nur von 26 auf 40 pt (Bild Z2), nicht voll mit der Kamera
        const ps = (this.plusOn ? Math.max(0, B.plus) : 0) * (1 + (z - 1) * 0.61) / z;
        attr(this.plus, { transform: `translate(${f(this.pairX)},${f(this.pairY || 82)}) scale(${f(ps)})`, opacity: f(Math.min(1, B.plus * 2) * (this.plusOn ? 1 : 0)) });
      }
      if (this.cursorJ >= 0 && this.lower[this.cursorJ]) {
        const t = this.lower[this.cursorJ], c = t.center();
        attr(this.cursorEl, { transform: `translate(${f(c.x)},${f(c.y + 34)}) rotate(${f(-t.rot)})`, opacity: f(0.55 + 0.45 * Math.sin(G.now / 160)) });
      } else attr(this.cursorEl, { opacity: 0 });
      // Übertrag-Münzen springen auf den nächsten kaputten Zahn
      this.coins.forEach((c, j) => {
        if (!c.el) return;
        const st = { v: c.k, vel: c.kv }; G.springStep(st, 1, dt, 22, 0.5); c.k = st.v; c.kv = st.vel;
        const t = this.lower[j], tc = t.center(), a = (-t.rot * Math.PI) / 180;
        const x = tc.x + 26 * Math.cos(a) + 40 * Math.sin(a), y = tc.y - 44 + 26 * Math.sin(a) + 4;
        let px = x, py = y;
        const u = clamp((G.now - c.t0) / 420, 0, 1);
        if (c.from != null && u < 1) { const fc = this.lower[c.from].center(); const e = G.ease.inOutCubic(u); px = lerp(fc.x + 20, x, e); py = lerp(fc.y - 44, y, e) - Math.sin(u * Math.PI) * 46; }
        attr(c.el, { transform: `translate(${f(px)},${f(py)}) scale(${f(Math.max(0, c.from != null && u < 1 ? 1 : c.k) / Math.max(1, z * 0.8))})`, opacity: f(t.alpha) });
      });
      attr(this.arrowG, { opacity: f(Math.min(1, B.arrow * 3) * B.arrowPulse * this.helpK) });
      attr(this.arrowPath, { 'stroke-dashoffset': f(1 - B.arrow) });
      attr(this.arrowHead, { opacity: f(clamp((B.arrow - 0.85) / 0.15, 0, 1)) });
    }
  }

  window.MouthMod = { Mouth, Tooth, UPPER, LOWER, GAP, TEAL, TEAL_DARK, RED, RED_DIGIT, GREEN, CAM_CY };
  G.bakeGroup = bakeGroup; G.bakeOn = BAKE_ON; G.getBaked = getBaked; // auch für Augen (eyes.js) und Klebeband (tape.js)
  // Feste Teile (z. B. Kopf: Schlagschatten, Rand-Licht, Innenschatten, Wangen) einmal als Bild backen und live ausblenden.
  // key = Name + Prüfsumme der Form (ändert sich das Aussehen, passt das alte Vorab-Bild nicht mehr → bleibt live).
  // Auf dem Handy nur mit fertigem Vorab-Bild (tools/prebake.js), sonst bleibt alles live gezeichnet.
  const hash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h.toString(36); };
  G.bakeStatic = (parent, nodes, name, sig, pad = 80) => {
    if (!BAKE_ON || !nodes.length) return;
    const tok = (parent.__bakeTok = (parent.__bakeTok || 0) + 1);
    Promise.resolve().then(() => {
      if (parent.__bakeTok !== tok || !nodes[0].isConnected) return;
      const bb = nodes.map((n) => { try { return n.getBBox(); } catch (e) { return null; } }).filter((b) => b && b.width > 0);
      if (!bb.length) return;
      const x0 = Math.min(...bb.map((b) => b.x)) - pad, y0 = Math.min(...bb.map((b) => b.y)) - pad;
      const box = { x: Math.floor(x0), y: Math.floor(y0), w: Math.ceil(Math.max(...bb.map((b) => b.x + b.width)) + pad - x0), h: Math.ceil(Math.max(...bb.map((b) => b.y + b.height)) + pad - y0) };
      const key = `static-${name}-${hash(sig + '|' + JSON.stringify(box))}`;
      return getBaked(key, () => bakeGroup(nodes, box)).then((url) => {
        if (parent.__bakeTok !== tok || !nodes[0].isConnected) return;
        const img = svg('image', { href: url, x: box.x, y: box.y, width: box.w, height: box.h, preserveAspectRatio: 'none' });
        parent.insertBefore(img, nodes[0]); // liegt UNTER den Live-Teilen (sieht gleich aus)
        // d11: Live-Teile erst verstecken, wenn das Bild fertig entpackt ist – vorher fehlte z. B. beim Monster-Wechsel im
        // Rundenstart ein Bild lang der ganze Kopf (nur Augen + Band zu sehen)
        const hide = () => { if (parent.__bakeTok !== tok || !nodes[0].isConnected) { img.remove(); return; } nodes.forEach((n) => { n.style.display = 'none'; n.dataset.baked = '1'; }); };
        const pre = new Image(); pre.src = url;
        return (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { hide(); r(); }))));
      });
    }).catch(() => { /* kein Vorab-Bild → bleibt live */ });
  };
})();
