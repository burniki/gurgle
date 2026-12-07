// Probier-Labor · „Vom LOS GEHT’S ins Gesicht“
// A = echte Aufnahme der App von heute (medien/jetzt.mp4, mit den Tönen, die die App dabei spielt).
// B = Übergabe: das Bildchen der Rundenkarte fliegt als EIN Monster ins Gesicht (Prototyp 1), dann ploppt das Band.
// C = wie B, nach der Landung zwinkert Gurgel kurz (echte Aufnahme des Zwinkerns aus der App), dann ploppt das Band.
// Alle Bewegungen laufen über die Grafikkarte (nur Verschieben, Größe, Deckkraft) und mit den Kurven der App.
(function () {
  'use strict';
  const PROBE = 'rundenstart-uebergabe';  // Name dieser Probe im gemeinsamen Merkzettel „labor-wahl“
  const MERK = 'labor-wahl';              // Speicher-Schlüssel: { probe: gewählte Variante }

  // ---------------- Einstellbare Werte (B und C) ----------------
  const CFG = {
    druckMs: 90,           // LOS GEHT’S drückt sich so schnell ein (Kurve „ankommen“) …
    druckGroesse: 0.94,    // … auf diese Größe …
    losZurueckMs: 240,     // … und federt in dieser Zeit zurück (Kurve „verspielt“)
    inhaltMs: 120,         // Text und Knöpfe der Karte blenden so schnell aus (Kurve „gehen“)
    blattVerzug: 40,       // so viele ms später fährt die Karte selbst los …
    blattMs: 200,          // … und fällt in dieser Zeit nach unten weg (Kurve „gehen“)
    reiseMs: 260,          // die Reise blendet in dieser Zeit aus, darunter kommt der Spiel-Hintergrund (Kurve „ankommen“)
    flugMs: 480,           // so lange fliegt das Monster vom Kartenbildchen ins Gesicht (senkrecht + Größe „ankommen“, waagrecht „Übergabe“)
    bandWegMs: 120,        // das kleine Klebeband des Kartenbildchens geht am Anfang des Flugs weg (es kommt später als Ploppen zurück)
    groesseGleichmaessig: true, // true = das Monster wächst gleichmäßig wie beim Heranfliegen (Größe im Verhältnis), false = wächst gleich am Anfang fast ganz
    hautAb: 0.3, hautBis: 0.85,   // zwischen diesen Anteilen des Flugs blendet die Gesichts-Haut über den Spiel-Hintergrund ein
    zuegeAb: 0.3, zuegeBis: 0.52, // … blenden die großen Augen und Brauen des Gesichts ein (noch während das Monster schnell fliegt)
    kopfWegAb: 0.38, kopfWegBis: 0.75, // … blendet der Kopf des Kartenbildchens aus (Haut, Bäckchen, verschlafene Augen)
    landeMs: 320,          // Landung: Gesicht staucht sich und federt zurück, in dieser Zeit
    landeStauch: [1.04, 0.94], // beim Stauchen: Breite, Höhe (Fußpunkt unten, das Gesicht „setzt auf“)
    landeNach: [0.99, 1.015],  // Nachschwingen: Breite, Höhe
    bandNachLandung: 380,  // B: so viele ms nach der Landung ploppt das Klebeband
    bandMs: 360,           // so lange dauert das Ploppen (Kurve „verspielt“) …
    bandAb: 0.6,           // … es beginnt bei dieser Größe (nie aus 0) …
    bandDreh: -4,          // … und dreht sich aus dieser Schräge (Grad) gerade
    greifbarNach: 60,      // ab so vielen ms nach Beginn des Ploppens ist das Band zu sehen und greifbar
    grussMs: 900,          // C: Zwinkern nach der Landung („Holt Luft“ 150 · „Zwinkert“ 300 · „Holt Luft“ 250 · „Neutral“ 200)
    tickBei: 150,          // C: tick-Ton, wenn Gurgel zwinkert (ms nach Beginn des Grußes)
    jetztGreifbar: 1786,   // A: so viele ms nach dem Tipp war das Band in der App greifbar (Messung aus der Vorarbeit)
    rueckMs: 450,          // „Nochmal abspielen“: so lange steht die Karte erst still da, dann wird LOS gedrückt
  };
  // Töne, die die App heute beim Übergang spielt (mitgeschrieben bei der Aufnahme von A, ms nach dem Tipp)
  const TOENE_A = [[113, 'press'], [114, 'zoom'], [114, 'whoosh'], [453, 'press'], [463, 'bubblePop'], [933, 'bubblePop'], [998, 'sig.pfff'], [1343, 'whoosh']];
  // Texte je Variante
  const V = {
    A: { name: 'A · So wie jetzt', satz: 'So ist es heute: Die Karte fällt weg, kurz siehst du die Startseite mit den Nachbar-Monstern, Gurgel zeigt seinen Trick, erst dann fährt die Kamera ins Gesicht.', soll: 'Band greifbar nach etwa 1,8 s' },
    B: { name: 'B · Übergabe', satz: 'Das kleine Gurgel-Bild auf der Karte fliegt in einem Bogen direkt ins große Gesicht, federt bei der Landung kurz nach, dann klebt das Band.', soll: 'Band greifbar nach etwa 1,0 s' },
    C: { name: 'C · Übergabe + Gruß', satz: 'Wie B, aber nach der Landung zwinkert Gurgel dir kurz zu, erst danach klebt das Band.', soll: 'Band greifbar nach etwa 1,5 s' },
  };

  const $ = (id) => document.getElementById(id);
  const E = BW.E, F = BW.F;
  const el = {
    rahmen: $('rahmen'), reise: $('reise'), blatt: $('blatt'), griff: $('griff'), inhalt: $('inhalt'), los: $('losBild'),
    gesicht: $('gesicht'), haut: $('gesichtHg'), flug: $('flug'), kopf: $('kopf'), kopfBand: $('kopfBand'), zuege: $('zuege'), band: $('band'),
    vJetzt: $('vJetzt'), vZw: $('vZwinkern'), vHw: $('vHinweisWach'), vHn: $('vHinweisNeutral'),
    tippLos: $('tippLos'), tippZurueck: $('tippZurueck'), zustand: $('zustand'), nochmal: $('nochmal'), gefaellt: $('gefaellt'),
    vName: $('vName'), vSatz: $('vSatz'), vSoll: $('vSoll'), vGemessen: $('vGemessen'), gemerkt: $('gemerkt'), gemerktText: $('gemerktText'),
  };
  const VIDEOS = [el.vJetzt, el.vZw, el.vHw, el.vHn];
  // Deckkraft eines sichtbaren Videos: absichtlich knapp unter 1. Bei genau 1 hebt der PC das Video auf eine eigene
  // Bildschirm-Ebene, und genau dieser Wechsel ließ das Bild beim Start des Videos kurz hängen (gemessen 50 bis 80 ms).
  const VIDEO_AN = 0.999;

  // ---------------- Lage: das fliegende Monster (FLIP) ----------------
  // Endlage = das große Gesicht (Augen des Kopfes liegen genau auf den Augen des echten Gesichts).
  // Startlage = zurückgerechnet auf den Platz des Bildchens in der Karte (58 × 58 bei 24/409).
  const SLOT = { x: 24, y: 409, s: 58 };
  const KOPF = { x: parseFloat(el.kopf.style.left), y: parseFloat(el.kopf.style.top), s: parseFloat(el.kopf.style.width) };
  const k0 = SLOT.s / KOPF.s, tx0 = SLOT.x - KOPF.x * k0, ty0 = SLOT.y - KOPF.y * k0;
  const tf = (x, y, k) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${k.toFixed(5)})`;
  const START_TF = tf(tx0, ty0, k0);
  // Flugbahn: waagrecht mit „Übergabe“, senkrecht und Größe mit „ankommen“ → zwei Kurven ergeben einen natürlichen Bogen
  function flugBilder() {
    const kf = [], N = 48;
    for (let i = 0; i <= N; i++) {
      const t = i / N, px = F.move(t), py = F.out(t);
      const k = CFG.groesseGleichmaessig ? k0 * Math.pow(1 / k0, py) : k0 + (1 - k0) * py;
      kf.push({ transform: tf(tx0 * (1 - px), ty0 * (1 - py), k), offset: t });
    }
    return kf;
  }
  const FLUG = flugBilder();

  // ---------------- Zustand ----------------
  let variante = 'A', zustand = 'bereit', t0 = 0, lauf = 0, tonAn = true;
  let anims = [], timer = [];
  const anim = (node, kf, opt) => { const a = node.animate(kf, { fill: 'both', ...opt }); anims.push(a); return a; };
  const spaeter = (ms, fn) => { const my = lauf; timer.push(setTimeout(() => { if (my === lauf) fn(); }, Math.max(0, ms))); };
  const ton = (name) => { try { if (!tonAn || !window.SFX) return; const p = name.split('.'); const f = p.length > 1 ? SFX[p[0]] && SFX[p[0]][p[1]] : SFX[p[0]]; if (f) f(); } catch (e) { /* ohne Ton weiter */ } };

  // Videos am Handy freischalten: einmal während einer Berührung anstoßen und sofort wieder anhalten (kein sichtbares Ruckeln).
  // Danach dürfen sie auch später von selbst laufen (z. B. das Zwinkern 570 ms nach dem Tipp).
  function freischalten(v) {
    if (v._frei || v._soll) return; v._frei = true; v.muted = true;
    try { const p = v.play(); v.pause(); if (p && p.catch) p.catch(() => { /* Anhalten bricht das Abspielen ab – gewollt */ }); } catch (e) { v._frei = false; }
  }
  const alleFreischalten = () => VIDEOS.forEach(freischalten);
  // Video von vorn spielen und erst zeigen, wenn wirklich ein Bild läuft (darunter liegt das gleiche Standbild → kein Blitzen).
  // Klappt das Abspielen nicht, bleibt einfach das Standbild stehen.
  function spiele(v, beiStart) {
    v._soll = true; v.muted = true;
    zumAnfang(v);
    let gezeigt = false;
    const zeig = () => { if (gezeigt || !v._soll) return; gezeigt = true; v.style.opacity = VIDEO_AN; if (beiStart) beiStart(); };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(zeig); else v.addEventListener('playing', zeig, { once: true });
    const p = v.play(); if (p && p.catch) p.catch(() => { v._soll = false; });
  }
  function videoAus(v, sichtbar) { v._soll = false; try { v.pause(); } catch (e) { /* egal */ } zumAnfang(v); v.style.opacity = sichtbar ? VIDEO_AN : 0; }
  // an den Anfang spulen, aber nur wenn das Video nicht schon dort steht (unnötiges Spulen lässt den Browser das Bild neu auspacken)
  function zumAnfang(v) { try { if (v.currentTime !== 0) v.currentTime = 0; } catch (e) { /* egal */ } }

  // ---------------- Grundstellung: Rundenkarte über der Reise ----------------
  function grundstellung() {
    lauf++; anims.forEach((a) => { try { a.cancel(); } catch (e) { /* egal */ } }); anims = []; timer.forEach(clearTimeout); timer = [];
    el.flug.style.transform = START_TF;
    el.kopf.style.opacity = 1; el.kopfBand.style.opacity = 1; el.kopfBand.style.display = '';
    el.haut.style.opacity = 0; el.zuege.style.opacity = 0; el.band.style.opacity = 0;
    VIDEOS.forEach((v) => videoAus(v, v === el.vJetzt && variante === 'A'));
    zustand = 'bereit'; el.rahmen.classList.remove('fertig', 'laeuft');
    el.tippLos.disabled = false;
    el.zustand.textContent = 'Bereit: tipp auf LOS GEHT’S!';
  }
  function fertig() {
    if (zustand !== 'laeuft') return;
    zustand = 'fertig'; el.rahmen.classList.add('fertig'); el.rahmen.classList.remove('laeuft');
    el.zustand.textContent = 'Fertig. Tipp aufs Bild, dann steht die Karte wieder da.';
  }
  function zeigeMessung(ms, inApp) {
    el.vGemessen.hidden = false;
    el.vGemessen.textContent = (inApp ? 'In der App gemessen: ' : 'Eben gemessen: ') + (ms / 1000).toFixed(2).replace('.', ',') + ' s';
    el.vGemessen.classList.remove('neu'); void el.vGemessen.offsetWidth; el.vGemessen.classList.add('neu');
    anim(el.vGemessen, [{ transform: 'scale(.9)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 240, easing: E.pop, fill: 'none' });
  }

  // ---------------- LOS GEHT’S ----------------
  function los() {
    if (zustand !== 'bereit') return;
    alleFreischalten();
    zustand = 'laeuft'; el.rahmen.classList.add('laeuft'); el.tippLos.disabled = true;
    el.zustand.textContent = 'Läuft';
    t0 = performance.now();
    if (variante === 'A') spieleA(); else spieleUebergabe(variante === 'C');
  }

  // A: echte Aufnahme + die Töne der App an ihren Stellen
  function spieleA() {
    const v = el.vJetzt; v.style.opacity = VIDEO_AN;
    spiele(v, () => {
      const schon = (v.currentTime || 0) * 1000;
      TOENE_A.forEach(([ms, n]) => spaeter(ms - schon, () => ton(n)));
      spaeter(CFG.jetztGreifbar - schon, () => zeigeMessung(CFG.jetztGreifbar, true));
    });
    v.onended = () => fertig();
    spaeter(5000, fertig); // Sicherheitsnetz, falls das Video hängt
  }

  // B und C: die Übergabe
  function spieleUebergabe(gruss) {
    const C = CFG, druck = C.druckMs, start = druck;            // nach dem Druck geht alles gleichzeitig los
    const landung = start + C.flugMs;
    // 1) Drücken (Antizipation): LOS GEHT’S geht kurz rein, federt zurück
    anim(el.los, [{ transform: 'scale(1)' }, { transform: `scale(${C.druckGroesse})` }], { duration: druck, easing: E.out, fill: 'forwards' });
    anim(el.los, [{ transform: `scale(${C.druckGroesse})` }, { transform: 'scale(1)' }], { duration: C.losZurueckMs, delay: druck, easing: E.pop, fill: 'forwards', composite: 'replace' });
    spaeter(start, () => { ton('press'); ton('zoom'); ton('whoosh'); }); // wie die App beim Loslassen
    // 2) Alles außer dem Monster geht – schnell, ohne Federn
    [el.inhalt, el.los, el.griff].forEach((n) => anim(n, [{ opacity: 1 }, { opacity: 0 }], { duration: C.inhaltMs, delay: start, easing: E.in }));
    anim(el.blatt, [{ transform: 'translateY(0)' }, { transform: 'translateY(105%)' }], { duration: C.blattMs, delay: start + C.blattVerzug, easing: E.in });
    anim(el.reise, [{ opacity: 1 }, { opacity: 0 }], { duration: C.reiseMs, delay: start, easing: E.out });
    // 3) Das Monster fliegt (FLIP): Bahn, kleines Band weg, Kopf → Gesicht überblenden
    anim(el.flug, FLUG, { duration: C.flugMs, delay: start, easing: 'linear' });
    anim(el.kopfBand, [{ opacity: 1 }, { opacity: 0 }], { duration: C.bandWegMs, delay: start, easing: E.in });
    // danach ganz herausnehmen: selbst unsichtbar ließ das kleine Band den Browser mitten im Flug kurz hängen (gemessen bis 0,15 s)
    spaeter(start + C.bandWegMs, () => { el.kopfBand.style.display = 'none'; });
    const teil = (a, b) => ({ duration: C.flugMs * (b - a), delay: start + C.flugMs * a });
    anim(el.haut, [{ opacity: 0 }, { opacity: 1 }], { ...teil(C.hautAb, C.hautBis), easing: E.out });
    anim(el.zuege, [{ opacity: 0 }, { opacity: 1 }], { ...teil(C.zuegeAb, C.zuegeBis), easing: E.out });
    anim(el.kopf, [{ opacity: 1 }, { opacity: 0 }], { ...teil(C.kopfWegAb, C.kopfWegBis), easing: 'linear' });
    // 4) Landung: staucht sich auf dem Fußpunkt und federt einmal nach
    const [sx, sy] = C.landeStauch, [nx, ny] = C.landeNach;
    anim(el.gesicht, [
      { transform: 'scale(1,1)', easing: E.out },
      { transform: `scale(${sx},${sy})`, offset: 0.22, easing: E.weich },
      { transform: `scale(${nx},${ny})`, offset: 0.6, easing: E.out },
      { transform: 'scale(1,1)' },
    ], { duration: C.landeMs, delay: landung });
    // 5) C: kurzer Gruß (echtes Zwinkern aus der App) – dann erst das Band
    let bandBei = landung + C.bandNachLandung;
    if (gruss) {
      spaeter(landung, () => spiele(el.vZw));
      spaeter(landung + C.tickBei, () => ton('tick'));
      bandBei = landung + C.grussMs;
    }
    // 6) Klebeband ploppt (ab 0,6, nie aus 0) – ab jetzt ist es greifbar
    anim(el.band, [
      { opacity: 0, transform: `rotate(${C.bandDreh}deg) scale(${C.bandAb})` },
      { opacity: 1, transform: `rotate(${C.bandDreh * 0.3}deg) scale(1.04)`, offset: 0.45 },
      { opacity: 1, transform: 'rotate(0deg) scale(1)' },
    ], { duration: C.bandMs, delay: bandBei, easing: E.out });
    spaeter(bandBei, () => ton('pop'));
    spaeter(bandBei + C.greifbarNach, () => zeigeMessung(performance.now() - t0, false));
    // 7) Band-Hinweis wie in der App (Augen schauen aufs Band, Ring zeigt das Abziehen)
    const hv = gruss ? el.vHn : el.vHw;
    spaeter(bandBei + C.bandMs, () => { spiele(hv); hv.onended = () => fertig(); });
    spaeter(bandBei + C.bandMs + 4000, fertig);
  }

  // schöne Umbrüche: die letzten drei Wörter bleiben zusammen (nie ein Wort allein in der letzten Zeile)
  const umbruch = (t) => { const w = t.split(' '); if (w.length < 4) return t; return w.slice(0, -3).join(' ') + ' ' + w.slice(-3).join('\u00A0'); };

  // ---------------- Varianten-Reiter ----------------
  const reiter = [...document.querySelectorAll('.reiter button')], platte = document.querySelector('.reiter .platte');
  function waehle(v, sofort) {
    variante = v;
    const i = 'ABC'.indexOf(v);
    if (sofort) { platte.style.transition = 'none'; platte.style.transform = `translateX(${i * 100}%)`; void platte.offsetWidth; platte.style.transition = ''; }
    else platte.style.transform = `translateX(${i * 100}%)`;
    reiter.forEach((b) => { const an = b.dataset.v === v; b.classList.toggle('an', an); b.setAttribute('aria-selected', an ? 'true' : 'false'); });
    el.vName.textContent = V[v].name; el.vSatz.textContent = umbruch(V[v].satz); el.vSoll.textContent = V[v].soll; el.vGemessen.hidden = true;
    zeigeWahl();
    grundstellung();
    try { history.replaceState(null, '', '#' + v); } catch (e) { /* egal */ }
  }
  reiter.forEach((b) => b.addEventListener('click', () => { alleFreischalten(); if (b.dataset.v !== variante) waehle(b.dataset.v); }));

  // ---------------- Merken: „Das gefällt mir“ ----------------
  const leseWahl = () => { try { return JSON.parse(localStorage.getItem(MERK) || '{}') || {}; } catch (e) { return {}; } };
  function zeigeWahl() {
    const w = leseWahl()[PROBE];
    reiter.forEach((b) => b.classList.toggle('gewaehlt', b.dataset.v === w));
    const an = w === variante;
    el.gefaellt.classList.toggle('an', an);
    el.gefaellt.querySelector('span').textContent = an ? 'Gefällt mir' : 'Das gefällt mir';
    el.gemerkt.classList.toggle('an', !!w);
    el.gemerktText.textContent = w ? `Gemerkt: ${w}` : '';
  }
  el.gefaellt.addEventListener('click', () => {
    const w = leseWahl(); w[PROBE] = variante;
    try { localStorage.setItem(MERK, JSON.stringify(w)); } catch (e) { /* privates Fenster: dann nur angezeigt */ }
    zeigeWahl();
    const h = document.querySelector('.reiter button.gewaehlt .haken');
    if (h) h.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 360, easing: E.pop });
    ton('pop');
  });

  // ---------------- Knöpfe ----------------
  el.tippLos.addEventListener('click', los);
  el.tippZurueck.addEventListener('click', () => { alleFreischalten(); grundstellung(); });
  el.nochmal.addEventListener('click', () => { alleFreischalten(); grundstellung(); el.zustand.textContent = 'Gleich geht es los'; spaeter(CFG.rueckMs, los); });
  $('tonKnopf').addEventListener('click', (e) => {
    tonAn = !tonAn; const b = e.currentTarget; b.setAttribute('aria-pressed', tonAn ? 'true' : 'false'); b.classList.toggle('aus', !tonAn);
    b.querySelector('span').textContent = tonAn ? 'Ton an' : 'Ton aus';
    b.querySelector('svg').innerHTML = tonAn ? ICON_TON_AN : ICON_TON_AUS;
  });
  const ICON_TON_AN = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/>';
  const ICON_TON_AUS = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>';
  // Groß ansehen: Bühne füllt den Bildschirm (am Handy dann genau so groß wie in der App)
  const gross = (an) => { document.body.classList.toggle('gross', an); passe(); zeigeGrossWahl(); };
  // im großen Bild: kleine Reiter A/B/C oben links (weiß = gewählt)
  const grossReiter = [...document.querySelectorAll('.gross-reiter button')];
  const zeigeGrossWahl = () => grossReiter.forEach((b) => { const an = b.dataset.v === variante; b.classList.toggle('an', an); b.setAttribute('aria-pressed', an ? 'true' : 'false'); });
  grossReiter.forEach((b) => b.addEventListener('click', () => { alleFreischalten(); if (b.dataset.v !== variante) waehle(b.dataset.v); zeigeGrossWahl(); }));
  $('grossKnopf').addEventListener('click', () => gross(true));
  $('grossZu').addEventListener('click', () => gross(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('gross')) gross(false); });

  // ---------------- Größe der Bühne ----------------
  const HANDY_RAND = 64; // Handy: so viel Platz (Punkte) bleibt neben Reitern und Bühne für Abstände und die Zeile unter der Bühne
  function passe() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let k;
    if (document.body.classList.contains('gross')) k = Math.min(vw / 390, vh / 844);
    else if (vw >= 900) k = Math.min(1, (vh - 84) / 844, ((document.querySelector('.rechts').clientWidth || 390) - 8) / 390);
    else {
      // Handy: die Reiter bleiben beim Scrollen oben stehen (css/labor.css). Die Bühne ist so groß, dass Reiter, Bühne und
      // die Zeile darunter zusammen auf den Bildschirm passen: Variante wählen und LOS GEHT’S tippen, ohne zu scrollen.
      const reiterH = (document.querySelector('.reiter') || {}).offsetHeight || 76;
      k = Math.min((vw - 32) / 390, Math.max(0.55, (vh - reiterH - HANDY_RAND) / 844));
    }
    document.documentElement.style.setProperty('--k', Math.max(0.4, k).toFixed(4));
  }
  window.addEventListener('resize', passe);
  window.addEventListener('orientationchange', () => setTimeout(passe, 200));

  // Hinweis, wenn das Gerät „Weniger Bewegung“ eingestellt hat (die Bewegung läuft hier trotzdem)
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('wenigBewegung').hidden = false; } catch (e) { /* egal */ }

  // ---------------- Vorwärmen ----------------
  // Beim allerersten Abspielen muss der Browser die Effekte im Bild (Licht und Weichzeichner im Kopf, Überblendungen,
  // Videos) erst vorbereiten. Ohne Vorwärmen stand B beim ersten Mal bis zu 0,25 s still, erst ab dem zweiten Mal lief es
  // flüssig. Das hätte B und C unfair schlechter wirken lassen. Deshalb spielt die Seite den Ablauf von B gleich nach dem
  // Laden einmal fast unsichtbar und ohne Ton im Zeitraffer durch (unter 1 s), erst dann ist LOS GEHT’S bereit.
  const VORWAERMEN = !/[?&]ohneVorwaermen/.test(location.search); // ?ohneVorwaermen schaltet es ab (nur zum Nachmessen)
  const VORWAERM_TEMPO = 4;      // so viel schneller als echt läuft der Ablauf beim Vorwärmen (dauert dann etwa 0,4 s)
  const VORWAERM_BIS = 1400;     // bis hierhin (ms nach dem Tipp) wird durchgespielt: Flug, Landung, Band
  const VIDEO_ANLAUF = 200;     // so lange laufen die Videos beim Vorwärmen kurz an (ms)
  const naechstesBild = () => new Promise((ok) => requestAnimationFrame(() => ok()));
  const warte = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function vorwaermen() {
    const buehne = $('buehne');
    zustand = 'vorwaermen'; el.tippLos.disabled = true;
    el.zustand.textContent = 'Einen Moment, gleich geht es los';
    buehne.classList.add('vorwaermen');
    let meinLauf = lauf;
    try {
      // erst warten, bis Bilder und Schrift geladen sind (höchstens 4 s)
      const geladen = new Promise((ok) => (document.readyState === 'complete' ? ok() : window.addEventListener('load', ok, { once: true })));
      await Promise.race([Promise.all([geladen, document.fonts ? document.fonts.ready : 0]), warte(4000)]);
      meinLauf = ++lauf;
      // den Ablauf von B einmal echt aufbauen, Töne und Zeitschalter gleich wieder weg, dann im Zeitraffer laufen lassen
      // (echt laufend, nicht Bild für Bild, damit der Browser genau die gleichen Wege nimmt wie später beim Tippen)
      el.vJetzt.style.opacity = 0;
      spieleUebergabe(false);
      timer.forEach(clearTimeout); timer = [];
      el.kopfBand.style.display = 'none'; // wie beim echten Flug (dort nach dem Ausblenden)
      anims.forEach((a) => { a.playbackRate = VORWAERM_TEMPO; });
      const ende = performance.now() + VORWAERM_BIS / VORWAERM_TEMPO;
      while (performance.now() < ende && lauf === meinLauf) await naechstesBild();
      // danach die Videos einmal kurz anlaufen lassen (stumm), damit ihr erstes echtes Bild nicht hakt.
      // Erst jetzt, weil sie die ganze Bühne verdecken: vorher hätte der Browser das Bild darunter gar nicht gezeichnet.
      // Manche Handys laden Videos erst nach einer Berührung: dann nicht lange warten, sondern ohne diesen Schritt weiter.
      // Die Aufnahme von A bleibt dabei außen vor: sie zeigt in Ruhe die Karte und läuft auch ohne Vorwärmen flüssig.
      const warmVideos = [el.vZw, el.vHw, el.vHn];
      const videosDa = Promise.all(warmVideos.map((v) => (v.readyState >= 2 ? 0 : new Promise((ok) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); }))));
      await Promise.race([videosDa, warte(1000)]);
      if (lauf === meinLauf) {
        warmVideos.forEach((v) => { try { v.muted = true; v.style.opacity = VIDEO_AN; const p = v.play(); if (p && p.catch) p.catch(() => { /* Handy erlaubt es evtl. nicht, dann eben ohne */ }); } catch (e) { /* egal */ } });
        await warte(VIDEO_ANLAUF);
      }
      await naechstesBild(); await naechstesBild();
    } catch (e) { /* Vorwärmen ist nur eine Hilfe, ohne geht es auch */ }
    // Hat jemand währenddessen eine Variante gewählt oder „Nochmal“ gedrückt, hat das schon aufgeräumt: dann nichts anfassen
    if (lauf === meinLauf) { VIDEOS.forEach((v) => { try { v.pause(); } catch (e) { /* egal */ } zumAnfang(v); }); grundstellung(); }
    buehne.classList.remove('vorwaermen');
  }

  // Start
  passe();
  const ausAdresse = (location.hash || '').replace('#', '').toUpperCase();
  waehle('ABC'.includes(ausAdresse) && ausAdresse ? ausAdresse : 'A', true);
  if (VORWAERMEN) vorwaermen();
  // Testzugang für die automatische Prüfung (headless): window.LABOR.los(), .waehle('B'), .zustand()
  window.LABOR = { los, waehle: (v) => waehle(v), zustand: () => zustand, grundstellung, CFG };
})();
