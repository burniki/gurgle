// Unabhängige Prüfung: Touch-Tippen (WebKit 390), Überlauf, Konsolen-Fehler, Bildzeiten in echter Zeit (auch 4× gedrosselte CPU in Edge)
const pw = require('playwright'), path = require('path');
const url = require('url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const OUT = path.join(__dirname, 'review');
async function overflow(pg) {
  return pg.evaluate(() => {
    const W = document.documentElement.clientWidth, bad = [];
    if (document.documentElement.scrollWidth > W + 1) bad.push('Seite breiter als Fenster: ' + document.documentElement.scrollWidth);
    document.querySelectorAll('#page *').forEach((e) => { if (e.closest('#phone')) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); });
    // Texte, die abgeschnitten sind
    document.querySelectorAll('.tab span, .knopf span, #anders span, .marke em').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') bad.push('abgeschnitten: ' + e.textContent); });
    return bad.slice(0, 10);
  });
}
async function frames(pg, v, ms) {
  return pg.evaluate(async ([v, ms]) => {
    G.paused = false; LABOR.st.waitMs = 2000; LABOR.setVariant(v);
    const fr = []; let last = performance.now();
    await new Promise((res) => { const t0 = performance.now(); const loop = (t) => { fr.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(loop); else res(); }; requestAnimationFrame(loop); });
    fr.shift(); const s = fr.slice().sort((a, b) => a - b);
    const long = fr.filter((d) => d > 1.5 * s[s.length >> 1]).length;
    return { n: fr.length, med: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), max: +s[s.length - 1].toFixed(1), langsam: long, hint: !!LABOR.st.hint };
  }, [v, ms]);
}
(async () => {
  const errs = [];
  // 1) WebKit Handy mit Touch
  {
    const br = await pw.webkit.launch();
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage();
    pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push('[handy] ' + m.text()); });
    pg.on('pageerror', (e) => errs.push('[handy pageerror] ' + e));
    pg.on('requestfailed', (q) => errs.push('[handy fehlt] ' + q.url()));
    await pg.goto(url); await pg.waitForTimeout(1500);
    console.log('handy überlauf', JSON.stringify(await overflow(pg)));
    const tap = async (sel) => { await pg.locator(sel).first().scrollIntoViewIfNeeded(); await pg.waitForTimeout(250); const b = await pg.locator(sel).first().boundingBox(); await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    await tap('.tab[data-v="B"]'); await pg.waitForTimeout(900);
    const r1 = await pg.evaluate(() => ({ v: LABOR.st.v, stageTop: Math.round(document.getElementById('buehne-box').getBoundingClientRect().top), uhrBottom: Math.round(document.getElementById('uhr').getBoundingClientRect().bottom), H: innerHeight, scroll: scrollY }));
    console.log('handy nach Tab B', JSON.stringify(r1));
    // Tasten antippen: falsch (5) → Hinweis sofort, dann richtig (7)
    await pg.evaluate(() => { LABOR.restart(); });
    await tap('.key[data-d="5"]'); await pg.waitForTimeout(300);
    const r2 = await pg.evaluate(() => ({ hint: !!LABOR.st.hint, err: LABOR.st.errors[1], glowAt: LABOR.st.glowAt }));
    await pg.waitForTimeout(900);
    await tap('.key[data-d="7"]'); await pg.waitForTimeout(1300);
    const r3 = await pg.evaluate(() => ({ solved: LABOR.st.solved.join(','), active: LABOR.st.active }));
    console.log('handy tippen', JSON.stringify({ falsch: r2, richtig: r3 }));
    await tap('#warte-seg button[data-ms="3000"]'); await pg.waitForTimeout(200);
    console.log('handy wartezeit', await pg.evaluate(() => LABOR.st.waitMs));
    await tap('#gefaellt'); await pg.waitForTimeout(300);
    console.log('handy wahl', await pg.evaluate(() => localStorage.getItem('labor-wahl') + ' haken:' + !!document.querySelector('.tab.gewaehlt[data-v="B"]')));
    await pg.evaluate(() => localStorage.removeItem('labor-wahl'));
    for (const v of ['A', 'B', 'C']) console.log('handy webkit bilder', v, JSON.stringify(await frames(pg, v, 3500)));
    await pg.screenshot({ path: OUT + '/pr-handy.png' });
    await br.close();
  }
  // 2) Edge PC + Edge Handy mit 4× gedrosselter CPU
  for (const [name, vp, thr] of [['pc', { width: 1440, height: 900 }, 1], ['pc-4x', { width: 1440, height: 900 }, 4], ['handy-edge-4x', { width: 390, height: 844 }, 4]]) {
    const br = await pw.chromium.launch({ channel: 'msedge' });
    const ctx = await br.newContext({ viewport: vp, deviceScaleFactor: name.startsWith('handy') ? 3 : 1, hasTouch: name.startsWith('handy'), isMobile: name.startsWith('handy') });
    const pg = await ctx.newPage();
    pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`[${name}] ` + m.text()); });
    pg.on('pageerror', (e) => errs.push(`[${name} pageerror] ` + e));
    await pg.goto(url); await pg.waitForTimeout(1500);
    if (thr > 1) { const c = await ctx.newCDPSession(pg); await c.send('Emulation.setCPUThrottlingRate', { rate: thr }); }
    console.log(name, 'überlauf', JSON.stringify(await overflow(pg)));
    if (name === 'pc') { await pg.keyboard.press('5'); await pg.waitForTimeout(200); console.log('pc taste 5 → hinweis', await pg.evaluate(() => !!LABOR.st.hint)); }
    for (const v of ['A', 'B', 'C']) console.log(name, 'bilder', v, JSON.stringify(await frames(pg, v, 3500)));
    await pg.screenshot({ path: OUT + `/pr-${name}.png` });
    await br.close();
  }
  console.log(errs.length ? errs.join('\n') : 'Keine Konsolen-Fehler.');
})();
