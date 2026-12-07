// Kopie von js/sound.js aus der App (nur Kommentare angepasst). Die mp3-Geräusche liefert hier js/toene-daten.js.
// Kleine Geräusche, im Browser erzeugt (keine Sound-Dateien nötig).
// Vorschlag aus der Spezifikation: Tap = Boing, Peel = Kratzen, Abriss = Ratsch, Kiefer auf = "Mmmah".
(function () {
  let ctx = null;
  let enabled = !/[?&]stumm=1/.test(location.search); // ?stumm=1: Test ohne Ton (Tempo-Vergleich)
  const S = (window.SFX = {});

  // EIN gemeinsamer Tonkanal für Geräusche UND Gurgels Stimme (js/voice.js). Handys geben Ton erst nach einer
  // Berührung frei (Tippen + Loslassen) – deshalb bei jeder Berührung freischalten. Die Web-Version legt den Kanal
  // schon beim Tippen auf „Los geht's“ im Passwort-Fenster an (window.__gurgelAC) → Ton ab der ersten Szene.
  function shared() {
    if (!ctx) { try { ctx = window.__gurgelAC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    return ctx;
  }
  const unlock = () => {
    const c = shared(); if (!c) return;
    if (c.state !== 'running') { try { c.resume(); } catch (e) { /* egal */ } }
    try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { /* egal */ } // stiller Ton = Freischalten (iOS)
  };
  ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  S.ctx = shared;
  function ac() {
    if (!enabled) return null;
    const c = shared(); if (!c) return null;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) { /* egal */ } }
    return c;
  }
  S.setEnabled = (v) => { enabled = v; };
  S.isEnabled = () => enabled;

  function tone({ f0, f1, dur, type = 'sine', vol = 0.18, delay = 0 }) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise({ dur, vol = 0.2, freq = 1800, q = 0.8, delay = 0 }) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t);
  }

  S.boing = () => { tone({ f0: 180, f1: 520, dur: 0.09, vol: 0.16 }); tone({ f0: 520, f1: 260, dur: 0.18, vol: 0.12, delay: 0.08 }); };
  S.snore = () => { noise({ dur: 0.7, vol: 0.06, freq: 320, q: 0.7 }); tone({ f0: 90, f1: 70, dur: 0.6, type: 'triangle', vol: 0.05 }); };
  // lautes Einatmen-Schnarchen (knarzig) und flatterndes Ausatmen (Lippe vibriert)
  // Gurgels Geräusche als echte Aufnahme (js/voice.js), sonst die erzeugten Töne
  const gv = (id) => !!(window.Voice && enabled && Voice.noise(id));
  S.snoreIn = () => {
    if (gv('snoreIn')) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime, d = 1.1;
    const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), bp = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + d);
    lfo.frequency.value = 32; lg.gain.value = 0.05; lfo.connect(lg).connect(g.gain);
    bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(bp).connect(g).connect(c.destination); o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
  };
  S.snoreOut = () => {
    if (gv('snoreOut')) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime, d = 0.9;
    const len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), x = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const tt = i / c.sampleRate; x[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.sin(tt * 2 * Math.PI * 26)) * (1 - i / len); }
    const src = c.createBufferSource(); src.buffer = buf;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g = c.createGain(); g.gain.value = 0.12;
    src.connect(lp).connect(g).connect(c.destination); src.start(t);
  };
  S.bubblePop = () => { tone({ f0: 900, f1: 1400, dur: 0.05, vol: 0.12 }); };
  S.boop =() => { tone({ f0: 620, f1: 380, dur: 0.09, vol: 0.14 }); };
  S.squeak = () => { tone({ f0: 900, f1: 1500, dur: 0.08, type: 'triangle', vol: 0.12 }); tone({ f0: 1400, f1: 1000, dur: 0.1, type: 'triangle', vol: 0.1, delay: 0.09 }); }; // Quietsche-Ente (Spielzeug, Spez Y1SOpi)
  S.giggle = () => { if (gv('giggle')) return; [0, 0.09, 0.18, 0.27].forEach((d, i) => tone({ f0: 700 + i * 40, f1: 560 + i * 30, dur: 0.07, type: 'triangle', vol: 0.09, delay: d })); };
  S.press =() => tone({ f0: 420, f1: 300, dur: 0.06, type: 'triangle', vol: 0.1 });
  // Echte Geräusche (fertige Geräusch-Dateien, assets/sfx/*.mp3): werden früh geladen, beim ersten Gebrauch vorbereitet
  const SFX_DIR = 'assets/sfx/', rawS = {}, bufS = {};
  const ALL_S = ['sfx_peel', 'sfx_rip', 'sfx_press', 'sfx_correct', 'sfx_wrong', 'sfx_pop', 'sfx_boing', 'sfx_tick', 'sfx_whoosh', 'sfx_crumble', 'sfx_boop', 'sfx_click', 'sfx_bubble', 'sfx_success', 'sfx_slap', 'sfx_zoom'];
  ALL_S.forEach((n) => { rawS[n] = fetch(SFX_DIR + n + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); });
  const sample = (n) => { const c = shared(); if (!c || !enabled || !rawS[n]) return null; if (bufS[n] === undefined) { bufS[n] = null; rawS[n].then((ab) => ab && c.decodeAudioData(ab.slice(0), (b) => { bufS[n] = b; }, () => {})); } return bufS[n]; };
  sample.init = () => { ALL_S.forEach(sample); };
  // ein fertiges Geräusch abspielen (true) – sonst false (noch nicht geladen → erzeugter Ersatz-Ton)
  const playS = (n, vol = 0.7) => { const c = ac(), b = sample(n); if (!c || !b) return false; const s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g).connect(c.destination); s.start(); return true; };
  // Lautstärken je Geräusch (Zahlen-Tippen leiser, Erfolg deutlich)
  const VOL = { press: 0.55, pop: 0.45, boing: 0.4, tick: 0.35, whoosh: 0.5, crumble: 0.6, boop: 0.6, click: 0.45, bubblePop: 0.55 };
  const FILE = { press: 'sfx_press', pop: 'sfx_pop', boing: 'sfx_boing', tick: 'sfx_tick', whoosh: 'sfx_whoosh', crumble: 'sfx_crumble', boop: 'sfx_boop', click: 'sfx_click', bubblePop: 'sfx_bubble' };
  // erste Berührung: Ton freigeben (Handy) und Geräusche vorbereiten
  setTimeout(() => sample.init(), 400); // gleich nach dem Start vorbereiten, damit das erste Abziehen schon klingt
  S.rip = () => {
    const c = ac(), b = sample('sfx_rip');
    if (c && b) { const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.9; s.buffer = b; s.connect(g).connect(c.destination); s.start(); return; }
    noise({ dur: 0.22, vol: 0.35, freq: 2600, q: 0.6 }); noise({ dur: 0.12, vol: 0.25, freq: 900, delay: 0.05 });
  };
  // Abziehen: das Knister-Geräusch läuft in Schleife, solange gezogen wird – je schneller, desto lauter; danach weich aus
  let peel = null;
  const peelOn = (speed) => {
    const c = ac(), b = sample('sfx_peel'); if (!c || !b) return false;
    if (!peel) {
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0.0001;
      s.connect(g).connect(c.destination); s.start(0, Math.random() * b.duration * 0.5);
      peel = { s, g, t: 0 };
    }
    const target = Math.min(0.9, 0.25 + speed * 0.9);
    peel.g.gain.cancelScheduledValues(c.currentTime); peel.g.gain.setTargetAtTime(target, c.currentTime, 0.04);
    clearTimeout(peel.t);
    peel.t = setTimeout(() => { const p = peel; peel = null; if (!p) return; p.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.06); setTimeout(() => { try { p.s.stop(); } catch (e) { /* aus */ } }, 400); }, 140);
    return true;
  };
  let lastScratch = 0;
  S.scratch = (speed) => {
    if (peelOn(speed)) return;
    const c = ac(); if (!c) return;
    if (c.currentTime - lastScratch < 0.05) return;
    lastScratch = c.currentTime;
    noise({ dur: 0.06, vol: Math.min(0.12, 0.02 + speed * 0.05), freq: 3200, q: 1.4 });
  };
  S.mmmah = () => { if (gv('mmmah')) return; tone({ f0: 160, f1: 210, dur: 0.22, type: 'triangle', vol: 0.12 }); tone({ f0: 210, f1: 140, dur: 0.3, type: 'triangle', vol: 0.1, delay: 0.2 }); };
  let lastYes = 0, lastUps = 0; // „Jaaa!“/„Ups!“ höchstens alle 4 s, sonst nervt es
  S.correct = () => { if (Date.now() - lastYes > 2500 && gv('yes')) lastYes = Date.now(); if (playS('sfx_correct', 0.6)) return; tone({ f0: 660, f1: 660, dur: 0.12, type: 'triangle', vol: 0.12 }); tone({ f0: 990, f1: 990, dur: 0.22, type: 'triangle', vol: 0.12, delay: 0.09 }); };
  S.wrong = () => { if (playS('sfx_wrong', 0.55)) return; tone({ f0: 240, f1: 150, dur: 0.18, type: 'square', vol: 0.05 }); };
  S.crumble = () => noise({ dur: 0.3, vol: 0.18, freq: 700, q: 0.5 });
  S.pop = () => tone({ f0: 300, f1: 700, dur: 0.07, vol: 0.1 });
  S.click = () => { noise({ dur: 0.03, vol: 0.25, freq: 4000, q: 2 }); tone({ f0: 900, f1: 600, dur: 0.05, vol: 0.08 }); };
  S.tick = () => noise({ dur: 0.015, vol: 0.12, freq: 5000, q: 3 });
  S.whoosh = () => noise({ dur: 0.25, vol: 0.12, freq: 1200, q: 0.4 });

  // Echte Geräusche statt erzeugter Töne (Ersatz-Ton nur, solange die Datei noch nicht geladen ist)
  Object.keys(FILE).forEach((k) => { const synth = S[k]; S[k] = (...a) => { if (!playS(FILE[k], VOL[k])) synth(...a); }; });
  S.success = () => { if (!playS('sfx_success', 0.7)) { S.correct(); setTimeout(S.correct, 160); } }; // Runde geschafft
  S.slap = () => { if (!playS('sfx_slap', 0.45)) S.boop(); };                                          // Monster angetippt/„geschlagen“
  S.zoom = () => { if (!playS('sfx_zoom', 0.6)) S.whoosh(); };
  S.whooshSoft = () => { playS('sfx_whoosh', 0.18); }; // Übersicht: Monster durchwischen (leise)                                          // Aufspringen ins Spiel
  S.setFx = () => {}; // (früher: Platzhalter-Töne aus/an – jetzt immer an)

  // ---------- d11 Signature-Moves: je Monster ein eigenes Geräusch, hier im Browser erzeugt (keine Datei, kein Guthaben) ----------
  // Jedes Teil-Geräusch bekommt eine Verzögerung d (Sekunden ab Aufruf). Alle respektieren den Ton-Schalter (ac() = null, wenn aus).
  // Rauschen mit Hüllkurve und Filter (Filter-Typ, Frequenz von f0 nach f1, Güte q); am = Flattern (Hz), am0 = Tiefe 0…1
  function nz({ dur, vol = 0.2, type = 'bandpass', f0 = 1200, f1 = null, q = 1, delay = 0, am = 0, am0 = 0.6, att = 0.008 }) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay, len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) { const tt = i / c.sampleRate, e = am ? 1 - am0 * (0.5 + 0.5 * Math.sin(tt * am * 2 * Math.PI)) : 1; d[i] = (Math.random() * 2 - 1) * e; }
    const src = c.createBufferSource(); src.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl).connect(g).connect(c.destination); src.start(t); src.stop(t + dur + 0.02);
  }
  // Ton mit Vibrato (vib Hz, vd = Tiefe in Hz) – für Kichern, Ballon-Quietschen, Grummeln; lp = Tiefpass (Hz) für weicheren Klang
  function vtone({ f0, f1, dur, type = 'sine', vol = 0.12, delay = 0, vib = 0, vd = 0, lp = 0 }) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (vib) { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = vib; lg.gain.value = vd; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = o; if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); out = fl; }
    out.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  S.sig = {
    // Milchzahn: helles „plopp“ (Zähnchen springt raus/zurück)
    plopp: (d = 0) => { tone({ f0: 260, f1: 980, dur: 0.06, vol: 0.16, delay: d }); tone({ f0: 980, f1: 620, dur: 0.07, type: 'triangle', vol: 0.06, delay: d + 0.05 }); nz({ dur: 0.02, vol: 0.08, f0: 3500, q: 2, delay: d }); },
    // Milchzahn: schüchternes Kichern (hoch, kurz)
    kicher: (d = 0) => { [0, 0.075, 0.15, 0.225].forEach((o, i) => tone({ f0: 1020 + i * 30, f1: 820 + i * 20, dur: 0.06, type: 'triangle', vol: 0.06, delay: d + o })); },
    // Gurgel: Gurgeln (blubbriges Rauschen + kleine Blasen-Töne), dur in Sekunden
    gurgle: (d = 0, dur = 0.8) => {
      nz({ dur, vol: 0.12, type: 'lowpass', f0: 520, f1: 700, q: 2.5, am: 17, am0: 0.85, delay: d, att: 0.04 });
      const n = Math.max(3, Math.round(dur * 9));
      for (let i = 0; i < n; i++) { const fq = 220 + Math.random() * 380; tone({ f0: fq, f1: fq * 1.7, dur: 0.045, vol: 0.05, delay: d + (i / n) * dur * 0.95 }); }
    },
    // Gurgel: kleine Fontäne „pfff“
    pfff: (d = 0) => { nz({ dur: 0.3, vol: 0.14, type: 'bandpass', f0: 2600, f1: 4200, q: 0.9, delay: d, att: 0.02 }); },
    // Knirsch: „krrk“ – kratziges Zähneknirschen (schnelle Knackser im Rauschen)
    krrk: (d = 0) => { nz({ dur: 0.2, vol: 0.2, type: 'bandpass', f0: 1500, f1: 900, q: 1.4, am: 55, am0: 0.95, delay: d }); nz({ dur: 0.12, vol: 0.1, type: 'highpass', f0: 3000, q: 0.7, am: 70, am0: 1, delay: d + 0.03 }); },
    // Knirsch: kurzer frecher Hüpf-„Boing“
    boing: (d = 0) => { tone({ f0: 210, f1: 560, dur: 0.08, vol: 0.12, delay: d }); tone({ f0: 560, f1: 300, dur: 0.12, vol: 0.08, delay: d + 0.07 }); },
    // Schmatz: „knack“ (Keks bricht) – trockener Knacks
    knack: (d = 0) => { nz({ dur: 0.05, vol: 0.28, type: 'highpass', f0: 2400, q: 0.8, delay: d, att: 0.002 }); nz({ dur: 0.08, vol: 0.12, type: 'bandpass', f0: 700, q: 2, delay: d + 0.01, att: 0.002 }); },
    // Schmatz: „hamm“ + „SCHMATZ!“ – feuchtes Schmatzen
    schmatz: (d = 0) => { vtone({ f0: 170, f1: 120, dur: 0.12, type: 'triangle', vol: 0.12, delay: d, lp: 600 }); nz({ dur: 0.16, vol: 0.16, type: 'bandpass', f0: 900, f1: 500, q: 1.6, am: 30, am0: 0.9, delay: d + 0.14 }); nz({ dur: 0.06, vol: 0.12, type: 'bandpass', f0: 1800, q: 3, delay: d + 0.33, att: 0.003 }); },
    // Sabber: Tropfen „plink“
    plink: (d = 0) => { tone({ f0: 1150, f1: 1750, dur: 0.05, vol: 0.12, delay: d }); tone({ f0: 1750, f1: 1500, dur: 0.18, vol: 0.05, delay: d + 0.04 }); },
    // Sabber: langes „schlüüürf“ (Rauschen gleitet nach oben, flattert)
    slurp: (d = 0) => { nz({ dur: 0.45, vol: 0.13, type: 'bandpass', f0: 380, f1: 2200, q: 2.2, am: 24, am0: 0.7, delay: d, att: 0.05 }); },
    // Beißer: „SCHNAPP!“ – zwei Kiefer schlagen trocken zusammen
    snap: (d = 0) => { nz({ dur: 0.03, vol: 0.3, type: 'highpass', f0: 2800, q: 0.7, delay: d, att: 0.002 }); tone({ f0: 180, f1: 90, dur: 0.08, type: 'triangle', vol: 0.16, delay: d }); nz({ dur: 0.025, vol: 0.18, type: 'bandpass', f0: 1900, q: 3, delay: d + 0.045, att: 0.002 }); },
    // Beißer: Grummeln (tief, brummig)
    grumble: (d = 0) => { vtone({ f0: 95, f1: 80, dur: 0.42, type: 'sawtooth', vol: 0.07, delay: d, vib: 11, vd: 12, lp: 420 }); },
    // Mix-Maul: Ratter-Rad – Knackser, die langsamer werden (Abstände in Sekunden)
    ratchet: (d = 0, times = [0, 0.06, 0.12, 0.19, 0.27, 0.37, 0.5]) => { times.forEach((o) => nz({ dur: 0.022, vol: 0.14, type: 'bandpass', f0: 2600, q: 4, delay: d + o, att: 0.002 })); },
    // Mix-Maul: „DING!“
    ding: (d = 0) => { tone({ f0: 1320, f1: 1318, dur: 0.6, vol: 0.12, delay: d }); tone({ f0: 2640, f1: 2636, dur: 0.35, vol: 0.04, delay: d }); },
    // Zwei-Finger: Holz-„klack“ (wie Kastagnetten)
    klack: (d = 0) => { nz({ dur: 0.035, vol: 0.26, type: 'bandpass', f0: 1800, q: 6, delay: d, att: 0.002 }); tone({ f0: 900, f1: 600, dur: 0.05, type: 'triangle', vol: 0.07, delay: d }); },
    // Großmaul: Mini-Fanfare „ta-daa“
    tadaa: (d = 0) => { vtone({ f0: 523, f1: 523, dur: 0.12, type: 'square', vol: 0.05, delay: d, lp: 2200 }); vtone({ f0: 784, f1: 784, dur: 0.38, type: 'square', vol: 0.06, delay: d + 0.13, vib: 6, vd: 9, lp: 2600 }); },
    // Großmaul: Luft raus wie beim Luftballon (quietscht, wird tiefer)
    balloon: (d = 0) => { vtone({ f0: 980, f1: 380, dur: 0.5, type: 'triangle', vol: 0.07, delay: d, vib: 26, vd: 60 }); nz({ dur: 0.45, vol: 0.05, type: 'bandpass', f0: 1600, f1: 900, q: 1, delay: d }); },
    // Großmaul: „hmpf.“ (kurzes Brummen durch die Nase)
    hmpf: (d = 0) => { vtone({ f0: 150, f1: 120, dur: 0.16, type: 'triangle', vol: 0.07, delay: d, lp: 500 }); },
  };
})();
