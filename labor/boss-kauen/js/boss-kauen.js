// Probier-Labor „Wie der Karies-Boss kaut“
// Spielt den echten Mampf-Moment des Karies-Boss (Akt 1 aus js/app.js bossIntro: MAMPF → HAPPS → KAU → GLUCK → Mund auf)
// mit den echten Bausteinen der App: Mund (js/mouth.js), Augen (js/eyes.js), Krümel (js/food.js), Bilder (js/boss-art.js),
// Werte aus js/config.js CONFIG.food. Backen, Lippen-Band, Kau-Spalt, Kloß, Laut-Wörter und Ablauf sind Zeile für Zeile
// aus js/app.js übernommen (Stand 7.12., Zweig r2-bedienung). Nur die Kau-Schleife bekommt je Variante andere Zahlen.
(function () {
  'use strict';
  const { svg, attr, lerp, clamp, f } = G;
  const $ = (id) => document.getElementById(id);
  const FC = (window.CONFIG && CONFIG.food) || {};

  // Die Probe zeigt die Bewegung immer (auch bei „Weniger Bewegung“ am Gerät) – dort steht dann nur ein Hinweis
  G.reduced = () => false;

  // ---------- die drei Varianten ----------
  // ms = Dauer je Kauer, k = Kraft je Kauer (0…1), kruemel(c) = so viele Krümel fallen bei Kauer c auf die Lippe
  // A liest die Werte frisch aus CONFIG.food (Arbeitsstand der App), B und C sind die beiden anderen Fassungen.
  const VAR = {
    A: { name: 'A · 3 kräftige (jetzt)', kurz: 'A · 3 kräftige', ms: FC.bossChewMs || [320, 300, 280], k: FC.bossChewK || [1, 0.88, 0.76], kruemel: () => FC.chewCrumbs || 2,
      satz: 'Drei kräftige, langsame Bisse mit viel Wucht, jeder gut zu sehen. So kaut er gerade in der App.' },
    B: { name: 'B · 4 mittlere (erste Fassung)', kurz: 'B · 4 mittlere', ms: [190, 160, 140, 130], k: [1, 0.85, 0.7, 0.55], kruemel: () => FC.chewCrumbs || 2,
      satz: 'Vier mittlere Bisse, die immer schneller und schwächer werden, wie ein Kauen, das ausläuft.' },
    C: { name: 'C · 6 kleine (Board)', kurz: 'C · 6 kleine', ms: [100, 100, 100, 100, 100, 100], k: [0.6, 0.6, 0.6, 0.6, 0.6, 0.6], kruemel: () => 1, // halb so viele Krümel je Biss, aber bei jedem Biss: so fallen sie links UND rechts (bei „jeder zweite Biss“ landeten alle links)
      satz: 'Sechs schnelle kleine Bisse im gleichen Takt, links und rechts im Wechsel. Eher ein Mahlen als ein Beißen.' },
  };

  // ---------- Bühne (wie js/app.js: Gesichtsfarbe von Gurgel, Gesicht um 195|420 gestaucht) ----------
  G.setDefsRoot($('dynDefs'));
  // Gurgel (W1): Kopf-Verlauf = Lid-Farben, Gesichtsfarbe im Rechner = abgedunkelt (gemessen in der App: #gradSkin)
  const SKIN = { id: 'W1', head: { grad: ['#65507A', '#44344F', '#2C2034'] }, bg: ['rgb(65,51,77)', 'rgb(38,29,45)', 'rgb(18,13,22)'] };
  document.querySelectorAll('#gradSkin stop').forEach((s, i) => s.setAttribute('stop-color', SKIN.bg[i]));
  attr($('skinBg'), { opacity: 1 });
  const faceSvg = $('faceSvg'), faceLayer = $('faceLayer'), fxLayer = $('fxLayer');
  const cheekLayer = svg('g', {}, faceLayer); // Wangenröte, Backen, Lippen-Band: hinter Mund und Augen
  const mouth = new MouthMod.Mouth(faceLayer);
  if (window.FOOD) FOOD.attach(fxLayer, mouth.fxIn);
  const eyes = new Eyes.EyePair(faceLayer, { cheekLayer });
  eyes.setLidColors(SKIN.head.grad);
  const HOME = { big: { x: 68, y: 186, s: 76 }, small: { x: 318, y: 188, s: 60 } };
  eyes.placeBoth(HOME);
  const LIP_CALC = { x: 14, y: 256, w: 362, h: 354 };
  // Zahlen im Mund wie im Boss-Vorspann (Bild aus der App: oben 6 5 2, unten 7 1 7 2), kein „×11“ im Rachen
  mouth.upper.forEach((t, k) => { t.setLayers([]); t.setDigit(['6', '5', '2', ''][k] || '', '#2B2330'); });
  mouth.extra.setDigit('', '#2B2330');
  mouth.lower.forEach((t, k) => { t.setLayers([]); t.setDigit(['7', '1', '7', '2'][k] || '', '#2B2330'); });
  mouth.x11Alpha = 0; mouth.setActive(-1); mouth.otherAlpha = 1;

  // Zustand (wie st / gm.face in js/app.js)
  const st = { phase: null, zoom: 1, blushOn: true, browDip: 0, browUp: 0 };
  const face = { sy: 1, vel: 0, wob: 0, z: 1, zv: 0, holdUntil: 0 };
  const hold = (name) => eyes.setEmotion(name);

  // Wangenröte + rosa Striche (Board RAldA, js/app.js gameBlush) – im Vorspann bei den Herzaugen an
  const gameBlush = (() => {
    const defs = $('dynDefs'), g = svg('g', { opacity: 0, display: 'none' }, cheekLayer);
    const rg = G.radGrad(defs, [['0', '#F0609A', 0.95], ['0.5', '#F0609A', 0.65], ['1', '#F0609A', 0]], { cx: 0.5, cy: 0.44, r: 0.5 });
    const sg = G.linGrad(defs, [['0', '#FFCBE0', 0], ['0.3', '#FFCBE0', 0.97], ['0.72', '#FFCBE0', 0.97], ['1', '#FFCBE0', 0]]);
    const ell = (x, y, w, h, o) => svg('ellipse', Object.assign({ cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2 }, o), g);
    const cheek = (W, U, L, S, rot) => {
      ell(W[0], W[1], W[2], W[3], { fill: rg.url, filter: G.blur(3), transform: `rotate(${rot} ${W[0] + W[2] / 2} ${W[1] + W[3] / 2})` });
      ell(U[0], U[1], U[2], U[3], { fill: '#F0609A', 'fill-opacity': 0.25, filter: G.blur(5) });
      ell(L[0], L[1], L[2], L[3], { fill: '#FFFFFF', 'fill-opacity': 0.18, filter: G.blur(4) });
      S.forEach(([x, y, w, h, op]) => svg('path', { d: `M${x},${y + h} L${x + w},${y}`, stroke: sg.url, 'stroke-width': 3.2, 'stroke-linecap': 'round', fill: 'none', opacity: op }, g));
    };
    cheek([24, 208.4, 84, 52.1], [37.5, 237.5, 52.1, 18.7], [41.3, 218.5, 33.6, 13.5], [[39.7, 231.8, 9.2, 15.6, 0.72], [49.8, 229.7, 11.5, 19.9, 0.88], [59.8, 227.5, 14, 24.2, 1], [69.7, 225.9, 16.9, 27.4, 1]], -8);
    cheek([283.2, 218.9, 72, 44.6], [298.8, 240.1, 44.6, 16.1], [308.4, 221.5, 28.8, 11.6], [[301, 223.9, 11.5, 23.5, 1], [310.8, 225.3, 11.3, 20.7, 1], [320.9, 227.1, 10.4, 17, 0.88], [331.1, 229, 9.4, 13.4, 0.72]], 8);
    return { g, a: 0 };
  })();

  // ---------- Laut-Wörter (js/app.js bossWord): alle an EINER Stelle rechts unter dem Mund, neues Wort ersetzt das alte ----------
  const WORD_AT = { 'MUNCH!': { s: 78, r: -6, de: 'MAMPF!' }, 'SMACK!': { s: 38, r: 6, de: 'SCHMATZ!' }, 'CHOMP!': { s: 80, r: 5, de: 'HAPPS!' }, 'CHEW, CHEW!': { s: 64, r: -5, de: 'KAU, KAU!' }, 'GULP!': { s: 76, r: -4, de: 'GLUCK!' } };
  let wordNow = null;
  const fitTop = () => { const A = FC.wordAt || [372, 620]; return A; }; // in der Probe ist die ganze Bühne frei (kein Fensterrand, keine Hinweiszeile)
  function bossWord(big, small = '') {
    const B = $('bossBig'), b = B.querySelector('b'), i = B.querySelector('i');
    const K = FC.wordSize || 0.62;
    const o0 = WORD_AT[big];
    const seq = (B._seq = (B._seq || 0) + 1);
    const pop = (el, o, delay, sub) => {
      const sz = Math.round(o.s * K);
      const tok = (el._wt = (el._wt || 0) + 1);
      const A = fitTop(), hOf = (w) => Math.round(((WORD_AT[w] || { s: 38 }).s) * K * 1.45);
      const need = hOf(big) + (small ? Math.round(hOf(small) * 0.9) : 0);
      const top = Math.round(Math.max(70, Math.min(A[1], 844 - 8 - need))), ax = Math.min(A[0], 380);
      Object.assign(el.style, { left: 'auto', right: Math.round(390 - ax + (sub ? 10 : 0)) + 'px', top: (sub ? top + Math.round(hOf(big) * 0.86) : top) + 'px', fontSize: sz + 'px', width: '', textAlign: 'right' });
      // aufploppen um die Wortmitte: kommt gestaucht und schräg, federt auf seine Größe (Kurve „pop“)
      G.tween({ dur: 300, delay, ease: G.curve.pop, update: (e) => { if (tok !== el._wt) return; const cx = el.offsetWidth / 2, cy = el.offsetHeight / 2, u = 1 - e;
        el.style.opacity = Math.min(1, e * 2.5); el.style.transform = `translate(${f(cx)}px,${f(cy)}px) rotate(${f(o.r + 9 * u * Math.sign(o.r || 1))}deg) scale(${f(lerp(0.6, 1, e) * (1 + 0.16 * u))},${f(lerp(0.6, 1, e) * (1 - 0.16 * u))}) translate(${f(-cx)}px,${f(-cy)}px)`; } });
    };
    const go = () => {
      if (seq !== B._seq) return;
      b.textContent = o0.de; i.textContent = small ? WORD_AT[small].de : '';
      pop(b, o0, 0, false);
      if (small) pop(i, WORD_AT[small], 160, true);
      else { i._wt = (i._wt || 0) + 1; i.style.opacity = 0; }
      wordNow = { el: b, o: o0 };
    };
    const was = parseFloat(b.style.opacity || 0);
    if (was > 0.05) { // steht noch ein Wort da: erst an Ort und Stelle wegstauchen
      const ms = FC.wordSwapMs || 90, r0 = (wordNow && wordNow.o && wordNow.o.r) || 0;
      [b, i].forEach((el) => { const tok = (el._wt = (el._wt || 0) + 1), op = parseFloat(el.style.opacity || 0); if (op <= 0.01) return;
        G.tween({ dur: ms, ease: G.curve.in, update: (e) => { if (tok !== el._wt) return; const cx = el.offsetWidth / 2, cy = el.offsetHeight / 2;
          el.style.opacity = op * (1 - e); el.style.transform = `translate(${f(cx)}px,${f(cy)}px) rotate(${f(r0)}deg) scale(${f(1 + 0.12 * e)},${f(1 - 0.45 * e)}) translate(${f(-cx)}px,${f(-cy)}px)`; } }); });
      wordNow = null; G.after(ms, go);
    } else go();
  }
  // Wort wippt einmal im Kau-Takt: kurz breit gedrückt, federt zurück
  function bossWordBeat(k = 1) {
    const w = wordNow; if (!w) return;
    const el = w.el, o = w.o, tok = (el._wt = (el._wt || 0) + 1);
    G.tween({ dur: 180, ease: G.curve.out, update: (e) => { if (tok !== el._wt) return; const cx = el.offsetWidth / 2, cy = el.offsetHeight / 2, u = (1 - e) * 0.14 * k;
      el.style.transform = `translate(${f(cx)}px,${f(cy)}px) rotate(${f(o.r)}deg) scale(${f(1 + u)},${f(1 - u)}) translate(${f(-cx)}px,${f(-cy)}px)`; } });
  }
  function bossWordOff(now = false) {
    wordNow = null; const B = $('bossBig'); B._seq = (B._seq || 0) + 1;
    [B.querySelector('b'), B.querySelector('i')].forEach((el) => { const o0 = parseFloat(el.style.opacity || 0), tok = (el._wt = (el._wt || 0) + 1);
      if (now) { el.style.opacity = 0; return; }
      if (o0 > 0) G.tween({ dur: 160, ease: G.curve.in, update: (e) => { if (tok === el._wt) el.style.opacity = o0 * (1 - e); } }); });
  }

  // ---------- Süßigkeiten (js/app.js artImg, intoMouth, SWEET_SPOT) ----------
  const ART = window.BOSS_ART || {};
  const bossFx = [];
  function artImg(name, x, y, k = 1, rot = 0) {
    const a = ART[name]; if (!a) return null;
    const el = svg('image', { href: a.src, width: a.w, height: a.h, x: -a.w / 2, y: -a.h / 2, preserveAspectRatio: 'none' }, fxLayer);
    const o = { el, x, y, k, rot, op: 1 };
    o.set = () => attr(el, { transform: `translate(${f(o.x)},${f(o.y)}) rotate(${f(o.rot)}) scale(${f(o.k)})`, opacity: f(o.op) });
    o.set(); bossFx.push(o); return o;
  }
  function bossFxClear() { bossFx.splice(0).forEach((o) => o.el.remove()); }
  const SWEET_SPOT = [[150, 118, -1], [244, 122, 1], [196, 210, 0], [128, 236, -1], [262, 238, 1], [92, 410, -1], [298, 412, 1], [150, 446, -1], [242, 448, 1], [196, 408, 0]];
  const SWEET_CRUMBS = { bonbon: ['splitter', 'streusel'], bonbonSchraeg: ['splitter', 'streusel'], lolli: ['splitter', 'streusel'], donut: ['streusel', 'kruemelKeks'], schoko: ['kruemelSchoko', 'kruemelSchoko'] };
  const SWEETS = ['bonbon', 'lolli', 'donut', 'schoko', 'bonbonSchraeg', 'donut', 'bonbon', 'schoko', 'lolli', 'bonbonSchraeg'];
  const EATEN = [...new Set(SWEETS.flatMap((n) => SWEET_CRUMBS[n] || []))];
  function intoMouth(o, layer) {
    if (o.inMouth) return; o.inMouth = true; (layer || mouth.fxIn).appendChild(o.el);
    o.set = () => { const q = mouth.fromScreen(o.x, o.y); attr(o.el, { transform: `translate(${f(q.x)},${f(q.y)}) rotate(${f(o.rot)}) scale(${f(o.k)})`, opacity: f(o.op) }); };
    o.set();
  }
  G.onTick((dt, now) => { bossFx.forEach((o) => { if (o.hov) { o.y = o.hy + 3 * Math.sin(now / 420 + o.ph); o.rot = o.hr + 4 * Math.sin(now / 610 + o.ph); o.set(); } }); }); // schwebende Süßigkeiten wippen leicht
  // Süßigkeiten schweben über dem offenen Mund (Ende von K3 „Endlich Süßigkeiten!“) – Startbild der Probe
  function sweetsHover(fadeMs = 0) {
    return SWEETS.map((n, k) => {
      const [x1, y1] = SWEET_SPOT[k % SWEET_SPOT.length], r1 = (k % 2 ? 1 : -1) * (8 + (k * 7) % 24);
      const o = artImg(n, x1, y1, n === 'lolli' ? 0.8 : 1, r1); if (!o) return null;
      o.ph = k * 1.7; o.hy = y1; o.hr = r1; o.hov = true;
      if (fadeMs) { o.op = 0; o.set(); G.tween({ dur: fadeMs, delay: k * 18, ease: G.curve.out, update: (e) => { o.op = e; o.set(); } }); }
      return o;
    }).filter(Boolean);
  }

  // ---------- Backen, Lippen-Band, Kau-Spalt, Kloß (js/app.js cheeks … lipsShut) ----------
  let cheekEls = null;
  const CK = { l: 0, r: 0 };
  const CKP = { lx: 85, rx: 305, y: 442.2, k: 1 };
  let slitEls = null;
  function cheeks() {
    if (cheekEls) return cheekEls;
    const dd = $('dynDefs'), H = SKIN.head.grad;
    const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');
    const lit = G.radGrad(dd, [['0', mix(mix(H[0], H[1], 0.2), '#FFFFFF', 0.14), 1], ['0.42', mix(H[0], H[1], 0.5), 1], ['0.72', mix(H[1], H[2], 0.55), 1], ['0.88', H[2], 0.85], ['1', H[2], 0]], { cx: 0.44, cy: 0.36, r: 0.5 });
    const drop = G.radGrad(dd, [['0', '#0A060C', 0.62], ['0.55', '#0A060C', 0.32], ['1', '#0A060C', 0]], { cx: 0.5, cy: 0.25, r: 0.5 });
    const gl = G.radGrad(dd, [['0', '#FFFFFF', 0.34], ['0.5', '#FFFFFF', 0.13], ['1', '#FFFFFF', 0]]);
    const root = svg('g', {}, cheekLayer);
    const arc = (rx, ry, a0, a1) => { const r = (d) => (d * Math.PI) / 180; return `M${f(rx * Math.cos(r(a0)))},${f(ry * Math.sin(r(a0)))} A${rx},${ry} 0 0 1 ${f(rx * Math.cos(r(a1)))},${f(ry * Math.sin(r(a1)))}`; };
    const mk = (x, sd) => { const g = svg('g', { opacity: 0 }, root);
      svg('ellipse', { cx: 4, cy: 50, rx: 84, ry: 40, fill: drop.url }, g);
      svg('ellipse', { rx: 88, ry: 65, fill: lit.url }, g);
      svg('ellipse', { cx: -9, cy: -38, rx: 32, ry: 20, fill: gl.url, transform: 'rotate(-12)' }, g);
      svg('path', { d: sd < 0 ? arc(80, 58, 192, 282) : arc(80, 58, 258, 348), fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': 0.3, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g);
      svg('path', { d: sd < 0 ? arc(76, 56, 30, 105) : arc(76, 56, 75, 150), fill: 'none', stroke: '#0A060C', 'stroke-opacity': 0.42, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
      return { g, x, sd }; };
    cheekEls = { root, lit: lit.url, l: mk(85, -1), r: mk(305, 1) };
    cheekEls.lump = svg('g', { opacity: 0 }, root);
    svg('ellipse', { cx: 2, cy: 12, rx: 26, ry: 12, fill: drop.url }, cheekEls.lump);
    svg('ellipse', { rx: 27, ry: 21, fill: lit.url }, cheekEls.lump);
    svg('ellipse', { cx: -7, cy: -9, rx: 10, ry: 6, fill: '#FFFFFF', opacity: 0.22 }, cheekEls.lump);
    const band = svg('g', { opacity: 0 }, root);
    const stick = svg('g', { opacity: 0 }, band);
    svg('rect', { x: -3.2, y: -2, width: 6.4, height: 46, rx: 3.2, fill: '#F4EFE6', stroke: '#3A0F1E', 'stroke-width': 1.4 }, stick);
    svg('rect', { x: -1.2, y: 2, width: 1.6, height: 38, rx: 0.8, fill: '#FFFFFF', opacity: 0.8 }, stick);
    const B = { band, stick };
    B.shadow = svg('path', { fill: 'none', stroke: '#0A060C', 'stroke-opacity': 0.4, 'stroke-width': 5, 'stroke-linecap': 'round' }, band);
    B.up = svg('path', { fill: G.linGrad(dd, [['0', '#7A2240'], ['1', '#C04A64']]).url, stroke: '#3A0F1E', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, band);
    B.low = svg('path', { fill: G.linGrad(dd, [['0', '#DA6880'], ['0.55', '#C24A62'], ['1', '#8E2A44']]).url, stroke: '#3A0F1E', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, band);
    B.hi = svg('path', { fill: 'none', stroke: '#FFC2CD', 'stroke-opacity': 0.55, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, band);
    B.slit = svg('g', { display: 'none' }, band);
    B.seamU = svg('path', { fill: 'none', stroke: '#1A0E14', 'stroke-width': 4, 'stroke-linecap': 'round' }, band);
    B.seamL = svg('path', { fill: 'none', stroke: '#1A0E14', 'stroke-width': 3, 'stroke-linecap': 'round', display: 'none' }, band);
    B.creaseL = svg('path', { fill: 'none', stroke: '#1A0E14', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.8 }, band);
    B.creaseR = svg('path', { fill: 'none', stroke: '#1A0E14', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-opacity': 0.8 }, band);
    cheekEls.lips = band; cheekEls.B = B;
    cheekEls.crumbs = svg('g', {}, root); // Krümel auf der Unterlippe (FOOD.stick)
    return cheekEls;
  }
  function cheeksSet() {
    const C = cheeks();
    [['l', C.l, CKP.lx], ['r', C.r, CKP.rx]].forEach(([k, c, x]) => { const r = Math.max(0.01, CK[k]); attr(c.g, { transform: `translate(${f(x)},${f(CKP.y)}) scale(${f((r / 74) * CKP.k)})`, opacity: r > 2 ? 1 : 0 }); });
  }
  function cheeksTo(l, r, dur = 220, ease = G.ease.outBack) {
    const l0 = CK.l, r0 = CK.r;
    return G.tween({ dur, ease, update: (e) => { CK.l = lerp(l0, l, e); CK.r = lerp(r0, r, e); cheeksSet(); } });
  }
  const LIPS = { on: false, x: 120, y: 430, w: 150, wave: 0, mirror: false, gap: 0, stick: 0 };
  function lipGeo() {
    const L = LIPS, ls = FC.lipScale || 1, cx = L.x + L.w / 2, x0 = cx - (L.w / 2 - 4) * ls, x1 = cx + (L.w / 2 - 4) * ls, ym = L.y + 8, w = x1 - x0, s = L.mirror ? -1 : 1, d = 6 * ls;
    const wv1 = 9 * L.wave * s, wv2 = -9 * L.wave * s, g = Math.max(0, L.gap);
    const c1x = x0 + w * 0.3, c2x = x0 + w * 0.7;
    const curve = (o1, o2) => ({ c1: [c1x, ym + d + wv1 + o1], c2: [c2x, ym + d + wv2 + o2] });
    const th = FC.lipThick || [9, 13];
    return { x0, x1, ym, w, g, TU: th[0] / 0.75, TL: th[1] / 0.75, curve, seamU: curve(-g * 0.45, -g * 0.45), seamL: curve(g * 0.9, g * 0.9) };
  }
  const bez = (x0, y0, c, x1, y1, u) => { const v = 1 - u; return { x: v * v * v * x0 + 3 * v * v * u * c.c1[0] + 3 * v * u * u * c.c2[0] + u * u * u * x1, y: v * v * v * y0 + 3 * v * v * u * c.c1[1] + 3 * v * u * u * c.c2[1] + u * u * u * y1 }; };
  function lipShelf(u) {
    const Gm = lipGeo(), lo = Gm.curve(Gm.g * 0.9 + 0.55 * Gm.TL, Gm.g * 0.9 + 0.55 * Gm.TL);
    return bez(Gm.x0, Gm.ym, lo, Gm.x1, Gm.ym, u);
  }
  function slitDraw(Gm, open) {
    const C = cheeks(), B = C.B;
    if (!open) { attr(B.slit, { display: 'none' }); return; }
    if (!slitEls) {
      const id = G.uid('slit'), cp = svg('clipPath', { id }, $('dynDefs')), cpP = svg('path', {}, cp);
      const inner = svg('g', { 'clip-path': `url(#${id})` }, B.slit);
      svg('rect', { x: 60, y: 380, width: 270, height: 130, fill: '#2A0C14' }, inner);
      const up = svg('g', {}, inner), low = svg('g', {}, inner), mush = svg('g', {}, inner);
      [118, 146, 174, 202, 230, 258].forEach((tx) => { svg('path', { d: G.rrect(tx, 412, 25, 30, [2, 2, 9, 9]), fill: '#F2E9D8', stroke: '#C9B89A', 'stroke-width': 1 }, up); svg('path', { d: G.rrect(tx + 5, 440, 23, 30, [9, 9, 2, 2]), fill: '#FFFBF2', stroke: '#C9B89A', 'stroke-width': 1 }, low); });
      [['#FF7FAE', 150, 440, 11, 7], ['#6B3A1A', 180, 444, 12, 7], ['#FFD36B', 208, 440, 9, 6], ['#E0457A', 232, 446, 11, 7], ['#8A5A2B', 252, 441, 8, 5], ['#7FD3FF', 166, 437, 5, 3]].forEach(([c, cx, cy, rx, ry]) => svg('ellipse', { cx, cy, rx, ry, fill: c }, mush));
      slitEls = { cpP, up, low, mush };
    }
    const S = slitEls, { x0, x1, ym } = Gm, P = (c) => `C${f(c.c1[0])},${f(c.c1[1])} ${f(c.c2[0])},${f(c.c2[1])}`, rev = (c) => ({ c1: c.c2, c2: c.c1 });
    attr(B.slit, { display: 'inline' });
    attr(S.cpP, { d: `M${f(x0)},${f(ym)} ${P(Gm.seamU)} ${f(x1)},${f(ym)} ${P(rev(Gm.seamL))} ${f(x0)},${f(ym)}Z` });
    const yU = bez(x0, ym, Gm.seamU, x1, ym, 0.5).y, yL = bez(x0, ym, Gm.seamL, x1, ym, 0.5).y, dx = LIPS.x - 120 + (LIPS.w - 150) / 2;
    attr(S.up, { transform: `translate(${f(dx)},${f(yU + Gm.g * 0.5 - 442)})` });
    attr(S.low, { transform: `translate(${f(dx + (LIPS.mirror ? -4 : 4) * LIPS.wave)},${f(yL - Gm.g * 0.5 - 440)})` });
    attr(S.mush, { transform: `translate(${f(dx)},${f((yU + yL) / 2 - 441)})` });
  }
  function lipsDraw() {
    const C = cheeks(), B = C.B, L = LIPS;
    attr(B.band, { opacity: L.on ? 1 : 0 });
    if (!L.on) { attr(B.slit, { display: 'none' }); return; }
    const Gm = lipGeo(), { x0, x1, ym, TU, TL } = Gm;
    const P = (c) => `C${f(c.c1[0])},${f(c.c1[1])} ${f(c.c2[0])},${f(c.c2[1])}`;
    const sU = Gm.seamU, sL = Gm.seamL, oU = Gm.curve(-Gm.g * 0.45 - TU, -Gm.g * 0.45 - TU), oL = Gm.curve(Gm.g * 0.9 + TL, Gm.g * 0.9 + TL);
    const rev = (c) => ({ c1: c.c2, c2: c.c1 });
    attr(B.up, { d: `M${f(x0)},${f(ym)} ${P(oU)} ${f(x1)},${f(ym)} ${P(rev(sU))} ${f(x0)},${f(ym)}Z` });
    attr(B.low, { d: `M${f(x0)},${f(ym)} ${P(sL)} ${f(x1)},${f(ym)} ${P(rev(oL))} ${f(x0)},${f(ym)}Z` });
    const sh = Gm.curve(Gm.g * 0.9 + TL + 3, Gm.g * 0.9 + TL + 3);
    attr(B.shadow, { d: `M${f(x0 + 10)},${f(ym + 4)} ${P(sh)} ${f(x1 - 10)},${f(ym + 4)}` });
    const h0 = bez(x0, ym, Gm.curve(Gm.g * 0.9 + TL * 0.42, Gm.g * 0.9 + TL * 0.42), x1, ym, 0.32), h1 = bez(x0, ym, Gm.curve(Gm.g * 0.9 + TL * 0.42, Gm.g * 0.9 + TL * 0.42), x1, ym, 0.6);
    attr(B.hi, { d: `M${f(h0.x)},${f(h0.y)} Q${f((h0.x + h1.x) / 2)},${f((h0.y + h1.y) / 2 + 1.5)} ${f(h1.x)},${f(h1.y)}` });
    attr(B.seamU, { d: `M${f(x0)},${f(ym)} ${P(sU)} ${f(x1)},${f(ym)}` });
    const open = Gm.g > 0.6;
    attr(B.seamL, { display: open ? 'inline' : 'none', d: `M${f(x0)},${f(ym)} ${P(sL)} ${f(x1)},${f(ym)}` });
    attr(B.creaseL, { d: `M${f(x0 + 2)},${f(ym + 1)} q-6,-1 -9,-7` });
    attr(B.creaseR, { d: `M${f(x1 - 2)},${f(ym + 1)} q6,-1 9,-7` });
    const sp = bez(x0, ym, sU, x1, ym, 0.82);
    attr(B.stick, { opacity: L.stick > 0.02 ? 1 : 0, transform: `translate(${f(sp.x)},${f(sp.y)}) rotate(-58) translate(0,${f(-40 * (1 - L.stick))})` });
    slitDraw(Gm, open);
  }
  function lipsShut(on, x = 120, y = 430, w = 150, wave = 0, mirror = false) {
    Object.assign(LIPS, { on, x, y, w, wave, mirror }); if (!on) LIPS.gap = 0;
    lipsDraw();
    mouth.visible = !on;
  }
  function slit(gap) { LIPS.gap = gap; lipsDraw(); }
  // Schluck-Beule (Board QfCyh): gleitet von oben an ihren Platz und wandert den Hals hinunter
  const gulpEls = [];
  let gulpOff = null;
  function gulpLump() {
    if (gulpOff) gulpOff();
    const C = cheeks(), dd = $('dynDefs'), lit = C.lit;
    if (!C.gulp) C.gulp = { gl: G.radGrad(dd, [['0', '#FFFFFF', 0.15], ['1', '#FFFFFF', 0]]), sh: G.radGrad(dd, [['0', '#0A060C', 0.45], ['1', '#0A060C', 0]], { cx: 0.5, cy: 0.2, r: 0.5 }) };
    const g = svg('g', { opacity: 0 }); C.root.insertBefore(g, C.lips); gulpEls.push(g);
    const E = (cx, cy, rx, ry, o) => svg('ellipse', Object.assign({ cx, cy, rx, ry }, o), g);
    E(195, 548, 65, 50, { fill: lit });
    E(186, 526, 26, 16, { fill: C.gulp.gl.url });
    E(195, 500, 35, 30, { fill: lit, opacity: 0.45 });
    E(195, 576, 52, 20, { fill: C.gulp.sh.url });
    let gone = false;
    G.tween({ dur: 220, ease: G.curve.out, update: (e) => { if (!gone) attr(g, { opacity: f(Math.min(1, e * 1.6)), transform: `translate(0,${f(-70 * (1 - e))}) translate(195,548) scale(1,${f(lerp(0.7, 1, e))}) translate(-195,-548)` }); } })
      .then(() => G.tween({ dur: 700, ease: G.curve.in, update: (e) => { if (!gone) attr(g, { opacity: f(1 - 0.55 * e), transform: `translate(195,${f(548 + 40 * e)}) scale(${f(1 - 0.22 * e)}) translate(-195,-548)` }); } }));
    gulpOff = () => { if (gone) return; gone = true; gulpOff = null; const o0 = +g.getAttribute('opacity') || 0;
      G.tween({ dur: 160, update: (e) => { attr(g, { opacity: f(o0 * (1 - e)) }); if (e >= 1) g.remove(); } }); };
    return gulpOff;
  }
  // Lippen-Krümel: kommt aus dem Mundwinkel der Kau-Seite, landet auf der Unterlippe und bleibt dort, bis er schluckt
  let lipCrumbN = 0;
  function lipCrumb(side, imgs) {
    if (!window.FOOD || lipCrumbN >= (FC.lipCrumbsMax || 9)) return;
    const C = cheeks(), k = lipCrumbN++, u = side < 0 ? G.rand(0.1, 0.36) : G.rand(0.64, 0.9), W = FC.lipCrumbW || [16, 22];
    const from = bez(lipGeo().x0, lipGeo().ym, lipGeo().seamU, lipGeo().x1, lipGeo().ym, side < 0 ? 0.06 : 0.94);
    const dy = -G.rand(2, 5);
    FOOD.stick({ img: imgs[k % imgs.length], w: G.rand(W[0], W[1]), r: G.rand(-30, 30), spin: side * 300, from, at: () => { const q = lipShelf(u); return { x: q.x, y: q.y + dy }; }, ms: G.rand(200, 260), arc: G.rand(14, 24), layer: C.crumbs });
  }
  function lipCrumbsSuck() { if (window.FOOD) FOOD.release('suck', { to: () => { const Gm = lipGeo(); return { x: (Gm.x0 + Gm.x1) / 2, y: Gm.ym + 6 }; }, ms: 200, step: 22 }); lipCrumbN = 0; }
  // Kloß wandert zur Backe der Kau-Seite
  function lumpAt(from, to, k, pf) {
    const C = cheeks(), e = k * k * (3 - 2 * k), x = lerp(from, to, e), y = 452 + 14 * Math.sin(Math.PI * e) * (Math.abs(to - from) > 1 ? 1 : 0);
    attr(C.lump, { opacity: pf > 0.02 ? 1 : 0, transform: `translate(${f(x)},${f(y)}) scale(${f(0.7 + 0.45 * pf)},${f(0.7 + 0.35 * pf)})` });
  }
  // Augen kneifen beim Zubeißen: Lider gehen zu („Kaut fest“), die Augen-Ebene staucht kurz (CONFIG.food.squint),
  // die Brauen wippen nach unten (CONFIG.food.browDip) – nach ~200 ms zurück zu „Kaut“
  let squintTok = 0;
  function squint(k = 1) {
    const P = eyes.getPlace(), cy = (P.big.y + P.small.y) / 2, tok = ++squintTok, sq = 1 - (1 - (FC.squint || 0.94)) * k, bd = (FC.browDip || 0.05) * k;
    hold('Kaut fest'); G.after(150, () => { if (tok === squintTok && st.phase === 'chew') hold('Kaut'); });
    G.tween({ dur: 220, ease: G.curve.out, update: (e) => { if (tok !== squintTok) return; const v = lerp(sq, 1, e);
      attr(eyes.root, { transform: `translate(0,${f(cy)}) scale(1,${f(v)}) translate(0,${f(-cy)})` }); st.browDip = bd * (1 - e);
      if (e >= 1) { eyes.root.removeAttribute('transform'); if (eyes.root.__ac) delete eyes.root.__ac.transform; st.browDip = 0; } } });
  }
  function squintOff() { squintTok++; eyes.root.removeAttribute('transform'); if (eyes.root.__ac) delete eyes.root.__ac.transform; st.browDip = 0; }
  // weiche Feder ohne Überschwingen (Regel B14 „soft“) als Kurve 0…1 über ms – für das Aufgehen des Mundes
  function softCurve(ms) {
    const [om] = G.SPRING.soft || [10, 1], a = (om * ms) / 1000, den = 1 - (1 + a) * Math.exp(-a);
    return (r) => { const x = clamp(r, 0, 1) * a; return r >= 1 ? 1 : (1 - (1 + x) * Math.exp(-x)) / den; };
  }
  // Band reißt ab / Mund springt auf (js/app.js RIP) – daraus kommt die Form beim Wieder-Aufgehen
  const RIP = [
    [0, [93, 427, 204, 26], 84, -57, 40, [103, 195, 150], [274, 200, 120]],
    [70, [9, 425, 372, 30], 84, -57, 40, [99, 200.7, 142], [276, 202.5, 112]],
    [150, [39, 423, 312, 34], 84, -57, 40, [91, 193, 126], [282, 196, 100]],
    [230, [7, 398, 376, 84], 81.9, -52.8, 32.6, [80, 188, 100], [298, 190, 80]],
    [280, [14, 342, 362, 196], 73, -40, 17.1, [74, 188, 88], [306, 188, 68]],
    [330, [14, 308, 362, 256], 48.5, -22.5, 8.4, [70, 188, 80], [317, 189, 62]],
    [410, [14, 256, 362, 368], 0, 11.4, 14, [68, 186, 76], [318, 188, 60]],
    [520, [14, 256, 362, 354], 0, 0, 0, [68, 186, 76], [318, 188, 60]],
  ];

  // ---------- jedes Bild: Gesichts-Feder, Heranrücken, Wangenröte, Augen, Mund (wie der Haupt-Takt in js/app.js) ----------
  G.onTick((dt) => {
    const fs = { v: face.sy, vel: face.vel };
    if (!(face.holdUntil > G.now)) G.springStep(fs, 1, dt, 30, 0.45); // kurzer Halt beim „HAPPS!“
    face.sy = fs.v; face.vel = fs.vel;
    const fz = { v: face.z, vel: face.zv };
    if (Math.abs(fz.v - st.zoom) > 1e-4 || Math.abs(fz.vel) > 1e-4) { G.springStep(fz, st.zoom, dt, ...(G.SPRING.soft || [10, 1])); face.z = fz.v; face.zv = fz.vel; } else { face.z = st.zoom; face.zv = 0; }
    const sy = (face.sy - face.wob) * face.z, sx = (1 + (1 - face.sy) * 0.6 + face.wob) * face.z;
    faceSvg.style.transform = `translate(195px,420px) scale(${f(sx)},${f(sy)}) translate(-195px,-420px)`;
    gameBlush.a = G.approach(gameBlush.a, st.blushOn ? 1 : 0, dt, 90);
    attr(gameBlush.g, { opacity: f(gameBlush.a), display: gameBlush.a > 0.01 ? 'inline' : 'none' });
    eyes.cheekLimit = mouth.lipR.y - (mouth.jawUp || 0);
    eyes.float = true; eyes.talkK = 0;
    eyes.setBrowLift(0.1 - st.browDip + st.browUp);
    eyes.update(dt);
    mouth.update(dt);
  });

  // ---------- Neustart: alles auf das Startbild (offener Mund, Süßes schwebt, Herzaugen) ----------
  // Laufende Bewegungen werden hart beendet: jede G.tween merkt sich ihren Abmelder, die Zeitgeber werden gelöscht.
  // (Ein beendeter Tween läuft unsichtbar zu Ende, ändert aber nichts mehr; Abläufe mit fl.tween brechen über G.newEpoch ab.)
  const liveTweens = new Set();
  const tween0 = G.tween;
  G.tween = (o) => {
    const rec = { dead: false }, up = o.update;
    const p = tween0(Object.assign({}, o, { update: (e, t) => { if (!rec.dead) up(e, t); } }));
    liveTweens.add(rec);
    p.then(() => liveTweens.delete(rec), () => liveTweens.delete(rec));
    return p;
  };
  let gen = 0;
  function reset() {
    gen++;
    G.newEpoch();
    liveTweens.forEach((r) => { r.dead = true; }); liveTweens.clear();
    G.dropTimers(() => true);
    if (window.FOOD) FOOD.clear();
    bossFxClear();
    gulpEls.splice(0).forEach((g) => g.remove()); gulpOff = null;
    bossWordOff(true);
    LIPS.on = false; LIPS.gap = 0; LIPS.stick = 0; lipsDraw(); attr(cheeks().lump, { opacity: 0 });
    CK.l = CK.r = 0; cheeksSet(); lipCrumbN = 0;
    mouth.visible = true; mouth.lipR = { ...LIP_CALC }; Object.assign(mouth.off, { up: 0, low: 0, tongue: 0, lowX: 0 });
    Object.assign(face, { sy: 1, vel: 0, wob: 0, holdUntil: 0 }); st.zoom = 1; face.z = 1; face.zv = 0;
    squintOff(); st.browUp = 0;
    st.phase = 'rain'; st.blushOn = true;
    hold('Boss-Verliebt');
    G.timeScale = lupe ? LUPE : 1;
  }

  // ---------- der Ablauf (js/app.js bossIntro ab „MAMPF“ bis „Mund wieder auf“), Kau-Schleife je Variante ----------
  async function abspielen(vk) {
    reset();
    const V = VAR[vk], my = gen, fl = G.flow(), done = () => my !== gen;
    const W = (ms) => fl.wait(ms);
    const rain = sweetsHover(160);
    taktStart(vk);
    await W(420); if (done()) return; // kurz das Startbild sehen
    // A · MAMPF: Süßes fliegt in kurzen Bögen in den weit offenen Mund, der Mund holt noch einmal Luft (Vorahnung)
    st.phase = 'munch';
    hold('Verschmitzt'); st.blushOn = false;
    bossWord('MUNCH!', 'SMACK!'); SFX.mampf();
    rain.forEach((o, k) => {
      o.hov = false; const x0 = o.x, y0 = o.y, r0 = o.rot, k0 = o.k, tx = 195 + (x0 - 195) * 0.25, ty = 410 + (k % 3) * 14;
      G.tween({ dur: 170, delay: k * 13, ease: G.curve.in, update: (e) => {
        o.x = lerp(x0, tx, e); o.y = lerp(y0, ty, e) - 46 * Math.sin(e * Math.PI) * (y0 < 380 ? 1 : 0.4); o.k = lerp(k0, 0.55, e); o.rot = r0 + 160 * e;
        if (e > 0.4) intoMouth(o); o.set(); } });
    });
    for (let c = 0; c < 4; c++) G.after(40 + c * 50, () => { if (!done()) { SFX.tick(); G.buzz(6); } });
    { const L0 = { ...mouth.lipR }, p = FC.preOpen || 0.04;
      if (p) G.tween({ dur: 90, delay: 40, ease: G.curve.out, update: (e) => { if (done() || mouth.visible === false) return; const q = p * e; mouth.lipR = { x: L0.x - 7 * q / 0.04, y: L0.y - 14 * q / 0.04, w: L0.w + 14 * q / 0.04, h: L0.h + 28 * q / 0.04 }; } }); }
    await W(150); if (done()) return;
    // A2 · HAPPS! Mund klappt zu: rosa Lippen-Band, Gesicht rückt heran und staucht mit kurzem Halt, Lolli-Stiel, Krümel auf die Lippe
    st.phase = 'chomp';
    hold('Kaut fest');
    const L0 = { ...mouth.lipR };
    await fl.tween({ dur: 120, ease: G.ease.inCubic, update: (e) => {
      mouth.lipR = { x: lerp(L0.x, 33, e), y: lerp(L0.y, 423, e), w: lerp(L0.w, 324, e), h: lerp(L0.h, 34, e) };
      Object.assign(mouth.off, { up: lerp(0, 84, e), low: lerp(0, -57, e), tongue: lerp(0, 40, e) });
    } });
    if (done()) return;
    bossFxClear();
    LIPS.stick = 0; LIPS.gap = 0; lipsShut(true, 120, 430, 150);
    SFX.mmmah(); G.buzz(14);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!done() && st.phase === 'chomp') bossWord('CHOMP!'); }));
    cheeksTo(74, 74, 240, G.ease.outBack);
    st.zoom = FC.chewZoom || 1;
    if (FC.happsSquash < 1) { face.sy = FC.happsSquash; face.vel = 0; face.holdUntil = G.now + (FC.happsHoldMs || 50); }
    G.tween({ dur: 200, ease: G.curve.pop, update: (e) => { if (!done() && LIPS.on) { LIPS.stick = e; lipsDraw(); } } });
    for (let n = 0; n < (FC.happsCrumbs || 2); n++) [-1, 1].forEach((sd) => G.after(n * 60, () => { if (!done()) lipCrumb(sd, EATEN); }));
    await W(240); if (done()) return;
    // A3/A4 · KAU, KAU! – hier unterscheiden sich die Varianten (Anzahl, Dauer und Kraft der Kauer, Krümel je Biss)
    st.phase = 'chew'; st.chew0 = G.now;
    bossWord('CHEW, CHEW!');
    hold('Kaut');
    const MS = V.ms, KS = V.k, PF = FC.cheekPuff || 26, TH = FC.cheekThin || 12;
    let lumpX = 195;
    for (let c = 0; c < MS.length && !done(); c++) {
      const side = c % 2 ? 1 : -1, sk = KS[c] == null ? 1 : KS[c], from = lumpX, to = side < 0 ? 104 : 286; let bit = false;
      await fl.tween({ dur: MS[c], ease: G.ease.linear, update: (_, r) => { // linear = nur der Zeitgeber, die Form steckt in der Kau-Kurve
        const k = FOOD.chewK(r) * sk, bu = FOOD.bulgeK(r) * sk, x = 120 - 10 * k, y = 430 + 6 * k, w = 150 + 20 * k;
        LIPS.gap = 18 * k; if (c === 1) LIPS.stick = Math.max(0, 1 - r / 0.45);
        lipsShut(true, x, y, w, Math.min(1, Math.max(k, bu * 0.6)), side > 0);
        face.wob = 0.02 * k * side;
        CK.l = 74 + (side < 0 ? PF : -TH) * bu; CK.r = 74 + (side < 0 ? -TH : PF) * bu; cheeksSet(); // eine Backe dick, die andere schmal
        lumpAt(from, to, Math.min(1, r / 0.55), 0.35 + 0.65 * bu); // der Kloß rollt zur Kau-Backe
        if (!bit && r >= 0.7) { bit = true; face.vel -= (FC.chewKick == null ? 0.7 : FC.chewKick) * sk; squint(sk); bossWordBeat(sk); G.buzz(5);
          SFX.sig.schmatz();
          if (c === 0) SFX.crumble();
          for (let n = 0; n < V.kruemel(c); n++) G.after(n * 45, () => { if (!done()) lipCrumb(side, EATEN); });
          taktBiss(c); }
      } });
      lumpX = to;
    }
    if (done()) return;
    LIPS.stick = 0;
    { const x0 = lumpX; G.tween({ dur: 150, ease: G.curve.in, update: (e) => { if (!done()) lumpAt(x0, 195, e, 1 - e); } }); }
    face.wob = 0; slit(0);
    // A5 · GLUCK! – Krümel werden zurück in den Mund gesaugt, das Gesicht rückt weg, Kloß wandert den Hals hinunter
    st.phase = 'gulp';
    lipCrumbsSuck(); st.zoom = 1;
    await W(150); if (done()) return;
    bossWord('GULP!'); SFX.boing(); G.buzz(20); lipsShut(true, 130, 436, 130);
    hold('Erleichtert');
    eyes.snap(120); G.tween({ dur: 260, ease: G.curve.out, update: (e) => { if (!done()) st.browUp = 0.1 * Math.sin(Math.PI * e); } });
    cheeksTo(0, 0, 120, G.ease.inCubic); gulpLump();
    await W(190); if (done()) return;
    // A6 · Mund wieder auf: Form aus dem Board-Spline RIP, Zeit über eine weiche Feder ohne Überschwingen (CONFIG.food.openMs)
    st.phase = 'open';
    bossWordOff(); lipsShut(false); if (gulpOff) gulpOff();
    { const L1 = { ...mouth.lipR }, O1 = { ...mouth.off }, ms = FC.openMs || 380, E = softCurve(ms), T = 370;
      const SP = (i, j) => { const pts = RIP.slice(2).map((k) => [k[0] - 150, j == null ? k[i] : k[i][j]]); return (t) => G.spline(pts, t); };
      const sx = SP(1, 0), sy = SP(1, 1), sw = SP(1, 2), sh = SP(1, 3), su = SP(2), sl = SP(3), sg = SP(4);
      const d0 = { x: L1.x - sx(0), y: L1.y - sy(0), w: L1.w - sw(0), h: L1.h - sh(0), up: O1.up - su(0), low: O1.low - sl(0), tongue: O1.tongue - sg(0) };
      await fl.tween({ dur: ms, ease: G.ease.linear, update: (_, r) => { const e = E(r), t = e * T, q = 1 - e;
        mouth.lipR = { x: sx(t) + d0.x * q, y: sy(t) + d0.y * q, w: sw(t) + d0.w * q, h: sh(t) + d0.h * q };
        Object.assign(mouth.off, { up: su(t) + d0.up * q, low: sl(t) + d0.low * q, tongue: sg(t) + d0.tongue * q }); } }); }
    if (done()) return;
    mouth.lipR = { ...LIP_CALC }; Object.assign(mouth.off, { up: 0, low: 0, tongue: 0 });
    st.phase = 'rest';
    hold('Boss-Verliebt'); // „Nur noch eins …“
    squintOff(); slit(0);
  }

  // ---------- Takt-Leiste unter der Bühne: je Biss ein Punkt (Größe = Kraft, Lage = Zeitpunkt des Zubeißens) ----------
  const leiste = $('taktLeiste'), lauf = $('taktLauf');
  let taktDots = [], taktT0 = 0, taktDur = 1, taktOn = false;
  function taktBauen(vk) {
    const V = VAR[vk], tot = V.ms.reduce((a, b) => a + b, 0);
    taktDots.forEach((d) => d.remove()); taktDots = [];
    let t = 0;
    V.ms.forEach((ms, c) => {
      const at = t + ms * 0.7, d = document.createElement('i'); d.className = 'biss';
      const s = Math.round(10 + 14 * V.k[c]); d.style.width = d.style.height = s + 'px';
      d.style.left = `calc(${f(4 + 92 * (at / tot))}%)`; leiste.appendChild(d); taktDots.push(d); t += ms;
    });
    $('taktName').textContent = V.kurz;
    $('taktZeit').textContent = `${V.ms.length} Bisse in ${String(Math.round(tot / 10) / 100).replace('.', ',')} s`;
    $('satz').textContent = V.satz;
    lauf.style.transform = 'scaleX(0)';
    taktDur = tot;
  }
  function taktStart() { taktOn = false; lauf.style.transform = 'scaleX(0)'; taktDots.forEach((d) => d.classList.remove('hit')); }
  function taktBiss(c) {
    if (c === 0) { taktOn = true; taktT0 = G.now - VAR[aktiv].ms[0] * 0.7; }
    const d = taktDots[c]; if (!d) return; d.classList.remove('hit'); void d.offsetWidth; d.classList.add('hit');
  }
  G.onTick(() => { if (!taktOn) return; const u = clamp((G.now - taktT0) / taktDur, 0, 1); lauf.style.transform = `scaleX(${f(0.04 + 0.92 * u + (u >= 1 ? 0.04 : 0))})`; if (u >= 1) taktOn = false; });

  // ---------- Bedienung ----------
  const LUPE = 0.3; // Zeitlupe: so viel der echten Geschwindigkeit
  let lupe = false, aktiv = 'A', gespielt = false;
  const KEY = 'labor-wahl', ID = 'boss-kauen';
  const wahlLesen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const wahlSchreiben = (v) => { try { const w = wahlLesen(); w[ID] = v; localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) { /* ohne Speicher: dann eben nicht */ } };
  const tabs = [...document.querySelectorAll('.reiter button')];
  function anzeigen() {
    const gem = wahlLesen()[ID] || '';
    tabs.forEach((b) => { const v = b.dataset.v, on = v === aktiv; b.classList.toggle('an', on); b.setAttribute('aria-selected', on); b.classList.toggle('gemerkt', gem === VAR[v].name); });
    const gb = $('gefaellt'), mein = gem === VAR[aktiv].name;
    gb.classList.toggle('gemerkt', mein); gb.setAttribute('aria-pressed', mein);
    gb.querySelector('span').textContent = mein ? `Gemerkt: ${aktiv}` : 'Das gefällt mir';
  }
  function fertig() { $('nochmal').querySelector('span').textContent = 'Nochmal abspielen'; }
  let bereit = false; // erst nach dem Vorwärmen (unter 1 s nach dem Laden)
  function los() { if (!bereit) return; gespielt = true; fertig(); insBild(); G.guard(abspielen(aktiv)); }
  tabs.forEach((b) => b.addEventListener('click', () => { aktiv = b.dataset.v; taktBauen(aktiv); anzeigen(); los(); }));
  $('nochmal').addEventListener('click', los);
  $('miniNochmal').addEventListener('click', (e) => { e.stopPropagation(); los(); });
  $('buehne').addEventListener('click', los);
  $('buehne').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); los(); } });
  $('gefaellt').addEventListener('click', () => { wahlSchreiben(VAR[aktiv].name); anzeigen(); });
  $('tonBtn').addEventListener('click', () => { const on = !SFX.istAn(); SFX.setAn(on); const b = $('tonBtn'); b.classList.toggle('an', on); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Ton an' : 'Ton aus'; b.querySelectorAll('.welle').forEach((w) => { w.style.display = on ? '' : 'none'; }); });
  $('lupeBtn').addEventListener('click', () => { lupe = !lupe; G.timeScale = lupe ? LUPE : 1; const b = $('lupeBtn'); b.classList.toggle('an', lupe); b.setAttribute('aria-pressed', lupe); });
  // Computer: Tasten 1 / 2 / 3 wählen, Leertaste spielt nochmal
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const m = { 1: 'A', 2: 'B', 3: 'C', a: 'A', b: 'B', c: 'C' }[e.key.toLowerCase ? e.key.toLowerCase() : e.key];
    if (m) { aktiv = m; taktBauen(aktiv); anzeigen(); los(); }
    else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); los(); }
  });
  // „Weniger Bewegung“ am Gerät: nur ein Hinweis, die Bewegung läuft trotzdem
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('rmHinweis').hidden = false; } catch (e) { /* egal */ }

  // Bühne auf die Größe der Fläche bringen: Ausschnitt y 84 … 724 des 390 × 844-Bildes (Brauen bis Laut-Wort)
  const CROP = { y0: 84, h: 640 };
  const phone = $('phone'), buehne = $('buehne'), wrap = buehne.parentNode;
  // Handy/Tablet: die Bühne wird so groß, dass sie samt Takt-Leiste und Knöpfen unten ganz ins Fenster passt (das Laut-Wort
  // unten rechts darf nie hinter den Knöpfen liegen, die Takt-Punkte sieht man beim Zuschauen).
  // Kurze Fenster (Handy-Browser mit Leisten, kleine Handys): reicht der Platz unter Titel und Frage nicht für eine gut
  // große Bühne, dann wird sie so groß, dass Reiter + Bühne + Takt + Knöpfe zusammen passen – beim Abspielen rückt die Seite
  // dann von selbst so weit hoch, dass alles davon zu sehen ist (siehe insBild).
  // Fensterhöhe = die KLEINE Höhe (mit eingeblendeten Browser-Leisten): ändert sich beim Scrollen nicht, die Bühne springt nicht.
  const hoeheMess = document.createElement('div');
  hoeheMess.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(hoeheMess);
  const fensterH = () => Math.min(innerHeight, hoeheMess.offsetHeight || innerHeight);
  const reiterEl = document.querySelector('.reiter');
  function hoehePassen() {
    if (innerWidth >= 960) { wrap.style.width = ''; return; }
    const H = fensterH(), top = wrap.getBoundingClientRect().top + scrollY, fuss = ($('nochmal').parentNode.getBoundingClientRect().height || 80) + leiste.getBoundingClientRect().height + 10;
    const cs = getComputedStyle(wrap.parentNode), voll = wrap.parentNode.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let w = (H - top - fuss - 6) * 390 / CROP.h;
    if (w < 300) { const ab = reiterEl.getBoundingClientRect().height + 10 + 8; w = (H - ab - fuss - 6) * 390 / CROP.h; } // ohne Titel im Bild
    wrap.style.width = Math.round(clamp(w, 220, voll)) + 'px';
  }
  // beim Abspielen: liegt die Bühne (oder ihre Takt-Leiste) nicht ganz im Bild, rückt die Seite weich so weit, dass die Reiter oben stehen
  function insBild() {
    if (innerWidth >= 960) return;
    const k = $('nochmal').parentNode.getBoundingClientRect().top, b = buehne.getBoundingClientRect(), l = leiste.getBoundingClientRect();
    if (b.top >= 0 && l.bottom <= k + 1) return;
    const ziel = Math.max(0, reiterEl.getBoundingClientRect().top + scrollY - 8);
    try { window.scrollTo({ top: ziel, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, ziel); }
  }
  function passen() { const k = buehne.clientWidth / 390; phone.style.transform = `scale(${k}) translate(0,${-CROP.y0}px)`; }
  if (window.ResizeObserver) new ResizeObserver(passen).observe(buehne);
  window.addEventListener('resize', () => { hoehePassen(); passen(); });
  hoehePassen(); passen();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { hoehePassen(); passen(); }); // Kopf-Höhe steht erst mit den Schriften fest

  // Start: gemerkte Wahl vorauswählen, Startbild zeigen (noch ohne Ton: der kommt mit dem ersten Tippen)
  const gem = wahlLesen()[ID];
  const start = Object.keys(VAR).find((v) => VAR[v].name === gem);
  if (start) aktiv = start;
  taktBauen(aktiv); anzeigen();
  if (window.FOOD) FOOD.warm();
  if (SFX.vorladen) SFX.vorladen(); // Töne schon jetzt entpacken (sonst ruckelt das erste Tippen kurz)
  // Bilder des Mundes (vorgebackene Ränder) und der Augen vorab laden, damit beim ersten Abspielen nichts nachlädt
  const geladen = [];
  try { const B = window.BAKED || {}, dir = B.dir || 'assets/baked/'; [...new Set([...(B.mouths || []).flatMap((m) => [m.under, m.over]), ...(B.eyes || []).flatMap((e) => [e.behind, e.ball]), ...Object.values(B.files || {})])]
    .forEach((n) => { if (!n) return; const im = new Image(); im.src = dir + n; if (im.decode) geladen.push(im.decode().catch(() => { /* egal */ })); }); } catch (e) { /* egal */ }
  Object.values(ART).forEach((a) => { const im = new Image(); im.src = a.src; if (im.decode) geladen.push(im.decode().catch(() => { /* egal */ })); }); // Süßes + Krümel
  if (document.fonts && document.fonts.load) geladen.push(document.fonts.load('40px Anton', 'KAU').catch(() => { /* egal */ }));
  // Vorwärmen (wie die App es während „Danke“ tut): einmal unsichtbar und ohne Ton durchspielen, damit das erste echte
  // Abspielen nicht ruckelt (große Verläufe, Krümel-Bilder, Schrift werden dabei einmal gezeichnet)
  phone.style.opacity = '0.001';
  (async () => {
    await Promise.race([Promise.all(geladen), new Promise((r) => setTimeout(r, 1500))]); // erst alles entpacken (sonst ruckelt das erste Abspielen)
    const tonWar = SFX.istAn(); SFX.setAn(false); G.vibrateOff = true;
    // echt gezeichnet (nicht vorgespult: beim Vorspulen zeichnet der Browser keine Bilder), dreifach schnell, kaum sichtbar
    try { const p = G.guard(abspielen('C')); G.timeScale = 3; await Promise.race([p, new Promise((r) => setTimeout(r, 3000))]); } catch (e) { /* egal */ }
    G.paused = false; SFX.setAn(tonWar); G.vibrateOff = false;
    reset(); sweetsHover(0); taktStart();
    bereit = true; $('laden').classList.add('weg');
    phone.style.transition = 'opacity 220ms cubic-bezier(.2,.8,.2,1)'; phone.style.opacity = '1';
  })();
  // für Tests von außen (Bildschirmfotos)
  window.LABOR = { abspielen: (v) => { aktiv = v; taktBauen(v); anzeigen(); los(); }, st, VAR, get phase() { return st.phase; } };
})();
