// Zwei Werkzeuge aus der echten App, unverändert kopiert aus gurgel-prototyp/js/util.js.
// So rechnet die Probe mit denselben Kurven und derselben Feder wie das Spiel.
(function () {
  const G = (window.G = {});

  // Kurve aus 4 Zahlen wie CSS cubic-bezier(x1,y1,x2,y2) → Funktion t (0…1) → Fortschritt (util.js G.bezier)
  G.bezier = (x1, y1, x2, y2) => {
    const bx = (t) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t;
    const by = (t) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t;
    const dx = (t) => 3 * (1 - 3 * x2 + 3 * x1) * t * t + 2 * (3 * x2 - 6 * x1) * t + 3 * x1;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 6; i++) { const e = bx(t) - x, d = dx(t); if (Math.abs(e) < 1e-4 || Math.abs(d) < 1e-6) break; t -= e / d; }
      if (t < 0 || t > 1) { let a = 0, b = 1; t = x; for (let i = 0; i < 20; i++) { if (bx(t) < x) a = t; else b = t; t = (a + b) / 2; } }
      return by(t);
    };
  };

  // Feder (util.js G.springStep): Zustand s = { v: Wert, vel: Geschwindigkeit } läuft auf das Ziel zu.
  // omega = Kraft (je größer, desto schneller), zeta = Dämpfung (1 = kein Nachschwingen, kleiner = wackelt nach).
  G.springStep = (s, target, dt, omega, zeta = 1) => {
    const total = Math.min(dt, 120) / 1000; // bis 120 ms am Stück; Teilschritte halten die Feder ruhig
    const n = Math.max(1, Math.ceil((total * omega) / 0.2));
    const h = total / n;
    for (let i = 0; i < n; i++) {
      const a = -omega * omega * (s.v - target) - 2 * zeta * omega * s.vel;
      s.vel += a * h;
      s.v += s.vel * h;
    }
    return s.v;
  };
})();
