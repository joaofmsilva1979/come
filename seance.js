'use strict';
// Séance de tirs au but au doigt : contre l'ordinateur, ou Côme contre Charlie en ligne.
const SERVEUR = ['localhost', '127.0.0.1'].includes(location.hostname) ? new URLSearchParams(location.search).get('serveur') || '' : '';   // adresse du serveur, vide tant qu'il n'est pas en ligne
const NOMS = { come: 'Côme', charlie: 'Charlie' }, autre = q => q === 'come' ? 'charlie' : 'come', R = Tirs;
const DELAI = 15;   // secondes pour tirer
let D = null;   // séance en cours

function ouvrirSeance(premier, enLigne, id = 0) {
  toutLacher(); taire(); $('tirs').classList.remove('ouvert'); $('defi').classList.remove('ouvert');
  D = { premier, enLigne, id, liste: [], phase: 'vise', t: 0, tir: null, plonge: null, fini: false, trace: null, confettis: [], sortie: 0, attente: 0, revanche: false, demande: false, vu: { vise: 0, garde: 0 } };
  etat = 'tirs'; dire('allez', true);
}
const Moi = () => Ligne.moi, tireur = () => R.score(D.liste).tireur ? autre(D.premier) : D.premier;
function quitterSeance(dit = true) { if (D && D.enLigne && dit) Ligne.envoyer({ t: 'quitte' }); D = null; taire(); etat = 'titre'; }

function frapper(tir) { D.tir = tir; D.phase = 'course'; D.t = -R.COURSE; D.plonge = null; D.trace = null; D.frappe = false; if (D.enLigne && tireur() === Moi()) Ligne.envoyer({ t: 'tir', n: D.liste.length, tir }); else if (!D.enLigne && tireur() === Moi()) D.plonge = R.ordiPlonge(tir); }
function conclure() {
  const r = R.resultat(D.tir, D.plonge), moiTire = tireur() === Moi(); D.arrivee = R.ballon(D.tir, 1, W); D.quiTirait = tireur(); D.liste.push(r); D.phase = 'bilan'; D.t = 0; D.dernier = r;
  if (r === 'but') { reaction('clameur', 0.9); dire(D.liste.length % 2 ? 'but' : 'goal', true, 3.2); SONS.but1(); secousse = 0.25; for (let i = 0; i < 80; i++) { const a = Math.random() * 6.3, v = 100 + Math.random() * 500; D.confettis.push({ x: D.arrivee.x, y: D.arrivee.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, t: 1.6, c: ['#ff4d4d', JAUNE, '#fff', '#3fa7ff', '#58d06b'][i % 5] }); } }
  else { (r === 'poteau' ? SONS.bloc : r === 'arret' ? SONS.arret : SONS.vide)(); reaction('silence', 1); if (r === 'arret') { if (!moiTire) dire('bienjoue', true); reaction('clameur', 0.4); } }
}
function suivant() {
  const s = R.score(D.liste); D.tir = D.plonge = null; D.t = 0; D.attente = 0;
  if (s.gagnant === null) { D.phase = 'vise'; if (s.subite && !D.subite) D.subite = 2.5; return; }
  D.phase = 'fin'; const g = s.gagnant ? autre(D.premier) : D.premier; D.gagnant = g; if (g === Moi()) { SONS.mat(); reaction('clameur', 1); } else SONS.toc();
}
function revanche() {
  if (!D.enLigne) { ouvrirSeance(autre(D.premier), false); return; }
  if (D.demande) { const p = autre(D.premier), id = D.id + 1; Ligne.envoyer({ t: 'ok', premier: p, id }); ouvrirSeance(p, true, id); } else { D.revanche = true; Ligne.envoyer({ t: 'defi', revanche: true }); }
}

// ---------- Doigt ----------
let trait = null;
const FERMER = () => ({ x: W - SR - 56, y: 56, r: 34 });
function doigtBas(p, e) {
  const u = FERMER();
  if (Math.hypot(p.x - u.x, p.y - u.y) < 48) { if (D.phase === 'fin' || D.sortie > 0) quitterSeance(); else D.sortie = 3; return; }
  if (D.phase === 'fin') { if (D.t > 1) { if (p.x < W / 2) revanche(); else quitterSeance(); } return; }
  if (!trait) trait = { id: e.pointerId, pts: [{ ...p, t: e.timeStamp }] };
}
function doigtBouge(e) {
  if (!trait || e.pointerId !== trait.id) return;
  const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) trait.pts.push({ ...versJeu(q), t: q.timeStamp });
}
function doigtHaut(e, annule) {
  if (!trait || e.pointerId !== trait.id) return; const pts = trait.pts; trait = null; if (annule || !D) return;
  const f = { ...versJeu(e), t: e.timeStamp }; pts.push(f);
  if (tireur() === Moi()) { if (D.phase !== 'vise' || attendAutre()) return; const t = R.geste(pts, W); if (t) frapper(t); else D.aide = 2; }
  else if (D.phase === 'course' && !D.plonge) {   // le gardien plonge là où le doigt s'arrête
    D.plonge = R.propreP({ x: (f.x - W / 2) / R.PX, y: (R.LIGNE - f.y) / R.PX, t: D.t }); if (D.enLigne) Ligne.envoyer({ t: 'plonge', n: D.liste.length, q: D.plonge });
  }
}
const attendAutre = () => D.enLigne && !Ligne.la;

// ---------- Déroulement ----------
function avancerSeance(dt) {
  const moiTire = tireur() === Moi(); D.sortie -= dt; if (D.aide > 0) D.aide -= dt; if (D.subite > 0) D.subite -= dt;
  if (attendAutre() && D.phase !== 'fin') { D.attente += dt; if (D.attente > 30) { D.phase = 'fin'; D.t = 0; D.abandon = true; D.gagnant = null; } if (D.phase !== 'bilan') return; } else D.attente = 0;
  if (D.phase === 'vise') {
    D.t += dt;
    if (moiTire && D.t > DELAI && !trait) frapper(R.propre({ X: 0, Y: 0, p: 0, passe: true }));
    if (!moiTire && !D.enLigne && D.t > 1.6) frapper(R.ordiTire(D.liste.length));
  } else if (D.phase === 'course') {
    const fin = R.duree(D.tir), sait = !D.enLigne || !moiTire || D.recu;
    // la réponse du gardien n'est pas encore arrivée : ralenti juste avant la ligne
    if (!sait && D.t > fin * 0.8) dt *= Math.max(0.03, (fin - D.t) / fin);
    D.t += dt; if (!D.frappe && D.t >= 0) { D.frappe = true; SONS.tir(); }
    if (D.t >= fin && sait) { if (D.enLigne && !moiTire) Ligne.envoyer({ t: 'fin', n: D.liste.length, q: D.plonge }); D.recu = false; conclure(); }
  } else if (D.phase === 'bilan') { D.t += dt; if (D.t > 2.1) suivant(); }
  else D.t += dt;
}

// ---------- Dessin ----------
function ecranSeance(dt, now) {
  avancerSeance(dt); if (!D) return; secousse -= dt;
  const M = W / 2, P = R.PX, L = R.LIGNE, tir = tireur(), tr = D.phase === 'bilan' ? D.quiTirait : tir, ga = autre(tr), moiTire = tr === Moi(), g = M - R.LARG * P, d = M + R.LARG * P, h = L - R.HAUT * P;
  ctx.save(); if (secousse > 0) ctx.translate(0, Math.sin(now / 11) * 5);
  fondSeance(); // cage
  ctx.fillStyle = 'rgba(20,24,40,.42)'; ctx.beginPath(); ctx.moveTo(g, h); ctx.lineTo(d, h); ctx.lineTo(d - 34, L - 24); ctx.lineTo(g + 34, L - 24); ctx.fill();
  const bosse = D.phase === 'bilan' && D.dernier === 'but' ? Math.max(0, 1 - D.t * 1.6) : 0; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.beginPath();
  const tire = (x, y) => { if (!bosse) return [x, y]; const q = Math.hypot(x - D.arrivee.x, y - D.arrivee.y), k = Math.max(0, 1 - q / 130) * bosse * 26; return [x + (x - D.arrivee.x) / (q + 1) * k, y + (y - D.arrivee.y) / (q + 1) * k - k * 0.5]; };
  for (let i = 0; i <= 26; i++) for (let j = 0; j <= 6; j++) { const u = i / 26, v = j / 6; ctx[j ? 'lineTo' : 'moveTo'](...tire(g + (d - g) * u + (0.5 - u) * 68 * v, h + (L - 24 - h) * v)); }
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 26; i++) { const u = i / 26, v = j / 8; ctx[i ? 'lineTo' : 'moveTo'](...tire(g + (d - g) * u + (0.5 - u) * 68 * v, h + (L - 24 - h) * v)); } ctx.stroke();
  // ballon au fond : derrière le gardien
  const derriere = D.phase === 'bilan' && D.dernier === 'but'; if (derriere) ballonSeance();
  dessinerGardien(ga, now);
  ctx.lineCap = 'round'; for (const [l, c] of [[17, ENCRE], [10, '#fff']]) { ctx.lineWidth = l; ctx.strokeStyle = c; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(g - 5, L); ctx.lineTo(g - 5, h - 5); ctx.lineTo(d + 5, h - 5); ctx.lineTo(d + 5, L); ctx.stroke(); }
  dessinerTireur(tr, now); if (!derriere) ballonSeance();
  for (const c of D.confettis) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 700 * dt; ctx.fillStyle = c.c; ctx.fillRect(c.x - 5, c.y - 5, 10, 10); } D.confettis = D.confettis.filter(c => c.t > 0);
  if (trait) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [l, c] of [[18, 'rgba(29,16,38,.5)'], [10, moiTire ? JAUNE : '#6fe0ff']]) { ctx.lineWidth = l; ctx.strokeStyle = c; ctx.beginPath(); for (const p of trait.pts) ctx.lineTo(p.x, p.y); ctx.stroke(); } const f = trait.pts[trait.pts.length - 1]; ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, 7); ctx.stroke(); }
  ctx.restore(); tableau(); messages(now, moiTire, tr, ga);
}
function fondSeance() {
  fond('stade', 540); const y = L_HERBE; for (let i = 0; i < 9; i++) { const a = y + (H - y) * (i / 9) ** 1.5, b = y + (H - y) * ((i + 1) / 9) ** 1.5; ctx.fillStyle = i % 2 ? '#2f9e45' : '#37b04f'; ctx.fillRect(0, a, W, b - a + 1); }
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, R.LIGNE + 2); ctx.lineTo(W, R.LIGNE + 2); ctx.moveTo(W / 2 - 470, R.LIGNE + 2); ctx.lineTo(W / 2 - 570, 478); ctx.lineTo(W / 2 + 570, 478); ctx.lineTo(W / 2 + 470, R.LIGNE + 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(W / 2, 637, 20, 7, 0, 0, 7); ctx.fill();
}
const L_HERBE = 372;
function ballonSeance() {
  let b, rot = 0;
  if (D.phase === 'course' && D.t > 0) { const f = R.duree(D.tir), u = Math.min(1, D.t / f); rot = D.t * (6 + D.tir.p * 20) * (D.tir.effet < 0 ? -1 : 1); for (let i = 5; i > 0; i--) { const q = R.ballon(D.tir, Math.max(0, u - i * 0.03 / f), W); ctx.globalAlpha = 0.1 * (6 - i) * (0.4 + D.tir.p); ctx.fillStyle = D.tir.effet ? '#8ff0ff' : '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.9, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; b = R.ballon(D.tir, u, W); }
  else if (D.phase === 'bilan') {
    b = { ...D.arrivee }; const t = D.t, bas = R.LIGNE - 14;
    if (D.dernier === 'but') { b.y = Math.min(bas - 14, b.y + 500 * t * t); b.r *= 0.9; }
    else if (D.dernier === 'arret') { const m = mainsEcran(); b.x = m.x; b.y = m.y; }
    else if (D.dernier === 'poteau') { const s = Math.sign(D.tir.X) || 1; b.x += (D.tir.Y > R.HAUT - 0.1 ? 60 : -s * 190) * t; b.y = Math.min(bas + 90, b.y - 60 * t + 520 * t * t); b.r *= 1 + t * 0.4; }
    else if (D.dernier === 'dehors') { b.y -= 60 * t; b.x += D.tir.X * 40 * t; b.r *= Math.max(0.3, 1 - t * 0.8); if (t > 0.9) return; }
    else b = R.ballon(D.tir, 1, W);
  } else if (D.phase === 'fin') return; else b = R.ballon({ X: 0, Y: 0.12, p: 1, effet: 0 }, 0, W);
  ombreSol(b.x, b.r); ballon(b.x, b.y, b.r, rot);
}
function ombreSol(x, r) { const u = Math.max(0, Math.min(1, (r / 0.13 / R.PX - 1) / 1.22)), y = R.LIGNE + 6 + (637 - R.LIGNE - 6) * u; ctx.fillStyle = 'rgba(10,40,15,.3)'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.35, 0, 0, 7); ctx.fill(); }
const tGardien = () => D.phase === 'bilan' ? R.duree(D.tir) + D.t : D.t;
function mainsEcran() { const q = R.gardien(D.plonge, tGardien()), c = Math.min(1, Math.max(0, D.phase === 'bilan' ? (D.t - 0.15) / 0.5 : 0)); return { x: W / 2 + q.mains.x * R.PX, y: R.LIGNE - (q.mains.y * (1 - c) + Math.min(q.mains.y, 0.45) * c) * R.PX, f: q.f, c }; }
function dessinerGardien(n, now) {
  if (D.phase === 'fin') return;
  const P = R.PX, M = W / 2, vole = (D.phase === 'course' || D.phase === 'bilan') && D.plonge ? mainsEcran() : null, k = 0.52;
  ctx.fillStyle = 'rgba(10,40,15,.3)'; ctx.beginPath(); ctx.ellipse(M + (vole ? (vole.x - M) * 0.5 : 0), R.LIGNE + 6, 46, 8, 0, 0, 7); ctx.fill();
  if (D.phase === 'bilan' && D.t > 1.05) { const x = vole ? M + (vole.x - M) * 0.6 : M; pose(n, D.dernier === 'but' ? 'decu' : 'victoire', x, R.LIGNE + 8 - (D.dernier === 'but' ? 0 : Math.abs(Math.sin(now / 160)) * 16), k); return; }
  if (!vole || !vole.f) { const x = M + Math.sin(now / 330) * 16; for (const s of [-1, 1]) bras(n, x + s * 17, R.LIGNE - 58, x + s * 52, R.LIGNE - 80 + Math.cos(now / 200) * 6); pose(n, 'face', x, R.LIGNE + 8, k); for (const s of [-1, 1]) gant(x + s * 54, R.LIGNE - 84 + Math.cos(now / 200) * 6, s * 0.3); return; }
  // plongeon : le corps s'étire du sol vers les gants
  const px = M + (vole.x - M) * 0.32, py = R.LIGNE + 6 - (vole.y < R.LIGNE - 150 ? 34 : 6) * vole.f * (1 - vole.c), a = Math.atan2(vole.x - px, py - vole.y), l = Math.hypot(vole.x - px, py - vole.y);
  const ux = Math.cos(a) * 19, uy = Math.sin(a) * 19, q = Math.max(0.46, Math.min(0.62, l / 330)), ex = px + Math.sin(a) * 118 * q, ey = py - Math.cos(a) * 118 * q;
  for (const s of [-1, 1]) bras(n, ex + s * ux * 1.3, ey + s * uy * 1.3, vole.x + s * ux, vole.y + s * uy, s * 9);
  ctx.save(); ctx.translate(px, py); ctx.rotate(a); pose(n, 'face', 0, 0, q); ctx.restore(); gant(vole.x - ux, vole.y - uy, a - 0.2); gant(vole.x + ux, vole.y + uy, a + 0.2);
}
// bras tendu, passé derrière la tête quand il plonge
function bras(n, x, y, X, Y, creux = 0) { const l = Math.hypot(X - x, Y - y) || 1, cx = (x + X) / 2 - (Y - y) / l * creux, cy = (y + Y) / 2 + (X - x) / l * creux; ctx.lineCap = 'round'; for (const [e, c] of [[20, ENCRE], [12, n === 'come' ? '#1f6fd6' : '#e3202a']]) { ctx.lineWidth = e; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, X, Y); ctx.stroke(); } }
function gant(x, y, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#ff8a1f'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-15, -17, 30, 32, 11); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-11, 5, 22, 6); ctx.restore(); }
function dessinerTireur(n, now) {
  const M = W / 2, y = 672; let nom = 'dos', x = M - 118;
  if (D.phase === 'course') { nom = D.t < -0.12 ? 'elan' : D.t < 0.4 ? 'frappe' : 'dos'; x = M - 150 + 60 * Math.min(1, (D.t + R.COURSE) / R.COURSE); }
  if (D.phase === 'bilan') { x = M - 90 - Math.min(1, D.t) * 60; nom = D.dernier === 'but' ? 'victoire' : 'decu'; }
  if (D.phase === 'fin') return;
  const saut = nom === 'victoire' ? Math.abs(Math.sin(now / 150)) * 26 : 0; ctx.fillStyle = 'rgba(10,40,15,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 66, 11, 0, 0, 7); ctx.fill(); pose(n, nom, x, y - saut, 0.82);
}
function tableau() {
  const s = R.score(D.liste), M = W / 2, tours = Math.max(R.TIRS, Math.ceil(D.liste.length / 2) + (s.subite && D.liste.length % 2 === 0 ? 1 : 0)), debut = tours - R.TIRS;
  boite(M - 350, 12, 700, 92, 24, 'rgba(18,38,63,.9)', 4);
  for (const j of [0, 1]) {   // Côme toujours à gauche
    const n = j ? 'charlie' : 'come', i = n === D.premier ? 0 : 1, c = M + (j ? 205 : -205); texte(NOMS[n] + (n === Moi() ? ' (toi)' : ''), c, 46, 27, D.phase !== 'fin' && tireur() === n ? JAUNE : IVOIRE);
    for (let q = 0; q < R.TIRS; q++) { const r = D.liste[(q + debut) * 2 + i], x = c + (q - 2) * 40; ctx.fillStyle = r ? r === 'but' ? '#2fc45a' : '#e8352f' : 'rgba(255,255,255,.22)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, 76, 14, 0, 7); ctx.fill(); ctx.stroke(); if (r) { ctx.lineWidth = 4; ctx.beginPath(); if (r === 'but') { ctx.moveTo(x - 6, 76); ctx.lineTo(x - 1, 82); ctx.lineTo(x + 7, 70); } else { ctx.moveTo(x - 5, 71); ctx.lineTo(x + 5, 81); ctx.moveTo(x + 5, 71); ctx.lineTo(x - 5, 81); } ctx.stroke(); } }
  }
  const b = q => s.buts[q === D.premier ? 0 : 1]; texte(`${b('come')} – ${b('charlie')}`, M, 74, 46);
  const u = FERMER(); rond(u, false, 34, D.sortie > 0 ? '#e8352f' : '#12263f'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(u.x - 11, u.y - 11); ctx.lineTo(u.x + 11, u.y + 11); ctx.moveTo(u.x + 11, u.y - 11); ctx.lineTo(u.x - 11, u.y + 11); ctx.stroke(); if (D.sortie > 0) texte('Encore pour quitter', W - SR - 24, 122, 22, IVOIRE, 'right');
}
function messages(now, moiTire, tr, ga) {
  const M = W / 2;
  if (attendAutre() && D.phase !== 'fin') { voile(0.4); texte(`${NOMS[autre(Moi())]} a perdu la connexion…`, M, 300, 44, JAUNE); texte(`On attend encore ${Math.ceil(30 - D.attente)} s`, M, 352, 30); return; }
  if (D.phase === 'vise') {
    if (D.subite > 0) texte('MORT SUBITE !', M, 300, 84, JAUNE);
    if (moiTire) {
      const reste = Math.ceil(DELAI - D.t); texte(D.aide > 0 ? 'Glisse vers le but !' : 'À toi de tirer !', M, 152, 40, JAUNE);
      if (D.liste.length < 4 && !trait) { texte('Vite = tir canon · Doucement = petite passe · En courbe = effet', M, 706, 25); const u = (now / 1500) % 1, q = Math.min(1, u * 1.5), x = M + 210 * q + 60 * Math.sin(Math.PI * q), y = 600 - 340 * q; ctx.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 0.95; ctx.fillStyle = '#fff'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 21, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
      if (reste <= 5) texte(Math.max(0, reste), W - SR - 110, 420, 90, '#ff6a5d');
    } else { texte(`Tu gardes le but ! ${NOMS[tr]} va tirer…`, M, 152, 36, '#8ff0ff'); if (D.liste.length < 4) texte('Dès qu’il tire, glisse là où tu veux plonger', M, 706, 27); }
  } else if (D.phase === 'course' && !moiTire && !D.plonge && D.t > -0.3) texte('PLONGE !', M, 160, 52, '#8ff0ff');
  else if (D.phase === 'bilan') {
    const t = { but: 'BUT !', arret: 'ARRÊT !', poteau: 'POTEAU !', dehors: 'À CÔTÉ !', passe: 'Petite passe…' }[D.dernier], bon = moiTire === (D.dernier === 'but'); texte(t, M, 262 - Math.min(1, D.t * 5) * 20, 60 + Math.min(1, D.t * 6) * 50, bon ? JAUNE : IVOIRE);
    if (D.tir && !D.tir.passe) texte(`${R.kmh(D.tir)} km/h${Math.abs(D.tir.effet) > 0.09 ? ' · avec effet !' : ''}`, M, 296, 32);
  } else if (D.phase === 'fin') {
    voile(0.55); const v = D.gagnant; texte(D.abandon ? `${NOMS[autre(Moi())]} est parti` : `${NOMS[v].toUpperCase()} GAGNE !`, M, 200, D.abandon ? 60 : 92, JAUNE);
    if (v) { pose(v, 'victoire', M - 110, 540 - Math.abs(Math.sin(now / 200)) * 24, 0.95); pose(autre(v), 'decu', M + 130, 540, 0.72); }
    if (D.t > 1) { const parti = D.abandon || attendAutre(); if (!parti) { boite(M - 370, 578, 350, 84, 30, D.demande ? '#2fc45a' : '#e8352f', 5); texte(D.demande ? 'Revanche acceptée ?' : D.revanche ? 'On attend…' : 'Revanche', M - 195, 632, D.demande ? 30 : 36); } boite(M + 20, 578, 350, 84, 30, '#12263f', 5); texte('Terminer', M + 195, 632, 36); }
  }
}

// ---------- En ligne ----------
// calcul lent exprès : essayer des milliers de mots pour trouver la salle devient trop long
const empreintes = {};
async function empreinte(mot) {
  if (!empreintes[mot]) { const o = new TextEncoder(), k = await crypto.subtle.importKey('raw', o.encode(mot), 'PBKDF2', false, ['deriveBits']); empreintes[mot] = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: o.encode('come-defi'), iterations: 300000 }, k, 256); }
  return empreintes[mot];
}
// Le code secret reste sur l'appareil : seule son empreinte part au serveur, pour ouvrir la bonne salle.
const Ligne = {
  ws: null, moi: 'come', code: '', la: false, ouvert: false, double: false, attend: false, essai: 0, vie: 0,
  envoyer(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); },
  async connecter() {
    clearTimeout(this.minuterie); this.fermer(); if (!SERVEUR || this.code.length < 8 || document.hidden || this.double) { montrerLigne(); return; }
    const tour = ++this.vie, h = await empreinte(this.code); if (tour !== this.vie) return;
    const w = this.ws = new WebSocket(`${SERVEUR}/salle/${[...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')}/${this.moi}`);
    w.onopen = () => { if (w !== this.ws) return; this.ouvert = true; this.essai = 0; this.pong = Date.now(); montrerLigne(); };
    w.onmessage = e => { if (w !== this.ws) return; this.pong = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } recevoir(m); };
    w.onclose = e => { if (w !== this.ws) return; this.ws = null; this.ouvert = this.la = false; if (e.code === 4001) this.double = true; else this.minuterie = setTimeout(() => this.connecter(), Math.min(15000, 1000 * 2 ** this.essai++)); montrerLigne(); };
  },
  fermer() { const w = this.ws; this.vie++; this.ws = null; this.ouvert = this.la = false; if (w) w.close(); },
};
function recevoir(m) {
  if (!m || typeof m !== 'object') return;
  const lui = autre(Ligne.moi), N = D && D.enLigne ? D.liste.length : -1;
  if (m.t === 'presence') {
    const avant = Ligne.la; Ligne.la = Array.isArray(m.qui) && m.qui.includes(lui); if (!Ligne.la) { Ligne.attend = false; $('defi').classList.remove('ouvert'); if (D && D.enLigne) D.demande = false; }
    if (Ligne.la && !avant && D && D.enLigne && D.phase !== 'fin') Ligne.envoyer({ t: 'etat', id: D.id, premier: D.premier, liste: D.liste });
    montrerLigne();
  } else if (m.t === 'defi') {
    if (D && D.enLigne) { if (D.revanche) { if (Ligne.moi === 'come') { D.demande = true; revanche(); } } else D.demande = true; return; }
    if (Ligne.attend) { if (Ligne.moi === 'come') accepter(); return; }   // les deux se défient en même temps
    $('defi-texte').textContent = `${NOMS[lui]} te défie aux tirs au but !`; $('defi-niveau').hidden = etat !== 'jeu' && etat !== 'pause'; $('defi').classList.add('ouvert'); melodie([784, 988, 1175, 1568], 0.09);
  } else if (m.t === 'ok') { if ((Ligne.attend || D && D.revanche) && ['come', 'charlie'].includes(m.premier)) { Ligne.attend = false; ouvrirSeance(m.premier, true, Number(m.id) || 0); } }
  else if (m.t === 'non') { Ligne.attend = false; montrerLigne(`${NOMS[lui]} ne peut pas jouer maintenant.`); }
  else if (m.t === 'annule') $('defi').classList.remove('ouvert');
  else if (N < 0) return;
  else if (m.t === 'quitte') { if (D.phase === 'fin') { D.abandon = !D.gagnant; D.parti = true; D.demande = D.revanche = false; } else { D.phase = 'fin'; D.t = 0; D.abandon = true; D.gagnant = null; } }
  else if (m.t === 'tir') { if (m.n === N && tireur() === lui && m.tir && typeof m.tir === 'object') { if (D.phase === 'bilan') suivant(); if (D.phase === 'vise') frapper(R.propre(m.tir)); } }
  else if (m.t === 'plonge' && m.n === N && D.phase === 'course' && tireur() === Ligne.moi) { D.plonge = R.propreP(m.q); D.recu = true; }
  else if (m.t === 'fin' && m.n === N && D.phase === 'course' && tireur() === Ligne.moi) { D.plonge = R.propreP(m.q); D.recu = true; }
  else if (m.t === 'etat' && m.id === D.id && Array.isArray(m.liste)) {   // retour après coupure : la liste la plus longue fait foi, le tir en cours se rejoue
    if (m.liste.length > N) D.liste = m.liste.slice(0, 99).map(r => ['but', 'arret', 'poteau', 'dehors', 'passe'].includes(r) ? r : 'dehors'); D.recu = false; if (D.phase !== 'fin') suivant();
  }
}
function accepter() { const premier = autre(Ligne.moi), id = Date.now(); Ligne.attend = false; Ligne.envoyer({ t: 'ok', premier, id }); if (etat === 'jeu' || etat === 'pause') arreter(); ouvrirSeance(premier, true, id); }   // celui qui défie tire en premier

function montrerLigne(note = '') {
  const lui = NOMS[autre(Ligne.moi)], pret = Ligne.code.length >= 8; $('ligne').hidden = !SERVEUR; $('ligne-bientot').hidden = !!SERVEUR;
  for (const n of ['come', 'charlie']) $('moi-' + n).setAttribute('aria-pressed', String(Ligne.moi === n));
  $('tirs-ordi').textContent = `S’entraîner contre ${lui} (l’ordi)`; $('tirs-defi').textContent = Ligne.attend ? 'Annuler le défi' : `Défier ${lui}`; $('tirs-defi').disabled = !Ligne.la;
  $('ligne-etat').textContent = note || (!pret ? '8 lettres ou plus, le même sur les deux appareils.' : Ligne.double ? `${NOMS[Ligne.moi]} est déjà connecté sur un autre appareil. Choisis l’autre joueur, ou touche ton nom pour revenir ici.` : !Ligne.ouvert ? 'Connexion…' : Ligne.attend ? `On attend la réponse de ${lui}…` : Ligne.la ? `🟢 ${lui} est là !` : `${lui} n’a pas encore ouvert le jeu.`);
  $('tirs-petit').textContent = Ligne.la ? `🟢 ${lui} est là !` : 'au doigt';
}
{
  const P = 'come-defi'; try { const q = JSON.parse(localStorage.getItem(P)); if (q) { Ligne.moi = q.moi === 'charlie' ? 'charlie' : 'come'; Ligne.code = String(q.code || ''); } } catch (e) { /* stockage refusé */ }
  const garder = () => { try { localStorage.setItem(P, JSON.stringify({ moi: Ligne.moi, code: Ligne.code })); } catch (e) { /* idem */ } }, plat = s => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().slice(0, 30);
  const clic = (id, f) => $(id).addEventListener('click', () => { $(id).blur(); audio(); f(); });
  $('mot').value = Ligne.code;
  clic('ouvrir-tirs', () => { montrerLigne(); $('tirs').classList.add('ouvert'); }); clic('tirs-fermer', () => $('tirs').classList.remove('ouvert'));
  for (const n of ['come', 'charlie']) clic('moi-' + n, () => { if (Ligne.moi === n && !Ligne.double) return; if (Ligne.attend) Ligne.envoyer({ t: 'annule' }); Ligne.attend = Ligne.double = false; Ligne.moi = n; garder(); Ligne.connecter(); });
  clic('tirs-ordi', () => { if (Ligne.attend) Ligne.envoyer({ t: 'annule' }); Ligne.attend = false; ouvrirSeance(Ligne.moi, false); });
  clic('tirs-defi', () => { Ligne.attend = !Ligne.attend; Ligne.envoyer({ t: Ligne.attend ? 'defi' : 'annule' }); montrerLigne(); });
  clic('mot-ok', () => { Ligne.code = plat($('mot').value); $('mot').value = Ligne.code; Ligne.double = false; garder(); Ligne.connecter(); });
  $('mot').addEventListener('keydown', e => { if (e.key === 'Enter') $('mot-ok').click(); });
  clic('defi-oui', () => { $('defi').classList.remove('ouvert'); accepter(); }); clic('defi-non', () => { $('defi').classList.remove('ouvert'); Ligne.envoyer({ t: 'non' }); });
  for (const q of [$('tirs'), $('defi')]) for (const n of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'keydown', 'selectstart', 'contextmenu']) q.addEventListener(n, e => e.stopPropagation());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { trait = null; Ligne.fermer(); clearTimeout(Ligne.minuterie); } else { Ligne.essai = 0; Ligne.connecter(); } });
  addEventListener('online', () => Ligne.connecter());
  setInterval(() => { if (!Ligne.ouvert) return; if (Date.now() - Ligne.pong > 25000) { Ligne.connecter(); return; } Ligne.ws.send('ping'); }, 10000);
  montrerLigne(); Ligne.connecter();
}
