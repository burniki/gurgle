// Probier-Labor „Wie der Karies-Boss kaut“ · Töne
// Die Geräusche sind 1:1 aus der App übernommen (js/sound.js): erzeugte Töne (tone, noise, nz, vtone) mit denselben Zahlen,
// dazu die echten Aufnahmen (Krümeln, Tick, Boing, Gurgels „Mampf!“ und „Mmmah“) aus js/ton-daten.js.
// Anders als in der App wird nichts nachgeladen (fetch), damit die Probe auch aus einem einfachen Ordner ohne Server klingt.
(function () {
  let ctx = null;
  let an = true; // Ton an/aus (Schalter auf der Seite)
  const S = (window.SFX = {});

  function shared() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    return ctx;
  }
  // iPhones geben Ton erst nach einer Berührung frei – bei jeder Berührung freischalten (wie in der App)
  const unlock = () => {
    const c = shared(); if (!c) return;
    if (c.state !== 'running') { try { c.resume(); } catch (e) { /* egal */ } }
    try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { /* egal */ }
    vorbereiten();
  };
  ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  function ac() {
    if (!an) return null;
    const c = shared(); if (!c) return null;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) { /* egal */ } }
    return c;
  }
  S.setAn = (v) => { an = !!v; };
  S.istAn = () => an;

  // ---------- Aufnahmen (aus Daten entpacken, einmal) ----------
  const puffer = {};
  let bereit = false;
  // Text-Daten in Bytes umwandeln (kostet am Handy spürbar Zeit, deshalb schon beim Laden und nicht erst beim ersten Tippen)
  const bytes = (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
  function entpacken(c) {
    Object.entries(window.TON_DATEN).forEach(([k, b64]) => {
      if (puffer[k]) return;
      try { c.decodeAudioData(bytes(b64), (b) => { puffer[k] = b; }, () => { /* egal: dann der erzeugte Ersatz-Ton */ }); } catch (e) { /* egal */ }
    });
  }
  // Beim Laden: ohne Lautsprecher entpacken (stummer Rechen-Ton-Kasten, braucht kein Tippen und meldet keine Warnung).
  // So ruckelt das erste Abspielen nicht, und „Mampf!“ ist schon beim ersten Tippen fertig.
  S.vorladen = () => {
    if (!window.TON_DATEN) return;
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!Off) return;
    try { entpacken(new Off(1, 1, 44100)); } catch (e) { /* egal: dann beim ersten Tippen */ }
  };
  // beim ersten Tippen: was beim Laden nicht geklappt hat, jetzt mit dem echten Ton-Kasten entpacken
  function vorbereiten() {
    if (bereit) return; const c = shared(); if (!c || !window.TON_DATEN) return; bereit = true;
    entpacken(c);
  }
  // fertige Aufnahme abspielen (true) – sonst false (dann erzeugter Ersatz-Ton wie in der App)
  function spiel(k, vol) {
    const c = ac(), b = puffer[k]; if (!c || !b) return false;
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = vol; s.buffer = b; s.connect(g).connect(c.destination); s.start(); return true;
  }

  // ---------- erzeugte Töne (Kopie aus js/sound.js) ----------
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
  function vtone({ f0, f1, dur, type = 'sine', vol = 0.12, delay = 0, vib = 0, vd = 0, lp = 0 }) {
    const c = ac(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (vib) { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = vib; lg.gain.value = vd; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.05); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = o; if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); out = fl; }
    out.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------- die Geräusche, die der Boss beim Mampfen benutzt (Namen und Lautstärken wie in der App) ----------
  S.tick = () => { if (!spiel('tick', 0.35)) noise({ dur: 0.015, vol: 0.12, freq: 5000, q: 3 }); };
  S.crumble = () => { if (!spiel('crumble', 0.6)) noise({ dur: 0.3, vol: 0.18, freq: 700, q: 0.5 }); };
  S.boing = () => { if (!spiel('boing', 0.4)) { tone({ f0: 180, f1: 520, dur: 0.09, vol: 0.16 }); tone({ f0: 520, f1: 260, dur: 0.18, vol: 0.12, delay: 0.08 }); } };
  // „Mmmah“ beim Zuklappen: in der App spricht Gurgel es selbst (gurgel_39), sonst der erzeugte Ton
  S.mmmah = () => { if (spiel('mmmah', 1)) return; tone({ f0: 160, f1: 210, dur: 0.22, type: 'triangle', vol: 0.12 }); tone({ f0: 210, f1: 140, dur: 0.3, type: 'triangle', vol: 0.1, delay: 0.2 }); };
  // Gurgel ruft „Mampf!“ (gurgel_35)
  S.mampf = () => { spiel('mampf', 1); };
  S.sig = {
    // „hamm“ + „SCHMATZ!“ – feuchtes Schmatzen (je Zubeißen)
    schmatz: (d = 0) => { vtone({ f0: 170, f1: 120, dur: 0.12, type: 'triangle', vol: 0.12, delay: d, lp: 600 }); nz({ dur: 0.16, vol: 0.16, type: 'bandpass', f0: 900, f1: 500, q: 1.6, am: 30, am0: 0.9, delay: d + 0.14 }); nz({ dur: 0.06, vol: 0.12, type: 'bandpass', f0: 1800, q: 3, delay: d + 0.33, att: 0.003 }); },
  };
})();
