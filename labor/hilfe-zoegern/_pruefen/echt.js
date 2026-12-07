// Prüfer: Bilder vom ECHTEN Rechen-Screen (Dev-Server :5317, Szene „Runde · Geführt“) zum Vergleich mit der Probe
const pw = require('playwright'), path = require('path');
const OUT = path.join(__dirname, 'review');
(async () => {
  const br = await pw.chromium.launch({ channel: 'msedge' });
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'de-DE', hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { localStorage.setItem('gurgel-lang', 'de'); });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://localhost:5317/index.html?stumm=1&nodev=0', { timeout: 120000 });
  await pg.waitForFunction(() => window.Shell && window.DevStates, null, { timeout: 90000 });
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => DevStates.run('l-glow'));
  await pg.waitForFunction(() => window.__devScene && window.__devScene.state !== 'running' && window.APP && APP.st.scene === 'calc', null, { timeout: 90000 });
  const t0 = Date.now();
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: OUT + '/echt-0s.png' });
  const info = await pg.evaluate(() => ({ round: APP.st.wRound, cfg: [CONFIG.glowLateFrom, CONFIG.glowLateMs], task: APP.TASKS && APP.TASKS[APP.st.task], up: APP.mouth.upper.map((t) => t.ring), low: APP.mouth.lower.map((t) => t.ring), oa: APP.mouth.otherAlpha, glowAt: APP.st.glowAt, now: G.now }));
  console.log(JSON.stringify(info));
  for (const s of [3500, 5600, 9000]) { await pg.waitForTimeout(s - (Date.now() - t0)); await pg.screenshot({ path: OUT + `/echt-${s}.png` }); console.log(s, JSON.stringify(await pg.evaluate(() => ({ up: APP.mouth.upper.map((t) => t.ring + ':' + (+t.ringA).toFixed(2)), oa: APP.mouth.otherAlpha, emo: APP.eyes.emotion })))); }
  console.log(errs.join('\n') || 'keine Fehler');
  await br.close();
})();
