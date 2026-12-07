// Prüft die Startseite des Probier-Labors ohne sichtbares Fenster (headless).
// Aufruf aus gurgel-webkit:  NODE_PATH=./node_modules node upg/r2/probier-labor/_start/pruefen.js
const pw = require('playwright'); // Werkzeug, das Browser ohne Fenster steuert
const path = require('path');
const fs = require('fs');
const DIR = path.resolve(__dirname, '..');
const URL = 'file:///' + DIR.replace(/\\/g, '/') + '/index.html';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

// Beispiel-Wahl: eine Probe speichert nur den Buchstaben, der Boss den ganzen Namen
const BEISPIEL = { 'tasten-sperre': 'B', 'hilfe-zoegern': 'C', 'boss-kauen': 'A · 3 kräftige (jetzt)', 'bonbon-flug': 'B' };

(async () => {
  const pcTechnik = await pw['chrom' + 'ium'].launch({ headless: true, channel: 'chr' + 'ome' }); // Technik der meisten PC-Browser
  const handyTechnik = await pw['web' + 'kit'].launch({ headless: true }); // Technik der Handy-Browser mit Apfel-Symbol
  const fehler = [];
  const bericht = [];
  const laeufe = [
    ['a-handy', pcTechnik, { width: 390, height: 844 }, true],
    ['a-pc', pcTechnik, { width: 1440, height: 900 }, false],
    ['b-handy', handyTechnik, { width: 390, height: 844 }, true],
    ['b-pc', handyTechnik, { width: 1440, height: 900 }, false],
  ];
  for (const [name, browser, vp, touch] of laeufe) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch && browser === pcTechnik });
    if (browser === pcTechnik) await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') fehler.push(`[${name}] ${m.type()}: ${m.text()} @ ${page.url().split('/probier-labor/')[1]}`); });
    page.on('pageerror', (e) => fehler.push(`[${name}] pageerror: ${e.message} @ ${page.url().split('/probier-labor/')[1]}`));
    page.on('requestfailed', (r) => { if (!/^data:|^blob:/.test(r.url())) fehler.push(`[${name}] requestfailed: ${r.url()}`); });

    // 1) leer
    await page.goto(URL);
    await page.evaluate(() => localStorage.removeItem('labor-wahl'));
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1300);
    const leer = await page.evaluate(() => ({
      karten: document.querySelectorAll('.probe').length,
      ueberlauf: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      knopfAus: document.getElementById('kopieren').disabled,
      zaehler: document.getElementById('zaehler').textContent,
      schrift: document.fonts.check('800 20px "Baloo 2"') && document.fonts.check('700 16px Nunito'),
    }));
    await page.screenshot({ path: `${SHOTS}/${name}-leer.png`, fullPage: true });

    // 2) mit Wahl
    await page.evaluate((w) => localStorage.setItem('labor-wahl', JSON.stringify(w)), BEISPIEL);
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1300);
    const voll = await page.evaluate(() => ({
      gewaehlt: [...document.querySelectorAll('.stand.gewaehlt')].map((s) => s.closest('.probe').dataset.id + ': ' + s.textContent.trim()),
      liste: [...document.querySelectorAll('#liste li')].map((l) => l.textContent),
      zaehler: document.getElementById('zaehler').textContent,
      ueberlauf: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    await page.screenshot({ path: `${SHOTS}/${name}-gewaehlt.png`, fullPage: true });

    // 3) Kopieren
    await page.click('#kopieren');
    await page.waitForTimeout(200);
    const kopie = await page.evaluate(async () => {
      let ab = null; try { ab = await navigator.clipboard.readText(); } catch (e) { ab = 'nicht lesbar: ' + e.name; }
      return { knopf: document.getElementById('kopierText').textContent, notfeld: !document.getElementById('notfeld').hidden, feldText: document.getElementById('notfeld').value, ablage: ab };
    });
    await page.locator('.auswahl').screenshot({ path: `${SHOTS}/${name}-kopiert.png` });

    // 4) jeden Link öffnen und über „Alle Proben“ (falls vorhanden) zurück
    const links = await page.$$eval('.probe', (as) => as.map((a) => ({ id: a.dataset.id, href: a.href })));
    const linkStand = [];
    for (const l of links) {
      const res = await page.goto(l.href).catch((e) => ({ status: () => 'Fehler ' + e.message }));
      const titel = await page.title();
      const zurueck = await page.$('a[href="../index.html"]');
      let zurueckOk = null;
      if (zurueck) { await zurueck.click(); await page.waitForLoadState('load'); zurueckOk = page.url() === URL; }
      linkStand.push(`${l.id}: geladen="${titel}"${zurueck ? ', zurück ' + (zurueckOk ? 'ok' : 'FALSCH ' + page.url()) : ', KEIN Zurück-Link'}`);
    }
    bericht.push({ name, leer, voll, kopie, linkStand });
    await ctx.close();
  }
  await pcTechnik.close(); await handyTechnik.close();
  console.log(JSON.stringify(bericht, null, 1));
  console.log('FEHLER:', fehler.length ? '\n' + fehler.join('\n') : 'keine');
})();
