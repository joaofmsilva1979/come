// Règles de la séance de tirs au but, sans affichage. Les deux appareils font le même calcul : même tir + même plongeon = même résultat.
(function (racine) {
  'use strict';
  // Tout est en mètres : X vers la droite du tireur, Y vers le haut. La vue (couché ou debout, tireur ou gardien) ne change que l'image.
  function vue(W, H, garde, marge = 0) {
    const debout = H > W, cx = W / 2; let v;   // px, loin : pixels par mètre sur la ligne de but et au point de penalty ; ligne, balle : leur hauteur à l'écran
    if (garde) v = debout ? { px: 90, loin: 40, ligne: H * 0.7, balle: H * 0.5, kg: 0.95, kt: 0.42, cote: 100 } : { px: 112, loin: 46, ligne: 620, balle: 408, kg: 0.78, kt: 0.42, cote: 100 };
    else v = debout ? { px: 72, loin: 215, ligne: H * 0.46, balle: H * 0.76, kg: 0.46, kt: 1.15, cote: 165 } : { px: 92, loin: 204.4, ligne: 400, balle: 636, kg: 0.52, kt: 0.82, cote: 118 };
    v.haut = (v.balle - v.ligne) / (v.loin - v.px); v.horizon = v.ligne - v.haut * v.px; v.herbe = garde ? v.balle - 34 : v.ligne - 28;
    return Object.assign(v, { garde: !!garde, cx, sens: garde ? -1 : 1, tab: debout ? Math.max(16, marge + 8) : 12, echelle: d => 1 / (d / v.loin + (1 - d) / v.px), metres: p => ({ x: v.sens * (p.x - cx) / v.px, y: (v.ligne - p.y) / v.px }) });
  }
  const LARG = 3.66, HAUT = 2.44, TIRS = 5, COURSE = 0.55, PLONGE = 0.42, PRISE = 0.44;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // tracé du doigt → tir. Où le doigt s'arrête = la cible ; sa vitesse = la force ; sa courbe = l'effet.
  function geste(pts, v) {
    if (pts.length < 2) return null;
    const d = pts[0], f = pts[pts.length - 1]; let i0 = 0, i1 = pts.length - 1;
    while (i0 < i1 - 1 && dist(pts[i0 + 1], d) < 10) i0++;   // le temps passé immobile, au départ ou à l'arrivée, ne ralentit pas le tir
    while (i1 > i0 + 1 && dist(pts[i1 - 1], f) < 10) i1--;
    if (d.y - f.y < 40) return null;
    let long = 0, ecart = 0; const cx = f.x - d.x, cy = f.y - d.y, corde = Math.hypot(cx, cy);
    for (let i = i0 + 1; i <= i1; i++) { long += dist(pts[i], pts[i - 1]); const e = (cy * (d.x - pts[i].x) + cx * (pts[i].y - d.y)) / corde; if (Math.abs(e) > Math.abs(ecart)) ecart = e; }
    const vite = long / Math.max(16, pts[i1].t - pts[i0].t) * 1000, courbe = ecart / corde;
    let { x: X, y: Y } = v.metres(f);
    if (Y < 0) { const b = v.balle - 0.12 * v.loin; X = (f.x - v.cx) * (b - v.ligne) / Math.max(30, b - f.y) / v.px; Y = 0; }   // doigt arrêté avant le but : à ras de terre, dans la même direction
    return propre({ X, Y, p: (vite - 450) / 3750, effet: Math.abs(courbe) < 0.05 ? 0 : courbe, passe: vite < 450 });
  }
  // tout tir reçu du réseau repasse ici
  function propre(t) {
    const n = (v, a, b) => Number.isFinite(+v) ? Math.round(borne(+v, a, b) * 1000) / 1000 : 0;
    return { X: n(t.X, -9, 9), Y: n(t.Y, 0.12, 5), p: n(t.p, 0, 1), effet: n(t.effet, -0.35, 0.35), passe: !!t.passe };
  }
  const propreP = q => q && Number.isFinite(+q.x) && Number.isFinite(+q.y) && Number.isFinite(+q.t) ? { x: borne(+q.x, -3.4, 3.4), y: borne(+q.y, 0.25, 2.3), t: borne(+q.t, -COURSE, 9) } : null;
  const duree = t => t.passe ? 2 : 1.3 - 0.8 * t.p;
  const kmh = t => t.passe ? 12 : Math.round(35 + 75 * t.p);
  // u : 0 au départ, 1 sur la ligne de but
  function ballon(t, u, v) {
    if (t.passe) u = 0.6 * (1 - (1 - Math.min(1, u)) ** 2);
    const e = v.echelle(1 - u), haut = t.passe || t.Y < 0.4 ? 0 : (1 - t.p) * 0.9, s = Math.sin(Math.PI * Math.min(1, u));
    const x = t.X * u + t.effet * 3.6 * s, y = (t.passe ? 0.12 : 0.12 + (t.Y - 0.12) * u) + haut * s;
return { x: v.cx + v.sens * x * e, y: v.horizon + v.haut * e - y * e, r: 0.13 * e + (v.garde ? 5 : 0) };   // au loin, un ballon à l'échelle serait invisible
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
    if (a < LARG + 0.14 && t.Y < HAUT + 0.14 && (a > LARG - 0.03 || t.Y > HAUT - 0.03)) return 'poteau';   // un peu plus à l'intérieur : poteau rentrant
    if (a > LARG || t.Y > HAUT) return 'dehors';
    return ecart(t, q) < PRISE ? 'arret' : 'but';
  }
  // distance entre le ballon et le gardien, du corps jusqu'aux gants, quand le ballon arrive
  function ecart(t, q) {
    const g = gardien(q, duree(t)), A = g.corps, B = g.mains, l = (B.x - A.x) ** 2 + (B.y - A.y) ** 2, k = l ? borne(((t.X - A.x) * (B.x - A.x) + (t.Y - A.y) * (B.y - A.y)) / l, 0, 1) : 0;
    return Math.hypot(t.X - A.x - k * (B.x - A.x), t.Y - A.y - k * (B.y - A.y));
  }
  const claque = (t, q) => ecart(t, q) > 0.24;   // du bout des gants : repoussé, pas capté
  // liste : résultats dans l'ordre, un tireur sur deux. Cinq tirs chacun, puis mort subite.
  function score(liste) {
    const buts = [0, 0], tires = [0, 0]; liste.forEach((r, i) => { tires[i % 2]++; if (r === 'but') buts[i % 2]++; });
    let gagnant = null;
    if (liste.length <= TIRS * 2) { for (const j of [0, 1]) if (buts[j] > buts[1 - j] + TIRS - tires[1 - j]) gagnant = j; }
    else if (tires[0] === tires[1] && buts[0] !== buts[1]) gagnant = buts[0] > buts[1] ? 0 : 1;
    return { buts, tires, gagnant, tireur: liste.length % 2, subite: liste.length >= TIRS * 2 && gagnant === null };
  }
  // l'ordinateur : trop = part du mauvais côté, flou = imprécision (m), leurre = combien l'effet le trompe, retard = réaction (s)
  const NIVEAUX = {
    facile: { trop: 0.4, flou: 3, leurre: 5, retard: 0.3, force: [0.05, 0.35], courbe: 0.2, feinte: 0, large: 2.4, rate: 0.14 },
    normal: { trop: 0.24, flou: 1.9, leurre: 3.5, retard: 0.2, force: [0.5, 0.8], courbe: 0.45, feinte: 0.35, large: 3, rate: 0.1 },
    pro: { trop: 0.17, flou: 1.35, leurre: 2, retard: 0.1, force: [0.6, 0.95], courbe: 0.7, feinte: 0.7, large: 3.3, rate: 0.06 },
  };
  function ordiPlonge(t, niv = 'normal', h = Math.random) {
    const N = NIVEAUX[niv]; let x = t.X + t.effet * N.leurre + (h() - 0.5) * N.flou; if (h() < N.trop) x = -x;
    return propreP({ x, y: t.Y + (h() - 0.5) * N.flou * 0.5, t: N.retard + h() * 0.2 });
  }
  function ordiTire(n, niv = 'normal', h = Math.random) {
    const N = NIVEAUX[niv], cote = h() < 0.5 ? -1 : 1, X = cote * (h() < N.rate ? 3.6 + h() * 0.6 : N.large * (0.35 + 0.65 * Math.sqrt(h())));
    return propre({ X, Y: 0.2 + h() * 2, p: N.force[0] + (N.force[1] - N.force[0]) * h() + Math.min(n, 10) * 0.005, effet: h() < N.courbe ? (h() < 0.5 ? -1 : 1) * (0.1 + h() * 0.2) : 0, passe: false });
  }
  const Tirs = { NIVEAUX, claque, vue, LARG, HAUT, TIRS, COURSE, geste, propre, propreP, duree, kmh, ballon, gardien, resultat, score, ordiPlonge, ordiTire };
  if (typeof module !== 'undefined') module.exports = Tirs; else racine.Tirs = Tirs;
})(this);
