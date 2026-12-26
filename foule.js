// Bruits de supporters fabriqués par calcul : aucun enregistrement. Des centaines de petites voix, chacune passée dans deux résonances de voyelle.
(function (racine) {
  const SR = 22050;
  const VOYELLES = { a: [750, 1150], o: [430, 820], e: [520, 1750], m: [260, 900] };
  function fabrique(graine) {
    let g = graine; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, entre = (a, b) => a + (b - a) * h();
    // une voix : hauteur f0 vers f1, voyelle v ; boucle = la fin déborde sur le début, sans raccord audible
    function voix(s, boucle, t, d, f0, f1, v, vol) {
      const n = Math.floor(d * SR), i0 = Math.floor(t * SR), k = entre(0.92, 1.12), res = VOYELLES[v].map(f => { const r = Math.exp(-Math.PI * 130 / SR), w = 2 * Math.PI * f * k / SR; return [2 * r * Math.cos(w), -r * r, 1 - r]; });
      let ph = h(), a1 = 0, a2 = 0, b1 = 0, b2 = 0; const vib = entre(4, 6.5), p0 = h() * 6;
      for (let i = 0; i < n; i++) {
        const u = i / n, f = (f0 + (f1 - f0) * u) * (1 + 0.012 * Math.sin(p0 + i / SR * vib * 6.28)); ph += f / SR; if (ph >= 1) ph -= 1;
        const x = (1 - 2 * ph) * 0.8 + (h() * 2 - 1) * 0.45, env = Math.min(1, u * 9) * Math.min(1, (1 - u) * 4) * vol;
        const a = res[0][0] * a1 + res[0][1] * a2 + x * res[0][2]; a2 = a1; a1 = a;
        const b = res[1][0] * b1 + res[1][1] * b2 + x * res[1][2]; b2 = b1; b1 = b;
        let j = i0 + i; if (j >= s.length) { if (!boucle) break; j %= s.length; } s[j] += (a + b * 0.7) * env;
      }
    }
    function tambour(s, t, f, vol) { const i0 = Math.floor(t * SR); for (let i = 0; i < SR * 0.32 && i0 + i < s.length; i++) { const u = i / SR; s[i0 + i] += Math.sin(6.28 * (f * u + 1.6 * (1 - Math.exp(-u * 32)))) * Math.exp(-u * 13) * vol; } }
    function claque(s, t, vol) { for (let q = 0; q < 14; q++) { const i0 = Math.floor((t + h() * 0.03) * SR), v = vol * entre(0.3, 1); let y = 0; for (let i = 0; i < SR * 0.07 && i0 + i < s.length; i++) { const x = h() * 2 - 1; y += 0.55 * (x - y); s[i0 + i] += (x - y) * Math.exp(-i / SR * 75) * v; } } }
    const norme = (s, pic) => { let m = 0; for (const x of s) m = Math.max(m, Math.abs(x)); for (let i = 0; i < s.length; i++) s[i] *= pic / m; return s; };
    const hauteur = () => h() < 0.6 ? entre(130, 220) : entre(240, 420);
    return {
      // brouhaha continu, en boucle
      fond() { const s = new Float32Array(SR * 7); for (let i = 0; i < 420; i++) { const f = hauteur(); voix(s, true, h() * 7, entre(0.18, 0.7), f, f * entre(0.8, 1.25), 'aoe'[Math.floor(h() * 3)], entre(0.3, 1)); } return norme(s, 0.8); },
      // explosion de joie
      hourra() { const s = new Float32Array(SR * 3.2); for (let i = 0; i < 130; i++) { const f = hauteur() * 1.35, t = h() ** 2 * 1.3; voix(s, false, t, entre(0.8, 1.9), f, f * entre(0.85, 1.3), h() < 0.7 ? 'a' : 'e', 1 - t * 0.4); } return norme(s, 0.9); },
      // déception, tous ensemble
      oh() { const s = new Float32Array(SR * 1.7); for (let i = 0; i < 80; i++) { const f = hauteur() * 1.15; voix(s, false, h() * 0.12, entre(1, 1.5), f, f * 0.62, 'o', 1); } return norme(s, 0.85); },
      // 8 s : la tribune scande « CÔME ! » en tapant des mains, puis chante, avec les tambours
      chant() {
        const s = new Float32Array(SR * 8), notes = [[4, 1, 330], [5, 0.5, 330], [5.5, 0.5, 392], [6, 1, 440], [7, 1, 392], [8, 1, 330], [9, 1, 294], [10, 2, 262]], T = 0.5;
        for (const b of [0, 2, 12, 14]) { for (let i = 0; i < 26; i++) { const f = hauteur() * 1.1, t = b * T + h() * 0.05; voix(s, true, t, 0.4, f, f * 0.94, 'o', 1.2); voix(s, true, t + 0.33, 0.16, f * 0.94, f * 0.9, 'm', 0.9); } claque(s, (b + 1) * T, 0.09); claque(s, (b + 1.5) * T, 0.09); }
        for (const [b, d, f] of notes) for (let i = 0; i < 24; i++) { const q = f * (h() < 0.6 ? 0.5 : 1) * entre(0.985, 1.015); voix(s, true, b * T + h() * 0.05, d * T * 1.05, q, q, 'o', 0.9); }
        for (const b of [0, 1, 1.5, 2, 3, 3.5, 4, 5, 6, 6.5, 7, 8, 9, 10, 10.5, 11, 12, 13, 13.5, 14, 15, 15.5]) tambour(s, b * T, b % 2 ? 92 : 70, 0.5);
        return norme(s, 0.85);
      },
    };
  }
  const F = { SR, fabrique }; if (typeof module !== 'undefined') module.exports = F; else racine.F = F;
})(this);
