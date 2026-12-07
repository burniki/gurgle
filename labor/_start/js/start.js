/* Startseite des Probier-Labors: liest die gemerkten Wahlen und zeigt sie an den Karten und in „Meine Auswahl“. */
(function () {
  'use strict';

  const SPEICHER = 'labor-wahl'; // gemeinsamer Speicher aller Proben: { "probe": "B", … }

  // Namen der Varianten je Probe (so wie sie in der jeweiligen Probe auf den Knöpfen stehen)
  const PROBEN = {
    'tasten-sperre':         { titel: 'Tippen, während Gurgel putzt',   v: { A: 'So wie jetzt', B: 'Tipps merken', C: 'Schnell frei' } },
    'hilfe-zoegern':         { titel: 'Hinweis, wenn dein Kind zögert', v: { A: 'So wie jetzt', B: 'Erst Blick, dann Licht', C: 'Atmendes Licht' } },
    'rundenstart-uebergabe': { titel: 'Vom LOS GEHT’S ins Gesicht',     v: { A: 'So wie jetzt', B: 'Übergabe', C: 'Übergabe + Gruß' } },
    'tab-wechsel':           { titel: 'Tabs unten wechseln',            v: { A: 'So wie jetzt', B: 'Gleichzeitig', C: 'Sofort' } },
    'taste-loslassen':       { titel: 'Taste federt zurück',            v: { A: 'So wie jetzt', B: 'Kleiner Hüpfer', C: 'Weiche Feder' } },
    'boss-kauen':            { titel: 'Wie der Karies-Boss kaut',       v: { A: '3 kräftige', B: '4 mittlere', C: '6 kleine' } },
    'bonbon-flug':           { titel: 'Bonbons fliegen ins Glas',       v: { A: 'So wie jetzt', B: 'Schwung und Feder', C: 'Knackig ohne Schwung' } },
    'hinweis-farbe':         { titel: 'Farbe vom Hinweis-Rahmen',       v: { A: 'So wie jetzt (weiß)', B: 'Gold mit dunkler Kante', C: 'Blau mit dunkler Kante' } },
  };
  const REIHE = Object.keys(PROBEN);

  const $ = (id) => document.getElementById(id);
  const HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const KOPIE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>';
  const FERTIG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function lesen() {
    try { const o = JSON.parse(localStorage.getItem(SPEICHER) || '{}'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; }
    catch (e) { return {}; }
  }

  // Gespeicherten Wert in Buchstabe + Name übersetzen.
  // Meist steht nur „B“ drin; eine Probe speichert den ganzen Namen („B · 4 mittlere …“), darum zählt der erste Buchstabe.
  function deuten(id, wert) {
    const s = String(wert == null ? '' : wert).trim();
    if (!s) return null;
    const m = s.match(/^([A-Z])(?:$|[\s·:.)])/);
    const p = PROBEN[id];
    if (m) {
      const b = m[1];
      const name = p && p.v[b] ? p.v[b] : s.replace(/^[A-Z]\s*[·:.)]?\s*/, '');
      return { b, name, text: name ? `${b} · ${name}` : b };
    }
    return { b: '', name: s, text: s };
  }

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let kopierText = '';

  function zeigen() {
    const w = lesen();
    const gewaehlt = [];

    // Karten: Stand unten
    document.querySelectorAll('.probe[data-id]').forEach((a) => {
      const id = a.dataset.id, d = deuten(id, w[id]);
      const stand = a.querySelector('.stand');
      if (d) {
        stand.classList.add('gewaehlt');
        stand.innerHTML = `<span><i class="hk">${HAKEN}</i>${d.b ? `<b>${esc(d.b)}</b>` : ''}${esc(d.name)}</span>`;
        a.setAttribute('aria-label', `${PROBEN[id].titel}. Gewählt: ${d.text}`);
      } else {
        stand.classList.remove('gewaehlt');
        stand.innerHTML = '<span>Noch nicht gewählt</span>';
        a.removeAttribute('aria-label');
      }
    });

    // Reihenfolge wie die Karten, danach Wahlen von Proben, die hier (noch) keine Karte haben
    const ids = REIHE.concat(Object.keys(w).filter((k) => !PROBEN[k]));
    ids.forEach((id) => { const d = deuten(id, w[id]); if (d) gewaehlt.push({ id, d }); });

    // Meine Auswahl
    const liste = $('liste');
    liste.innerHTML = gewaehlt.map(({ id, d }) => `<li><span>${esc(PROBEN[id] ? PROBEN[id].titel : id)}</span><b>${esc(d.text)}</b></li>`).join('');
    liste.hidden = !gewaehlt.length;
    $('leer').hidden = !!gewaehlt.length;
    $('zaehler').textContent = `${gewaehlt.filter((g) => PROBEN[g.id]).length} von ${REIHE.length} gewählt`;

    kopierText = gewaehlt.length ? 'Probier-Labor: ' + gewaehlt.map(({ id, d }) => `${id} = ${d.text}`).join(', ') : '';
    $('kopieren').disabled = !gewaehlt.length;
    if ($('notfeld').value !== kopierText) { $('notfeld').value = kopierText; }
  }

  // ---------- Kopieren ----------
  const knopf = $('kopieren');
  let zurueckTimer = 0;
  function knopfNormal() { knopf.classList.remove('ok'); $('kopierSym').innerHTML = KOPIE; $('kopierText').textContent = 'Kopieren'; }
  function knopfFertig() {
    knopf.classList.remove('ok'); void knopf.offsetWidth; knopf.classList.add('ok');
    $('kopierSym').innerHTML = FERTIG; $('kopierText').textContent = 'Kopiert';
    clearTimeout(zurueckTimer); zurueckTimer = setTimeout(knopfNormal, 2200);
  }

  // alter Weg über ein unsichtbares Feld (für Geräte ohne Zwischenablage-Schnittstelle)
  function altKopieren(text) {
    const t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove(); return ok;
  }

  // Wenn gar nichts geht: Text sichtbar und markiert hinstellen
  function notloesung() {
    const f = $('notfeld'), h = $('nothinweis');
    f.value = kopierText; f.hidden = false; h.hidden = false;
    const finger = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    h.textContent = finger
      ? 'Kopieren ging hier nicht von allein. Der Text ist markiert: halte den Finger drauf und wähle Kopieren.'
      : 'Kopieren ging hier nicht von allein. Der Text ist markiert: drück jetzt Strg und C.';
    f.focus(); f.select(); f.setSelectionRange(0, f.value.length);
  }

  knopf.addEventListener('click', async () => {
    if (!kopierText) return;
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(kopierText); ok = true; } catch (e) { ok = false; }
    }
    if (!ok) ok = altKopieren(kopierText);
    if (ok) { knopfFertig(); $('notfeld').hidden = true; $('nothinweis').hidden = true; }
    else notloesung();
  });

  // ---------- Start ----------
  knopfNormal();
  zeigen();
  // Karten kommen beim ersten Öffnen sanft herein (nicht beim Zurückkehren aus einer Probe)
  document.body.classList.add('rein');
  setTimeout(() => document.body.classList.remove('rein'), 1200);

  // Zurück aus einer Probe (auch aus dem Zwischenspeicher des Browsers) oder Wahl in einem anderen Fenster: neu lesen
  window.addEventListener('pageshow', zeigen);
  window.addEventListener('storage', (e) => { if (!e.key || e.key === SPEICHER) zeigen(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) zeigen(); });
})();
