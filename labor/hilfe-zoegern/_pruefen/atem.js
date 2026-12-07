// Prüfer: Atmen in C, Bild bei voller und bei niedrigster Deckkraft (Mund-Ausschnitt)
const pw = require('playwright'), path = require('path');
const url = require('url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
(async () => {
  const br = await pw.chromium.launch({ channel: 'msedge' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  await pg.goto(url); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { G.paused = true; LABOR.setVariant('C'); });
  const hi = +(process.argv[2] || 6300), lo = hi + 700;
  await pg.evaluate((d) => G.seek(d), hi);
  const box = await pg.locator('#buehne').boundingBox();
  const clip = { x: box.x, y: box.y + box.height * 0.3, width: box.width, height: box.height * 0.45 };
  await pg.screenshot({ path: path.join(__dirname, 'review', 'atem-hoch.png'), clip });
  console.log(await pg.evaluate(() => LABOR.mouth.upper.map((t) => (+t.ringA).toFixed(2)).join('/')));
  await pg.evaluate((d) => G.seek(d), lo - hi);
  await pg.screenshot({ path: path.join(__dirname, 'review', 'atem-tief.png'), clip });
  console.log(await pg.evaluate(() => LABOR.mouth.upper.map((t) => (+t.ringA).toFixed(2)).join('/')));
  await br.close();
})();
