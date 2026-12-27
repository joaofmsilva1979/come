// Règles de la séance de tirs au but, sans affichage. Les deux appareils font le même calcul : même tir + même plongeon = même résultat.
(function (racine) {
  'use strict';
  const LIGNE = 400, PX = 92, BALLE_Y = 612, HORIZON = 226;   // écran de 720 de haut ; PX = pixels par mètre sur la ligne de but
  const LARG = 3.66, HAUT = 2.44, TIRS = 5, COURSE = 0.55, PLONGE = 0.42;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // tracé du doigt → tir. Où le doigt s'arrête = la cible ; sa vitesse = la force ; sa courbe = l'effet.
  function geste(pts, W) {
    if (pts.length < 2) return null;
    const d = pts[0], f = pts[pts.length - 1]; let i0 = 0, i1 = pts.length - 1;
    while (i0 < i1 - 1 && dist(pts[i0 + 1], d) < 10) i0++;   // le temps passé immobile, au départ ou à l'arrivée, ne ralentit pas le tir
    while (i1 > i0 + 1 && dist(pts[i1 - 1], f) < 10) i1--;
    if (d.y - f.y < 40) return null;
    let long = 0, ecart = 0; const cx = f.x - d.x, cy = f.y - d.y, corde = Math.hypot(cx, cy);
    for (let i = i0 + 1; i <= i1; i++) { long += dist(pts[i], pts[i - 1]); const e = (cy * (d.x - pts[i].x) + cx * (pts[i].y - d.y)) / corde; if (Math.abs(e) > Math.abs(ecart)) ecart = e; }
    const v = long / Math.max(16, pts[i1].t - pts[i0].t) * 1000, courbe = ecart / corde;
    let X = (f.x - W / 2) / PX, Y = (LIGNE - f.y) / PX;
    if (Y < 0) { X = (f.x - W / 2) * (BALLE_Y - LIGNE) / Math.max(30, BALLE_Y - f.y) / PX; Y = 0; }   // doigt arrêté avant le but : à ras de terre, dans la même direction
    return propre({ X, Y, p: (v - 450) / 1950, effet: Math.abs(courbe) < 0.05 ? 0 : courbe, passe: v < 450 });
  }
  // tout tir reçu du réseau repasse ici
  function propre(t) {
    const n = (v, a, b) => Number.isFinite(+v) ? Math.round(borne(+v, a, b) * 1000) / 1000 : 0;
    return { X: n(t.X, -9, 9), Y: n(t.Y, 0.12, 5), p: n(t.p, 0, 1), effet: n(t.effet, -0.35, 0.35), passe: !!t.passe };
  }
  const propreP = q => q && Number.isFinite(+q.x) && Number.isFinite(+q.y) && Number.isFinite(+q.t) ? { x: borne(+q.x, -3.4, 3.4), y: borne(+q.y, 0.25, 2.3), t: borne(+q.t, -COURSE, 9) } : null;
  const duree = t => t.passe ? 2 : 1.35 - 0.8 * t.p;
  const kmh = t => t.passe ? 12 : Math.round(35 + 75 * t.p);
  const echelle = u => PX * 20 / (9 + 11 * u);
  // u : 0 au départ, 1 sur la ligne de but
  function ballon(t, u, W) {
    if (t.passe) u = 0.6 * (1 - (1 - Math.min(1, u)) ** 2);
    const e = echelle(u), haut = t.passe || t.Y < 0.4 ? 0 : (1 - t.p) * 0.9, s = Math.sin(Math.PI * Math.min(1, u));
    const x = t.X * u + t.effet * 3.6 * s, y = (t.passe ? 0.12 : 0.12 + (t.Y - 0.12) * u) + haut * s;
    return { x: W / 2 + x * e, y: HORIZON + (BALLE_Y + 24 - HORIZON) * 9 / (9 + 11 * u) - y * e, r: 0.13 * e };
  }
  // où sont le corps et les gants, t secondes après la frappe
  function gardien(q, t) {
    const f = q ? 1 - (1 - borne((t - q.t) / PLONGE, 0, 1)) ** 2 : 0;
    if (!f) return { f: 0, corps: { x: 0, y: 0.35 }, mains: { x: 0, y: 1.35 } };
    const dx = q.x * f, dy = 0.9 + (q.y - 0.9) * f;
    return { f, corps: { x: dx * 0.5, y: 0.6 + (dy - 0.6) * 0.5 }, mains: { x: dx, y: dy } };
  }
  function resultat(t, q) {
    if (t.passe) return 'passe';
    const a = Math.abs(t.X);
    if (a < LARG + 0.14 && t.Y < HAUT + 0.14 && (a > LARG - 0.1 || t.Y > HAUT - 0.1)) return 'poteau';
    if (a > LARG || t.Y > HAUT) return 'dehors';
    const g = gardien(q, duree(t)), A = g.corps, B = g.mains, l = (B.x - A.x) ** 2 + (B.y - A.y) ** 2, k = l ? borne(((t.X - A.x) * (B.x - A.x) + (t.Y - A.y) * (B.y - A.y)) / l, 0, 1) : 0;
    return Math.hypot(t.X - A.x - k * (B.x - A.x), t.Y - A.y - k * (B.y - A.y)) < 0.52 ? 'arret' : 'but';
  }
  // liste : résultats dans l'ordre, un tireur sur deux. Cinq tirs chacun, puis mort subite.
  function score(liste) {
    const buts = [0, 0], tires = [0, 0]; liste.forEach((r, i) => { tires[i % 2]++; if (r === 'but') buts[i % 2]++; });
    let gagnant = null;
    if (liste.length <= TIRS * 2) { for (const j of [0, 1]) if (buts[j] > buts[1 - j] + TIRS - tires[1 - j]) gagnant = j; }
    else if (tires[0] === tires[1] && buts[0] !== buts[1]) gagnant = buts[0] > buts[1] ? 0 : 1;
    return { buts, tires, gagnant, tireur: liste.length % 2, subite: liste.length >= TIRS * 2 && gagnant === null };
  }
  // gardien de l'ordinateur : il lit le départ du ballon, donc l'effet le trompe
  function ordiPlonge(t, h = Math.random) {
    let x = t.X + t.effet * 3.5 + (h() - 0.5) * 2.6; if (h() < 0.3) x = -x;
    return propreP({ x, y: t.Y + (h() - 0.5) * 0.9, t: 0.2 + h() * 0.28 });
  }
  function ordiTire(n, h = Math.random) {
    const cote = h() < 0.5 ? -1 : 1, rate = h() < 0.1;
    return propre({ X: cote * (rate ? 3.6 + h() : 0.6 + h() * 2.7), Y: 0.2 + h() * 1.9, p: 0.05 + Math.min(n, 10) * 0.025 + h() * 0.3, effet: h() < 0.35 ? (h() - 0.5) * 0.5 : 0, passe: false });
  }
  const Tirs = { LIGNE, PX, BALLE_Y, LARG, HAUT, TIRS, COURSE, geste, propre, propreP, duree, kmh, ballon, gardien, resultat, score, ordiPlonge, ordiTire };
  if (typeof module !== 'undefined') module.exports = Tirs; else racine.Tirs = Tirs;
})(this);
