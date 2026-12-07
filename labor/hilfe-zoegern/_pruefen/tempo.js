// Tempo-Messung (headless): Bildzeiten über 4 s und Verlauf der Ring-Deckkraft um den Hinweis herum
const path = require('path');
const { chromium, webkit } = require('playwright');
const url = require('url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
(async () => {
  for (const [eng, dpr, vp] of [['webkit', 1, { width: 390, height: 844 }], ['webkit', 2, { width: 390, height: 844 }], ['edge', 1, { width: 1440, height: 900 }]]) {
    const br = eng === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'msedge' });
    const pg = await (await br.newContext({ viewport: vp, deviceScaleFactor: dpr })).newPage();
    await pg.goto(url); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(async () => {
      LABOR.setVariant('C');
      const fr = []; let last = performance.now();
      await new Promise((res) => { const t0 = performance.now(); const loop = (t) => { fr.push(t - last); last = t; if (t - t0 < 4000) requestAnimationFrame(loop); else res(); }; requestAnimationFrame(loop); });
      fr.sort((a, b) => a - b);
      return { n: fr.length, med: fr[fr.length >> 1].toFixed(1), p95: fr[Math.floor(fr.length * 0.95)].toFixed(1), clock: (G.now - LABOR.st.lastInput).toFixed(0) };
    });
    console.log(eng, 'dpr', dpr, JSON.stringify(r));
    await br.close();
  }
})();
