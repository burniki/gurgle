// Prüfer: Filmstreifen der Bühne je Variante (Spieluhr vorgespult), um zu sehen, ob sich A/B/C wirklich unterscheiden.
// Start: NODE_PATH=./node_modules node .../_pruefen/film.js [5000|3000]
const pw = require('playwright'), path = require('path');
const url = require('url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const WAIT = +(process.argv[2] || 5000);
(async () => {
  const br = await pw.chromium.launch({ channel: 'msedge' });
  const pg = await (await br.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(url); await pg.waitForTimeout(1200);
  const L = WAIT / 1000;
  const at = [L - 2.2, L - 1.05, L - 0.85, L - 0.6, L - 0.01, L + 0.07, L + 0.2, L + 0.4, L + 0.7, L + 1.0, L + 1.4].map((s) => Math.round(s * 1000));
  const rows = [];
  for (const v of ['A', 'B', 'C']) {
    await pg.evaluate(([v, w]) => { G.paused = true; LABOR.st.waitMs = w; LABOR.setVariant(v); }, [v, WAIT]);
    let done = 0; const row = [];
    for (const ms of at) {
      await pg.evaluate((d) => G.seek(d), ms - done); done = ms;
      const b = await pg.locator('#buehne').screenshot();
      const s = await pg.evaluate(() => ({ r: LABOR.mouth.upper.map((t) => (+t.ringA).toFixed(2)).join('/'), oa: (+LABOR.mouth.upper[3].alpha).toFixed(2), emo: LABOR.eyes.emotion }));
      row.push({ img: b.toString('base64'), cap: `${(ms / 1000).toFixed(2)}s ${s.emo} r${s.r} a${s.oa}` });
    }
    rows.push({ v, row });
  }
  const html = '<body style="margin:0;background:#222;color:#fff;font:11px sans-serif">' + rows.map((r) => `<div style="display:flex;gap:4px;margin:4px"><b style="width:20px;font-size:20px">${r.v}</b>` + r.row.map((c) => `<div style="width:170px"><img src="data:image/png;base64,${c.img}" style="width:170px"><div>${c.cap}</div></div>`).join('') + '</div>').join('') + '</body>';
  const p2 = await (await br.newContext({ viewport: { width: 1960, height: 1200 } })).newPage();
  await p2.setContent(html); await p2.waitForTimeout(300);
  await p2.screenshot({ path: path.join(__dirname, 'review', `film-${WAIT}.png`), fullPage: true });
  console.log(errs.join('\n') || 'keine Fehler');
  await br.close();
})();
