// Kleine Bewegungs-Helfer (übernommen aus den Bewegungs-Prototypen vorarbeit/bewegung/proto/shared.js,
// die Kurven sind die der App aus css/style.css :root). Nur Werkzeug für diese Probe.
window.BW = (function () {
  'use strict';
  // Kurven wie in der App
  const E = {
    out: 'cubic-bezier(.2,.8,.2,1)',     // ankommen: schnell rein, weich aus
    in: 'cubic-bezier(.4,0,1,1)',        // gehen: weich los, schnell weg
    move: 'cubic-bezier(.65,0,.35,1)',   // Übergabe von A nach B
    pop: 'cubic-bezier(.3,1.5,.5,1)',    // verspielt: schießt kurz übers Ziel
    enter: 'cubic-bezier(.22,1,.36,1)',  // hereinkommen: sehr weich ausrollend
    weich: 'cubic-bezier(.45,0,.55,1)',  // weich hin und her (für das Nachfedern)
  };
  // Kurve wie CSS cubic-bezier(x1,y1,x2,y2) als Funktion: Zeitanteil 0…1 → Fortschritt
  // (gebraucht, um senkrecht und waagrecht verschiedene Kurven zu nehmen – das ergibt von selbst einen Bogen)
  function bez(x1, y1, x2, y2) {
    const bx = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
    const by = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1, t = x; for (let i = 0; i < 30; i++) { if (bx(t) < x) a = t; else b = t; t = (a + b) / 2; } return by(t); };
  }
  const F = { out: bez(0.2, 0.8, 0.2, 1), in: bez(0.4, 0, 1, 1), move: bez(0.65, 0, 0.35, 1) };
  return { E, F, bez };
})();
