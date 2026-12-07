// Prüf-Skript (headless, stiehlt keinen Fokus): öffnet die Probe als Datei auf Handy- und PC-Größe,
// spielt jede Variante ab, sammelt Konsolen-Fehler und macht Bilder nach shots/.
// Start (aus gurgel-webkit): NODE_PATH=./node_modules node upg/r2/probier-labor/hilfe-zoegern/_pruefen/pruefen.js
const path = require('path');
const { chromium, webkit } = require('playwright');
const dir = path.resolve(__dirname, '..');
const url = require('url').pathToFileURL(path.join(dir, 'index.html')).href;
const shots = path.join(dir, 'shots');
const which = process.argv[2] || 'all';
(async () => {
  const runs = [
    { name: 'handy', vp: { width: 390, height: 844 }, eng: 'webkit', mobile: true },
    { name: 'pc', vp: { width: 1440, height: 900 }, eng: 'edge' },
  ];
  const errs = [];
  for (const r of runs) {
    if (which !== 'all' && which !== r.name) continue;
    const br = r.eng === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' });
    const ctx = await br.newContext({ viewport: r.vp, deviceScaleFactor: r.mobile ? 2 : 1, hasTouch: !!r.mobile, isMobile: false });
    const pg = await ctx.newPage();
    pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`[${r.name} ${m.type()}] ${m.text()}`); });
    pg.on('pageerror', (e) => errs.push(`[${r.name} pageerror] ${e}`));
    pg.on('requestfailed', (q) => errs.push(`[${r.name} fehlt] ${q.url()}`));
    await pg.goto(url); await pg.waitForTimeout(1200);
    for (const v of ['A', 'B', 'C']) {
      await pg.evaluate((v) => { G.paused = true; LABOR.setVariant(v); }, v);
      // Ablauf mit der Spieluhr der App vorgespult (G.seek, angehalten): gleiche Bilder auf jedem Rechner
      // 0,5 s · 3,5 s (denkt nach) · 4,5 s (B schaut) · 5,1 s (Hinweis kommt gerade) · 5,5 s · 6,5 s
      const at = [500, 3500, 4500, 5100, 5500, 6500];
      let done = 0;
      for (const ms of at) {
        await pg.evaluate((d) => G.seek(d), ms - done); done = ms;
        await pg.screenshot({ path: path.join(shots, `${r.name}-${v}-${String(ms).padStart(4, '0')}ms.png`) });
      }
      const s = await pg.evaluate(() => ({ now: G.now - LABOR.st.lastInput, hint: !!LABOR.st.hint, oa: LABOR.mouth.otherAlpha, ringA: LABOR.mouth.upper.map((t) => +t.ringA.toFixed(2)), alpha: LABOR.mouth.lower.map((t) => +t.alpha.toFixed(2)), emo: LABOR.eyes.emotion }));
      console.log(r.name, v, JSON.stringify(s));
    }
    // Tippen: falsche Zahl → Hinweis sofort, dann richtige Zahl (Uhr wieder vorgespult)
    const seek = (ms) => pg.evaluate((d) => G.seek(d), ms);
    await pg.evaluate(() => { G.paused = true; LABOR.setVariant('A'); });
    await seek(600);
    await pg.click('.key[data-d="5"]'); await seek(260);
    await pg.screenshot({ path: path.join(shots, `${r.name}-tipp-falsch.png`) });
    await seek(900);
    await pg.click('.key[data-d="7"]'); await seek(400);
    await pg.screenshot({ path: path.join(shots, `${r.name}-tipp-richtig.png`) });
    await seek(1200);
    await pg.screenshot({ path: path.join(shots, `${r.name}-naechster-zahn.png`) });
    // Variante oben antippen: die Bühne kommt ins Bild (Handy), so sieht man es beim Ausprobieren
    await pg.evaluate(() => { G.paused = false; window.scrollTo(0, 0); });
    await pg.click('.tab[data-v="C"]'); await pg.waitForTimeout(1500);
    await pg.evaluate(() => G.seek(5700));
    await pg.screenshot({ path: path.join(shots, `${r.name}-ansicht-nach-tab.png`) });
    await pg.click('#gefaellt'); await pg.waitForTimeout(400);
    const pick = await pg.evaluate(() => localStorage.getItem('labor-wahl'));
    console.log(r.name, 'wahl', pick);
    await pg.screenshot({ path: path.join(shots, `${r.name}-ganze-seite.png`), fullPage: true });
    await br.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Keine Konsolen-Fehler.');
})();
