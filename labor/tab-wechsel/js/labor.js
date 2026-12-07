// Probier-Labor „Tabs unten wechseln“: drei Varianten, wie die neue Seite nach einem Tipp auf die Tableiste kommt.
//  A · So wie jetzt  – genau wie die App heute (js/shell.js tabTap/openPage, js/r2-motion.js pageOut/pageIn, js/config.js)
//  B · Gleichzeitig  – Platte und Ausblenden der alten Seite starten im selben Bild, neue Seite blendet ab 100 ms ein
//  C · Sofort        – neue Seite steht im ersten Bild nach dem Tipp, nur die Platte gleitet
// Bewegt wird nur transform und opacity (läuft auf der Grafikkarte, 60 Bilder pro Sekunde).
(function () {
  'use strict';

  // ---------------------------------------------------------------- Zahlen
  // aus der App übernommen (js/config.js CONFIG.r2ui und CONFIG.motion) – hier ändern, wenn man andere Werte fühlen will
  const CF = {
    tabBuildMs: 190,   // A: so lange gleitet erst die Platte in Ruhe, dann wird die Seite gebaut (Nachbesserung K03)
    pageOutMs: 80,     // alte Seite blendet in so vielen ms aus (Kurve „gehen“)
    pageInDelay: 60,   // A: die neue Seite beginnt erst nach so vielen ms
    pageInMs: 220,     // A: erstes Öffnen eines Tabs: so lange kommt die neue Seite herein (Kurve „hereinkommen“)
    tabFadeMs: 150,    // A: schon besuchter Tab: ganze Seite blendet in so vielen ms ein
    staggerMs: 35,     // A: Versatz je Teil beim ersten Öffnen
    staggerMax: 6,     // … höchstens so viele Teile bekommen einen Versatz
    bFadeAt: 100,      // B: so viele ms nach dem Tipp beginnt die neue Seite einzublenden
    bFadeMs: 150,      // B: so lange blendet sie ein (Kurve „ankommen“, ohne Bewegung, ohne Versatz)
    lastMs: 100,       // Handy-Last: so lange hängt das Gerät beim Bauen einer Seite (gemessen am 4-fach gedrosselten Handy: 80 bis 117 ms)
    pressMs: 90,       // Nochmal abspielen: so lange „liegt der Finger“ auf dem Tab, bevor losgelassen wird
    slow: 4,           // Zeitlupe: so viel langsamer
  };
  // Kurven (css/style.css :root)
  const E_ENTER = 'cubic-bezier(.22,1,.36,1)', E_IN = 'cubic-bezier(.4,0,1,1)', E_OUT = 'cubic-bezier(.2,.8,.2,1)';

  // ---------------------------------------------------------------- Symbole (Kopie aus js/shell.js ICONS, js/ui-start.js, js/ui-path.js)
  const ICONS = {
    ghost: '<path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z"/>',
    map: '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
    swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'hand-helping': '<path d="M11 12h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 14"/><path d="m7 18 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 13 6 6"/>',
    footprints: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
    brain: '<path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"/><path d="M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5"/><path d="M17.997 5.125a4 4 0 0 1 2.526 5.77"/><path d="M18 18a4 4 0 0 0 2-7.464"/><path d="M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517"/><path d="M6 18a4 4 0 0 1-2-7.464"/><path d="M6.003 5.125a4 4 0 0 0-2.526 5.77"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    flame: '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
    'circle-play': '<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/><circle cx="12" cy="12" r="10"/>',
    award: '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>',
    play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    trophy: '<path d="M10 14.66v1.626a2 2 0 0 1-.976 1.696A5 5 0 0 0 7 21.978"/><path d="M14 14.66v1.626a2 2 0 0 0 .976 1.696A5 5 0 0 1 17 21.978"/><path d="M18 9h1.5a1 1 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6 9H4.5a1 1 0 0 1 0-5H6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    candy: '<path d="M10 7v10.9"/><path d="M14 6.1V17"/><path d="M16 7V3a1 1 0 0 1 1.707-.707 2.5 2.5 0 0 0 2.152.717 1 1 0 0 1 1.131 1.131 2.5 2.5 0 0 0 .717 2.152A1 1 0 0 1 21 8h-4"/><path d="M16.536 7.465a5 5 0 0 0-7.072 0l-2 2a5 5 0 0 0 0 7.07 5 5 0 0 0 7.072 0l2-2a5 5 0 0 0 0-7.07"/><path d="M8 17v4a1 1 0 0 1-1.707.707 2.5 2.5 0 0 0-2.152-.717 1 1 0 0 1-1.131-1.131 2.5 2.5 0 0 0-.717-2.152A1 1 0 0 1 3 16h4"/>',
  };
  const ic = (n, s = 20, color = 'currentColor', sw = 2) =>
    `<svg class="sh-i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const mon = (n) => `assets/monster/monster-${n}.svg`; // Monster-Bilder: aus der App herausgezeichnet (Sticker-Ansicht)
  const WEG_BILD = 'assets/seiten/weg.webp'; // Lernpfad: in der laufenden App aufgenommen (390 × 844, dreifach scharf)
  const badge = (s) => `<span class="r2p-badge" style="--s:${s}px" aria-hidden="true"><i class="r2p-bplate"></i><img src="${mon('w1')}" alt=""></span>`;

  // ---------------------------------------------------------------- die vier Seiten (Inhalt wie in der App, ohne echte Daten)
  // full = Seite bringt ihr eigenes Layout mit und blendet als Ganzes ein (Startseite, Lernpfad). Sonst Teile in .sh-inner (Arena: 6 Teile).
  // Ich-Seite: in der App steckt alles in EINEM Block (.up7) – darum kommt sie auch heute als Ganzes, nicht Teil für Teil.
  const PAGES = {
    monster: { cls: 'pg-start', full: true, html: () => `<div class="st">
      <div class="st-head"><button class="sh-player">${badge(34)}<span>Spieler</span></button>
        <button class="d2c-pill">${ic('candy', 18)}<b>500</b></button><button class="sh-streak">${ic('flame', 18)}<span>0</span></button></div>
      <div class="st-hero"><div class="st-name">Gurgel</div>
        <img class="st-peek l" src="${mon('w0')}" alt=""><img class="st-peek r" src="${mon('w2')}" alt="">
        <img class="st-mon" src="${mon('w1-froh')}" alt=""><button class="st-home" aria-label="Zimmer">${ic('house', 24)}</button></div>
      <button class="r2-tert">${ic('circle-play', 20)}<span>×11-Trick ansehen</span></button>
      <div class="r2-seg"><i class="plate"></i><button class="on">${ic('hand-helping', 20)}Geführt</button><button>${ic('footprints', 20)}Allein</button><button>${ic('brain', 20)}Kopf</button></div>
      <p class="st-hint">Gurgel zeigt dir, welche Zähne zusammengehören.</p>
      <button class="sh-btn"><span>Los geht's!</span><small>Frei spielen</small></button>
    </div>` },
    // Lernpfad: Bild der echten Seite (in der App ist es eine große gezeichnete Karte, Welt „Schmatz“ bei Runde 4)
    weg: { cls: 'pg-weg', full: true, html: () => `<img class="wg-bild" src="${WEG_BILD}" alt="">` },
    arena: { cls: 'pg-arena up-arena', html: () => `
      <div class="up-ahd"><h1>Arena</h1><button class="d3-cup">${ic('trophy', 16, '#FFD15C')}<span>0</span></button></div>
      <div class="d3-stage"><i class="d3-sky"></i><i class="d3-beam l"></i><i class="d3-beam r"></i><i class="d3-floor"></i>
        <div class="d3-cast"><span class="d3-vs"><i class="bolt"></i><b>VS</b></span>
          <div class="d3-pod left"><span class="mon"><span class="bob"><img src="${mon('w1-kampf')}" alt=""></span></span><span class="base"><b class="nm">Spieler</b><small class="dg">2 Ziffern</small></span></div>
          <div class="d3-pod right"><span class="mon"><span class="bob"><img src="${mon('w0-kampf')}" alt=""></span></span><span class="base"><b class="nm">Papa</b><small class="dg">4 Ziffern</small></span></div></div></div>
      <div class="d3-switch"><i class="thumb"></i><button class="on">${ic('swords', 20, 'currentColor', 2.4)}<span><b>Duell</b><small>2 bis 4 Spieler</small></span></button>
        <button>${ic('timer', 20, 'currentColor', 2.4)}<span><b>Training</b><small>Allein</small></span></button></div>
      <button class="r2-arsum">${ic('timer', 22, '#FFFFFF', 2.4)}<span class="tx"><small>EINSTELLUNG</small><b>1 Min · ×11</b></span>${ic('chevron-right', 18)}</button>
      <p class="d3-how">Ihr spielt gegenüber. Wer in 1&nbsp;Minute mehr schafft, gewinnt.</p>
      <button class="sh-btn">Los geht's!</button>` },
    ich: { cls: 'pg-ich', html: () => `<div class="up7">
      <div class="up7-hd"><h1>Ich</h1><div class="r"><button class="r2p-swpill">${badge(32)}<span>Nutzer</span></button><button class="sh-round" aria-label="Einstellungen">${ic('settings', 20)}</button></div></div>
      <section class="r2p-id"><div class="r2p-idtop">
        <span class="r2p-card"><i class="r2p-plate"></i><img class="r2p-art" src="${mon('w1-froh')}" alt=""><b class="r2p-nm">Spieler</b></span>
        <div class="r2p-idtx"><small>Stufe 1 · Dein Titel</small><b class="r2p-title">${ic('crown', 18)}<span>Zahn-Neuling</span></b><span class="r2p-age">seit 1 Tag dabei</span>
          <button class="r2p-chg">${ic('pencil', 18)}<span>Sticker ändern</span></button></div></div>
        <div class="r2p-lv"><div class="r2p-lvbar"><span class="r2p-lvs">1</span><span class="bar"><u style="width:24%"></u></span><span class="r2p-lvs nx">2</span></div>
          <p>Noch 19 Zähne, dann bist du Putz-Lehrling</p></div></section>
      <div class="sh-gtitle"><span>Das kann ich</span><em>2 von 9 Diplomen</em></div>
      <div class="r2p-tricks">
        <button class="r2p-trick"><img src="${mon('w1')}" alt=""><span class="tx"><b>×11</b><span class="st">${ic('award', 14)}Diplom</span></span></button>
        <button class="r2p-trick"><img src="${mon('w2')}" alt=""><span class="tx"><b>×12</b><span class="st">${ic('award', 14)}Diplom</span></span></button>
        <button class="r2p-trick"><img src="${mon('w3')}" alt=""><span class="tx"><b>×6</b><span class="st off">3 von 10</span></span></button>
        <button class="r2p-trick"><img src="${mon('w4')}" alt=""><span class="tx"><b>×9</b><span class="st off">Neu</span></span></button>
      </div></div>` },
  };
  const TABS = [['monster', 'ghost', 'Monster'], ['weg', 'map', 'Weg'], ['arena', 'swords', 'Arena'], ['ich', 'user', 'Ich']];

  // ---------------------------------------------------------------- Zustand
  const S = {
    variant: 'A',
    tab: 'weg',       // diese Seite steht gerade im Handy
    target: 'weg',    // auf diesen Tab wurde zuletzt getippt (Platte steht dort)
    last: false,      // Handy-Last an?
    slow: false,      // Zeitlupe an?
    ton: true,        // Ton an?
  };
  const K = () => (S.slow ? CF.slow : 1);
  const seen = new Set(['weg']); // welche Seiten waren „in dieser Sitzung“ schon offen (nur beim ersten Mal kommen Teile versetzt, js/r2-motion.js)
  let seq = 0;                   // Zähler je Tipp: ein späterer Tipp macht einen noch wartenden ungültig

  const $ = (id) => document.getElementById(id);
  const phone = $('phone'), page = $('page'), tabbar = $('tabbar'), box = $('box');

  // ---------------------------------------------------------------- Tableiste bauen (js/shell.js buildTabbar)
  tabbar.innerHTML = '<i class="r2-plate" aria-hidden="true"></i>' +
    TABS.map(([k, i, l]) => `<button data-tab="${k}" aria-label="${l}">${ic(i, 20)}${k === 'weg' ? '<i class="dq-tabdot" aria-hidden="true"></i>' : ''}</button>`).join('');
  const plateEl = tabbar.querySelector('.r2-plate');
  const btnOf = (name) => tabbar.querySelector(`[data-tab="${name}"]`);

  // weiße Platte unter den gewählten Knopf schieben (js/r2-ui.js place: Knopf-Mitte, feste Größe 52)
  function plateTo(name, jump) {
    const b = btnOf(name); if (!b) return;
    const x = b.offsetLeft + (b.offsetWidth - 52) / 2, y = b.offsetTop + (b.offsetHeight - 52) / 2;
    if (jump) { plateEl.style.transition = 'none'; plateEl.style.transform = `translate(${x}px, ${y}px)`; void plateEl.offsetWidth; plateEl.style.transition = ''; return; }
    plateEl.style.transform = `translate(${x}px, ${y}px)`;
  }
  function setOn(name) {
    tabbar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
    plateTo(name);
  }

  // ---------------------------------------------------------------- Seite bauen
  // Handy-Last: blockiert den Haupt-Thread so, wie es das Bauen einer großen Seite am Handy tut
  function busy(ms) { const end = performance.now() + ms; while (performance.now() < end) { /* absichtlich warten */ } }
  function build(name) {
    const def = PAGES[name];
    page.className = 'sh-page tabbed ' + def.cls;
    page.innerHTML = def.full ? `<div class="sh-scroll">${def.html()}</div>` : `<div class="sh-scroll"><div class="sh-inner">${def.html()}</div></div>`;
    if (S.last) busy(CF.lastMs * K());
    S.tab = name;
  }
  function clearGhosts() { phone.querySelectorAll(':scope > .r2m-ghost').forEach((g) => g.remove()); }

  // alte Seite als „Geist“ darüber ausblenden (js/r2-motion.js pageOut). under = Geist liegt UNTER der neuen Seite und bleibt stehen
  function pageOut(o = {}) {
    if (!page.firstChild) return null;
    clearGhosts();
    const g = document.createElement('div');
    g.className = page.className + ' r2m-ghost'; g.setAttribute('aria-hidden', 'true'); g.inert = true;
    const sc = page.querySelector('.sh-scroll'), top = sc ? sc.scrollTop : 0;
    while (page.firstChild) g.appendChild(page.firstChild);
    if (o.under) phone.insertBefore(g, page); else phone.insertBefore(g, page.nextSibling);
    const sc2 = top > 0 && g.querySelector('.sh-scroll'); if (sc2) sc2.scrollTop = top;
    if (o.under) return g;
    const ms = CF.pageOutMs * K();
    const a = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: E_IN, fill: 'forwards' });
    const end = () => { if (g.parentNode) g.remove(); };
    a.onfinish = end; setTimeout(end, ms + 1200);
    g._anim = a;
    return g;
  }

  // A: neue Seite herein wie heute (js/r2-motion.js pageIn, kind 'tab'): nur Blende, gestaffelt nur beim ersten Öffnen
  function pageInA(name, o = {}) {
    const k = K(), first = !seen.has(name); seen.add(name);
    const stagger = !o.fromStart && first;
    const ms = (o.fromStart ? Math.round(CF.pageInMs * 0.8) : stagger ? CF.pageInMs : CF.tabFadeMs) * k;
    const ghost = !!phone.querySelector(':scope > .r2m-ghost:not(.under)');
    const delay = (o.fromStart || !ghost ? 0 : CF.pageInDelay) * k;
    const inner = page.querySelector(':scope > .sh-scroll > .sh-inner');
    const parts = stagger && inner ? [...inner.children] : [...page.children];
    const st = stagger ? CF.staggerMs * k : 0, max = CF.staggerMax;
    const anims = [];
    if (o.fromStart) anims.push(page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: E_OUT }));
    parts.forEach((c, i) => anims.push(c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay: delay + Math.min(i, max - 1) * st, easing: E_ENTER, fill: 'backwards' })));
    return anims;
  }
  // B: neue Seite blendet als Ganzes ein, ab CF.bFadeAt nach dem Tipp
  function pageInB(t0) {
    const k = K(), delay = Math.max(0, CF.bFadeAt * k - (performance.now() - t0));
    return [...page.children].map((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CF.bFadeMs * k, delay, easing: E_OUT, fill: 'backwards' }));
  }

  // ---------------------------------------------------------------- die drei Varianten
  function goA(name, t0) {
    const from = S.tab;
    if (name === 'monster') {
      // js/shell.js setTab('monster'): Startseite liegt sofort darunter, die alte Seite blendet als Geist darüber aus
      const g = pageOut(); build(name); seen.add(name);
      measure(t0, g && g._anim ? [g._anim] : []);
    } else if (from === 'monster') {
      // von der Startseite: deren Knöpfe sind sofort weg, das Bild dahinter bleibt, die neue Seite blendet als Ganzes darüber ein
      const g = pageOut({ under: true });
      if (g) { g.classList.add('under'); g.querySelectorAll('.st-head, .st-home, .r2-tert, .r2-seg, .st-hint, .sh-btn').forEach((n) => { n.style.visibility = 'hidden'; }); }
      build(name);
      const anims = pageInA(name, { fromStart: true });
      Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(() => { if (g && g.parentNode) g.remove(); });
      measure(t0, anims);
    } else {
      pageOut(); build(name);
      measure(t0, pageInA(name));
    }
  }
  function tapA(name, t0, my) {
    if (name === 'monster') { goA(name, t0); return; } // zur Startseite wartet die App auch heute nicht
    // js/shell.js tabTap: erst ein Bild malen, dann tabBuildMs warten, dann die Seite bauen
    requestAnimationFrame(() => setTimeout(() => { if (my === seq) goA(name, t0); }, CF.tabBuildMs * K()));
  }
  function tapB(name, t0, my) {
    pageOut(); // im selben Bild wie die Platte
    // gebaut wird im Bild NACH dem Tipp – so kann die Platte ihr erstes Bild ungestört zeigen
    requestAnimationFrame(() => setTimeout(() => {
      if (my !== seq) return;
      build(name); seen.add(name);
      measure(t0, pageInB(t0));
    }, 0));
  }
  function tapC(name, t0) {
    clearGhosts(); build(name); seen.add(name);
    measure(t0, []);
  }

  // ein Tipp auf einen Tab (vom Finger oder von „Nochmal abspielen“)
  function tap(name, t0) {
    if (name === S.target) return;
    const my = ++seq; S.target = name;
    setOn(name);
    if (name === S.tab && page.firstChild) return; // zurück zum alten Tab, bevor die neue Seite kam: nichts zu bauen
    if (S.variant === 'A') tapA(name, t0, my);
    else if (S.variant === 'B') tapB(name, t0, my);
    else tapC(name, t0);
  }

  // ---------------------------------------------------------------- Messen: wann ist die neue Seite zu sehen, wann ganz da
  function measure(t0, anims) {
    const my = seq;
    const show = (vis, done) => {
      if (my !== seq) return;
      const f = (v) => Math.max(0, Math.round(v / K() / 10) * 10);
      $('mess').innerHTML = `Neue Seite zu sehen nach&nbsp;<b>${f(vis)}&nbsp;ms</b> · ganz&nbsp;fertig nach&nbsp;<b>${f(done)}&nbsp;ms</b>`;
    };
    const live = anims.filter((a) => a.effect && a.effect.target && a.effect.target !== page && !(a.effect.target.classList && a.effect.target.classList.contains('r2m-ghost')));
    if (!live.length) { // nichts blendet ein: die Seite steht im nächsten Bild (bei A zur Startseite: fertig, wenn der Geist weg ist)
      requestAnimationFrame(() => {
        const vis = performance.now() - t0; // Uhrzeit, wenn das Bild wirklich gebaut wird (nicht der geplante Bild-Anfang)
        if (anims[0]) anims[0].finished.then(() => show(vis, performance.now() - t0)).catch(() => {}); else show(vis, vis);
      });
      return;
    }
    Promise.all(live.map((a) => a.ready)).then(() => {
      let vis = Infinity, done = 0;
      live.forEach((a) => { const t = a.effect.getComputedTiming(), s = a.startTime == null ? performance.now() : a.startTime; vis = Math.min(vis, s + t.delay); done = Math.max(done, s + t.delay + t.duration); });
      show(vis - t0, done - t0);
    }).catch(() => {});
  }

  // ---------------------------------------------------------------- Ton (assets/sfx/sfx_tick.mp3, Lautstärke 0,35 wie js/sound.js)
  let actx = null, tickBuf = null, tickEl = null;
  function initTon() {
    tickEl = new Audio('assets/sfx/sfx_tick.mp3'); tickEl.preload = 'auto'; tickEl.volume = 0.35;
    // über einen Server: Web-Audio (kommt ohne Verzögerung). Direkt aus dem Ordner (file:) geht das nicht – dann das <audio>-Element
    if (location.protocol === 'file:' || !window.fetch) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    fetch('assets/sfx/sfx_tick.mp3').then((r) => r.arrayBuffer()).then((b) => { actx = new AC(); return new Promise((res, rej) => actx.decodeAudioData(b, res, rej)); })
      .then((buf) => { tickBuf = buf; }).catch(() => { actx = null; });
  }
  function tick() {
    if (!S.ton) return;
    try {
      if (actx && tickBuf) {
        if (actx.state === 'suspended') actx.resume();
        const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = tickBuf; g.gain.value = 0.35; s.connect(g); g.connect(actx.destination); s.start(); return;
      }
      if (tickEl) { const a = tickEl.cloneNode(); a.volume = 0.35; const p = a.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* Ton ist nie wichtig genug für einen Fehler */ }
  }

  // ---------------------------------------------------------------- Finger auf der Tableiste
  // Ton beim Aufsetzen (wie js/r2-motion.js pressDown), Wechsel beim Loslassen (click, wie in der App)
  tabbar.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) tick(); });
  tabbar.addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) tap(b.dataset.tab, e.timeStamp || performance.now()); });
  document.addEventListener('touchstart', () => {}, { passive: true }); // damit :active (Eindrücken) am Handy sofort greift

  // „Nochmal abspielen“: Finger tippt auf den nächsten Tab (mit Eindrücken, Ton und einem kleinen Kreis, wo getippt wird)
  const ORDER = ['monster', 'weg', 'arena', 'ich'];
  function fakeTap(name) {
    const b = btnOf(name); if (!b) return;
    const k = K();
    b.classList.add('press'); tick();
    const fx = document.createElement('i'); fx.className = 'tapfx';
    fx.style.left = (tabbar.offsetLeft + b.offsetLeft + b.offsetWidth / 2) + 'px'; fx.style.top = (tabbar.offsetTop + b.offsetTop + b.offsetHeight / 2) + 'px';
    phone.appendChild(fx);
    fx.animate([{ opacity: 0.9, transform: 'scale(0.5)' }, { opacity: 0, transform: 'scale(1.35)' }], { duration: 480 * k, easing: E_OUT, fill: 'forwards' }).onfinish = () => fx.remove();
    setTimeout(() => { b.classList.remove('press'); tap(name, performance.now()); }, CF.pressMs * k);
  }
  let replayT = 0;
  function replay(delay) {
    clearTimeout(replayT);
    replayT = setTimeout(() => {
      seen.clear(); seen.add(S.tab); // wie beim ersten Öffnen der App: die Ziel-Seite war noch nicht offen
      fakeTap(ORDER[(ORDER.indexOf(S.target) + 1) % ORDER.length]);
    }, delay || 0);
  }

  // ---------------------------------------------------------------- Varianten-Wahl, Schalter, „Das gefällt mir“
  const wahl = $('wahl'), wahlPlate = wahl.querySelector('.plate');
  wahl.querySelectorAll('.ck').forEach((c) => { c.innerHTML = ic('check', 12, 'currentColor', 3.4); });
  function wahlPlateTo(jump) {
    const b = wahl.querySelector(`[data-v="${S.variant}"]`);
    if (jump) wahlPlate.style.transition = 'none';
    wahlPlate.style.width = b.offsetWidth + 'px'; wahlPlate.style.transform = `translateX(${b.offsetLeft}px)`;
    if (jump) { void wahlPlate.offsetWidth; wahlPlate.style.transition = ''; }
  }
  function setVariant(v, jump) {
    S.variant = v;
    wahl.querySelectorAll('button').forEach((b) => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    $('texte').querySelectorAll('li').forEach((li) => li.classList.toggle('on', li.dataset.v === v));
    wahlPlateTo(jump);
    seq++; // ein noch wartender Tipp der alten Variante zählt nicht mehr
    if (S.target !== S.tab || !page.firstChild) { clearGhosts(); build(S.target); } // halb fertigen Wechsel sauber abschließen
    seen.clear(); seen.add(S.tab);
    showMag();
  }
  wahl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    if (b.dataset.v !== S.variant) { setVariant(b.dataset.v); replay(320); }
  });

  document.querySelectorAll('.lab-row[data-opt]').forEach((row) => row.addEventListener('click', () => {
    const o = row.dataset.opt, on = row.getAttribute('aria-checked') !== 'true';
    row.setAttribute('aria-checked', on ? 'true' : 'false');
    if (o === 'last') S.last = on;
    if (o === 'ton') S.ton = on;
    if (o === 'slow') { S.slow = on; applySlow(); }
  }));
  // Zeitlupe: alle CSS-Zeiten im Handy mal 4 (Platte, Symbol, Eindrücken)
  function applySlow() {
    const k = K();
    [['--t-tap', 90], ['--t-short', 150], ['--t-base', 240], ['--t-sel', 180]].forEach(([n, v]) => phone.style.setProperty(n, v * k + 'ms'));
  }

  // Wahl merken: localStorage „labor-wahl“ = { "tab-wechsel": "A" | "B" | "C", … andere Proben … }
  const KEY = 'labor-wahl', ID = 'tab-wechsel', NAMES = { A: 'So wie jetzt', B: 'Gleichzeitig', C: 'Sofort' };
  function readWahl() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function showMag() {
    const p = readWahl()[ID];
    wahl.querySelectorAll('button').forEach((b) => b.classList.toggle('picked', b.dataset.v === p));
    const mag = $('mag');
    mag.innerHTML = p === S.variant ? `${ic('check', 22, 'currentColor', 3)}<span>Gefällt mir</span>` : `${ic('heart', 22, 'currentColor', 2.4)}<span>Das gefällt mir</span>`;
    $('gemerkt').innerHTML = p ? `Gemerkt: <b>${p} · ${NAMES[p] || ''}</b>` : '';
  }
  $('mag').addEventListener('click', () => {
    const o = readWahl(); o[ID] = S.variant;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* ohne Speicher: nur anzeigen */ }
    showMag();
  });
  $('nochmal').innerHTML = `${ic('rotate-ccw', 22, 'currentColor', 2.4)}<span>Nochmal abspielen</span>`;
  $('nochmal').addEventListener('click', () => replay(0));

  // ---------------------------------------------------------------- Größe: Handy passt immer ganz auf den Bildschirm
  function fit() {
    const wide = window.innerWidth >= 900;
    const availW = wide ? Math.min(560, window.innerWidth - 480 - 64 - 64) : Math.min(window.innerWidth, 520) - 32 - 26;
    const availH = wide ? window.innerHeight - 48 - 26 : window.innerHeight - 96 - 26;
    const k = Math.max(0.5, Math.min(1, availW / 390, availH / 844));
    box.style.width = Math.round(390 * k) + 'px'; box.style.height = Math.round(844 * k) + 'px';
    phone.style.transform = `scale(${k})`;
    wahlPlateTo(true);
  }
  window.addEventListener('resize', fit);

  // schöne Umbrüche: die letzten drei Wörter eines Textes bleiben zusammen (kein einzelnes Wort allein in der letzten Zeile)
  function glue(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let last = null, n;
    while ((n = w.nextNode())) if (n.nodeValue.trim().split(/\s+/).length >= 3) last = n;
    if (!last) return;
    const v = last.nodeValue.replace(/\s+$/, ''), i = v.lastIndexOf(' '), j = i > 0 ? v.lastIndexOf(' ', i - 1) : -1;
    if (j > 0) last.nodeValue = v.slice(0, j) + ' ' + v.slice(j + 1, i) + ' ' + v.slice(i + 1);
  }
  document.querySelectorAll('.lab-frage, .lab-texte li > span, .lab-texte small, .lab-row .tx > span, .lab-tipp').forEach(glue);

  // ---------------------------------------------------------------- Start
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) $('rmHinweis').hidden = false;
  build('weg'); setOn('weg'); plateTo('weg', true);
  setVariant('A', true);
  fit(); applySlow(); initTon();
  // alle Monster-Bilder vorab laden und entpacken, damit kein Bild beim ersten Wechsel nachlädt (wäre in jeder Variante gleich störend)
  ['w0', 'w1', 'w2', 'w3', 'w4', 'w1-froh', 'w1-kampf', 'w0-kampf'].forEach((n) => { const im = new Image(); im.src = mon(n); if (im.decode) im.decode().catch(() => {}); });
  // Aufwärmen: alle Seiten einmal unsichtbar UNTER der echten Seite zeichnen. Sonst muss das Gerät die Monster-Bilder beim
  // allerersten Wechsel erst malen – das würde nur den ersten Versuch ruckeln lassen, egal welche Variante.
  const warm = document.createElement('div');
  warm.setAttribute('aria-hidden', 'true'); warm.inert = true;
  warm.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none';
  warm.innerHTML = ['monster', 'arena', 'ich'].map((n) => `<div class="sh-page ${PAGES[n].cls}" style="z-index:1"><div class="sh-scroll">${PAGES[n].full ? PAGES[n].html() : `<div class="sh-inner">${PAGES[n].html()}</div>`}</div></div>`).join('');
  phone.insertBefore(warm, phone.firstChild);
  window.addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => warm.remove(), 400))));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { wahlPlateTo(true); plateTo(S.target, true); });
})();
