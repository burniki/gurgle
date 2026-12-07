// Probe „Taste federt zurück“: drei Arten, wie eine Zifferntaste beim Loslassen zurückgeht.
// Das Eindrücken ist bei allen gleich (wie heute in der App). Nur das Loslassen unterscheidet sich.
// Alle drei laufen über dieselbe Rechnung (jedes Bild nur „transform: scale“), damit nur die Bewegung verglichen wird.
(function () {
  'use strict';

  // ===================== Werte zum Vergleichen =====================
  // Eindrücken (alle Varianten gleich, genau wie heute): auf 0,96 in 90 ms mit --e-out
  const DRUCK = { tiefe: 0.96, ms: 90, kurve: [0.2, 0.8, 0.2, 1] };

  // Loslassen je Variante. Diese Zahlen gehören später in die App, wenn Agim eine Variante wählt.
  const VARIANTEN = {
    // A · So wie jetzt: zurück auf 1 in 90 ms mit --e-out, kein Überschwingen (css/style.css 193)
    A: { name: 'So wie jetzt', art: 'kurve', ms: 90, kurve: [0.2, 0.8, 0.2, 1] },
    // B · Kleiner Hüpfer: 240 ms (--t-base) mit einer Pop-Kurve: ein einziger schneller Hüpfer, dann sitzt die Taste.
    //   Achtung: die App-Kurve --e-pop (.3,1.5,.5,1) käme bei dieser kleinen Taste nur bis 1,003, also unsichtbar.
    //   Darum dieselbe Form mit stärkerem Schwung (y1 3,6 statt 1,5): Spitze etwa 1,036 nach gut 80 ms, ruhig nach 0,2 s.
    //   Auf der 64 Punkte breiten Taste ist sie dann an jeder Seite gut 1 Punkt größer.
    //   (Prüfung 7.12.: vorher 2,6 mit Spitze 1,02. Das lag nur einen halben Punkt neben C und fühlte sich fast gleich an.)
    B: { name: 'Kleiner Hüpfer', art: 'kurve', ms: 240, kurve: [0.3, 3.6, 0.5, 1] },
    // C · Weiche Feder: echte Feder wie G.springStep in der App.
    //   Mit der App-Feder „playful“ unverändert (Kraft 16, Dämpfung 0,75, Start in Ruhe) käme die Taste nur bis 1,001, also unsichtbar.
    //   Darum: weichere Kraft 12 (langsamer als B), Dämpfung 0,3 und ein Schwung beim Loslassen
    //   (1,2 pro Sekunde bei voll gedrückter Taste, wie eine gespannte Feder).
    //   Ergebnis: Spitze etwa 1,055 nach 150 ms, dann sichtbar unter 1 (0,98), noch ein kleiner Nachwackler (1,007),
    //   nach etwa 0,75 s ruhig. Jederzeit unterbrechbar: ein neuer Tipp drückt vom aktuellen Wert aus ein.
    //   (Prüfung 7.12.: vorher Kraft 16, Dämpfung 0,4, Schwung 1,1. Das wackelte nicht sichtbar nach, obwohl der Satz es verspricht.)
    C: { name: 'Weiche Feder', art: 'feder', omega: 12, zeta: 0.3, schwung: 1.2 },
  };
  const FLASH_MS = 520;    // so lange bleibt grün oder rot stehen (app.js flashKey)
  const ZEITLUPE = 4;      // Zeitlupe: alles 4 Mal langsamer
  const SPEICHER = 'labor-wahl'; // localStorage: { "taste-loslassen": "B" }
  const ID = 'taste-loslassen';

  // ===================== Zustand =====================
  let variante = 'A';
  let zeit = 1;            // 1 = echt, 4 = Zeitlupe
  let tonAn = true;
  const $ = (id) => document.getElementById(id);
  const kp = $('kp'), taps = $('taps'), aufgabe = $('aufgabe');
  const kurven = {};       // fertige Kurven-Funktionen (gemerkt)
  const kurve = (k) => kurven[k.join()] || (kurven[k.join()] = G.bezier(k[0], k[1], k[2], k[3]));

  // ===================== Ton (sfx_press wie in der App) =====================
  // Über eine Webseite (http) spielt der Ton über Web Audio (kurze Verzögerung). Aus einem Ordner (file://)
  // darf die Seite keine Dateien „holen“, dann spielen kleine Audio-Elemente den Ton.
  const Ton = (function () {
    const DATEI = { press: 'assets/sfx/sfx_press.mp3', tick: 'assets/sfx/sfx_tick.mp3' };
    const LAUT = { press: 0.55, tick: 0.35 }; // Lautstärken wie js/sound.js
    const ausOrdner = location.protocol === 'file:';
    let ctx = null; const roh = {}, puffer = {}, pool = {};
    if (!ausOrdner && window.fetch) Object.keys(DATEI).forEach((n) => { roh[n] = fetch(DATEI[n]).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); });
    // beim ersten Finger: Ton freigeben (iPhone) und Geräusche vorbereiten
    function wecken() {
      if (ausOrdner || ctx) { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ctx = new AC(); } catch (e) { ctx = null; return; }
      Object.keys(DATEI).forEach((n) => roh[n] && roh[n].then((ab) => ab && ctx.decodeAudioData(ab.slice(0), (b) => { puffer[n] = b; }, () => {})));
    }
    function element(n) {
      const p = pool[n] || (pool[n] = { i: 0, a: [] });
      if (p.a.length < 5) { const a = new Audio(DATEI[n]); a.preload = 'auto'; a.volume = LAUT[n]; p.a.push(a); return a; }
      p.i = (p.i + 1) % p.a.length; return p.a[p.i];
    }
    function spiel(n) {
      if (!tonAn) return;
      try {
        if (ctx && puffer[n]) { const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = LAUT[n]; s.buffer = puffer[n]; s.connect(g).connect(ctx.destination); s.start(); return; }
        const a = element(n); a.currentTime = 0; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { /* Ton ist nie wichtig genug für einen Fehler */ }
    }
    return { wecken, spiel };
  })();

  // ===================== Tastenfeld bauen (Maße wie js/app.js buildKeypad) =====================
  const tasten = {}; // Ziffer → { el, v, vel, art, … }
  // am PC etwas größer; auf sehr schmalen Handys (unter 370 Punkte) etwas kleiner, damit nichts über den Rand ragt
  function einheit() {
    if (matchMedia('(min-width: 960px)').matches) return 1.3;
    return Math.min(1, (document.documentElement.clientWidth - 28) / 342);
  }
  function bauen() {
    const u = einheit();
    document.documentElement.style.setProperty('--u', u);
    const gap = 6, PAD_W = 342, w = (PAD_W - 4 * gap) / 5; // ohne Löschtaste: 5 Tasten je Reihe, 6 Punkte Abstand
    kp.style.width = PAD_W * u + 'px'; kp.style.height = 120 * u + 'px';
    const reihe = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 0]];
    reihe.forEach((r, ri) => r.forEach((d, i) => {
      let t = tasten[d];
      if (!t) {
        const b = document.createElement('button');
        b.className = 'key'; b.type = 'button'; b.textContent = d; b.dataset.d = d;
        kp.appendChild(b);
        t = tasten[d] = { el: b, d, v: 1, vel: 0, art: null, unten: false };
        anfassen(t);
      }
      const s = t.el.style;
      s.left = i * (w + gap) * u + 'px'; s.top = ri * 64 * u + 'px';
      s.width = w * u + 'px'; s.height = 56 * u + 'px';
      s.borderRadius = 18 * u + 'px'; s.fontSize = 22 * u + 'px';
    }));
  }

  // ===================== Bewegung: ein Bild nach dem anderen =====================
  let laeuft = false, zuletzt = 0;
  function anstossen() { if (!laeuft) { laeuft = true; zuletzt = performance.now(); requestAnimationFrame(bild); } }
  function setzen(t) { t.el.style.transform = t.v === 1 ? '' : 'scale(' + t.v.toFixed(4) + ')'; }
  function bild(jetzt) {
    const dt = Math.max(0, Math.min(64, jetzt - zuletzt)) / zeit; zuletzt = jetzt;
    let aktiv = false;
    for (const d in tasten) {
      const t = tasten[d];
      if (t.art === 'kurve') {
        t.t += dt;
        const p = Math.min(1, t.t / t.ms);
        t.v = t.von + (t.nach - t.von) * t.f(p);
        if (p >= 1) { t.v = t.nach; t.art = null; }
        setzen(t); aktiv = aktiv || !!t.art;
      } else if (t.art === 'feder') {
        G.springStep(t, 1, dt, t.omega, t.zeta);
        if (Math.abs(t.v - 1) < 0.0004 && Math.abs(t.vel) < 0.004) { t.v = 1; t.vel = 0; t.art = null; }
        setzen(t); aktiv = aktiv || !!t.art;
      }
      if (window.__spur && t.art !== undefined) window.__spur(t, jetzt); // nur für den Test: Verlauf mitschreiben
    }
    if (aktiv) requestAnimationFrame(bild); else laeuft = false;
  }
  function kurveStarten(t, nach, ms, k) { t.art = 'kurve'; t.von = t.v; t.nach = nach; t.ms = ms; t.f = kurve(k); t.t = 0; t.vel = 0; anstossen(); }

  // Drücken: immer vom aktuellen Wert aus (auch mitten im Zurückfedern)
  function druecken(t) { t.unten = true; kurveStarten(t, DRUCK.tiefe, DRUCK.ms, DRUCK.kurve); }
  // Loslassen: je nach Variante
  function loslassen(t) {
    if (!t.unten) return; t.unten = false; // pointerup und pointerleave kommen oft beide: nur einmal loslassen
    const V = VARIANTEN[variante];
    if (V.art === 'kurve') { kurveStarten(t, 1, V.ms, V.kurve); return; }
    // Feder: Schwung passend dazu, wie tief die Taste gerade drin ist (halb gedrückt = halber Schwung)
    t.art = 'feder'; t.omega = V.omega; t.zeta = V.zeta;
    t.vel = V.schwung * Math.max(0, 1 - t.v) / (1 - DRUCK.tiefe);
    anstossen();
  }

  // ===================== Farbe wie im Spiel (grün richtig, rot falsch) =====================
  function flash(t, cls) {
    clearTimeout(t.ft); t.el.classList.remove('ok', 'bad');
    t.el.classList.add(cls);
    t.ft = setTimeout(() => t.el.classList.remove(cls), FLASH_MS * zeit);
  }

  // ===================== Kleine Aufgabe: „Tippe 5 6 2“ =====================
  const slots = [...aufgabe.querySelectorAll('.slot')];
  let ziel = [], pos = 0;
  function neueAufgabe() {
    const alt = ziel.join('');
    do { ziel = [1 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 10), Math.floor(Math.random() * 10)]; } while (ziel.join('') === alt);
    pos = 0; zeigen();
  }
  function zeigen() { slots.forEach((s, i) => { s.textContent = ziel[i]; s.classList.toggle('drin', i < pos); s.classList.toggle('jetzt', i === pos); }); }
  function ziffer(t, auto) {
    if (auto) { flash(t, 'ok'); return; } // Vorführung: tippt immer richtig
    if (pos >= ziel.length) return;
    if (t.d === ziel[pos]) { flash(t, 'ok'); pos++; zeigen(); if (pos >= ziel.length) setTimeout(neueAufgabe, 650 * zeit); }
    else flash(t, 'bad');
  }

  // ===================== Finger und Tastatur =====================
  function anfassen(t) {
    const b = t.el;
    b.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault(); Ton.wecken();
      druecken(t); Ton.spiel('press'); ziffer(t, false);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => loslassen(t)));
    b.addEventListener('contextmenu', (e) => e.preventDefault()); // langes Drücken am Handy: kein Menü
  }
  // am PC: Zifferntasten der Tastatur drücken die Tasten auch
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^[0-9]$/.test(e.key)) return;
    const t = tasten[+e.key]; if (!t) return;
    Ton.wecken(); druecken(t); Ton.spiel('press'); ziffer(t, false);
  });
  document.addEventListener('keyup', (e) => { if (/^[0-9]$/.test(e.key) && tasten[+e.key]) loslassen(tasten[+e.key]); });

  // ===================== Vorführung („Nochmal abspielen“) =====================
  let lauf = 0;
  const warten = (ms) => new Promise((r) => setTimeout(r, ms * zeit));
  function kreis(t) {
    const kr = t.el.getBoundingClientRect(), br = taps.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'tap';
    d.style.left = kr.left - br.left + kr.width / 2 + 'px'; d.style.top = kr.top - br.top + kr.height / 2 + 'px';
    d.style.animationDuration = 0.45 * zeit + 's';
    taps.appendChild(d); setTimeout(() => d.remove(), 500 * zeit);
  }
  async function tippen(d, halten, nr) {
    const t = tasten[d]; if (nr !== lauf) return;
    kreis(t); druecken(t); Ton.spiel('press'); ziffer(t, true);
    await warten(halten); loslassen(t);
  }
  // leerer Text = Ansage ausblenden; der alte Text bleibt dabei stehen, bis er weg ist (sonst blinkt kurz nur der Punkt)
  function ansage(tx) { if (tx) $('ansageTx').textContent = tx; aufgabe.classList.toggle('vorf', !!tx); }
  async function vorfuehren() {
    const nr = ++lauf;
    for (const d in tasten) loslassen(tasten[d]);
    const ok = () => nr === lauf;
    ansage('Ruhig tippen'); await warten(350);
    for (const d of [5, 6, 2]) { if (!ok()) return; await tippen(d, 110, nr); await warten(520); }
    if (!ok()) return; ansage('Schnell tippen'); await warten(450);
    for (const d of [1, 2, 3, 4, 5, 4, 3]) { if (!ok()) return; await tippen(d, 55, nr); await warten(125); }
    await warten(550);
    if (!ok()) return; ansage('Zweimal dieselbe Taste'); await warten(450);
    await tippen(8, 70, nr); await warten(70); await tippen(8, 70, nr);
    await warten(900);
    if (ok()) ansage('');
  }

  // ===================== Varianten-Leiste, Schalter, Merken =====================
  const tabs = [...document.querySelectorAll('#tabs button')];
  const saetze = [...document.querySelectorAll('#saetze li')];
  const plate = document.querySelector('#tabs .plate');
  function waehlen(v, abspielen) {
    variante = v;
    const i = 'ABC'.indexOf(v);
    plate.style.transform = 'translateX(' + i * 100 + '%)';
    tabs.forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    saetze.forEach((li) => li.classList.toggle('on', li.dataset.v === v));
    merkAnzeige();
    if (abspielen) vorfuehren();
  }
  tabs.forEach((b) => b.addEventListener('click', () => { if (b.dataset.v === variante) return; Ton.wecken(); Ton.spiel('tick'); waehlen(b.dataset.v, true); }));
  saetze.forEach((li) => li.addEventListener('click', () => { if (li.dataset.v !== variante) { Ton.spiel('tick'); waehlen(li.dataset.v, true); } }));
  $('nochmal').addEventListener('click', () => { Ton.wecken(); vorfuehren(); });
  $('zeitlupe').addEventListener('click', (e) => {
    zeit = zeit === 1 ? ZEITLUPE : 1;
    const b = e.currentTarget; b.classList.toggle('on', zeit > 1); b.setAttribute('aria-pressed', zeit > 1);
    document.documentElement.style.setProperty('--t-short', 150 * zeit + 'ms'); // Farbwechsel der Taste auch langsamer
    Ton.spiel('tick');
  });
  $('ton').addEventListener('click', (e) => {
    tonAn = !tonAn; const b = e.currentTarget; b.classList.toggle('on', tonAn); b.setAttribute('aria-pressed', tonAn);
    if (tonAn) { Ton.wecken(); Ton.spiel('tick'); }
  });

  function lesen() { try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch (e) { return {}; } }
  function merkAnzeige() {
    const w = lesen()[ID];
    tabs.forEach((b) => b.classList.toggle('gewaehlt', b.dataset.v === w));
    const g = $('gemerkt');
    if (w && VARIANTEN[w]) { $('gemerktTx').textContent = 'Gemerkt: ' + w + ' · ' + VARIANTEN[w].name; g.classList.add('da'); }
    else g.classList.remove('da');
  }
  $('mag').addEventListener('click', () => {
    const alle = lesen(); alle[ID] = variante;
    try { localStorage.setItem(SPEICHER, JSON.stringify(alle)); } catch (e) { /* privates Fenster: dann eben nur jetzt */ }
    merkAnzeige();
  });

  // Hinweis, falls das Gerät „weniger Bewegung“ wünscht (die Probe zeigt die Bewegung trotzdem)
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('rmHinweis').hidden = false; } catch (e) { /* egal */ }

  // ===================== Start =====================
  bauen();
  let bauT = 0; addEventListener('resize', () => { clearTimeout(bauT); bauT = setTimeout(bauen, 120); });
  neueAufgabe();
  const gemerkt = lesen()[ID];
  waehlen(VARIANTEN[gemerkt] ? gemerkt : 'A', false);
  setTimeout(vorfuehren, 700); // beim Öffnen einmal vorführen
  window.__probe = { VARIANTEN, tasten, waehlen, vorfuehren, druecken, loslassen }; // nur für den Test
})();
