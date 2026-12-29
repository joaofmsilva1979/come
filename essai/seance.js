'use strict';
// Séance de tirs au but au doigt : contre l'ordinateur, ou Côme contre Charlie en ligne.
const SERVEUR = ['localhost', '127.0.0.1'].includes(location.hostname) ? new URLSearchParams(location.search).get('serveur') || '' : 'wss://come-defi.joaofmsilva1979.workers.dev';   // sur le Mac : ?serveur=ws://localhost:8787
const NOMS = { come: 'Côme', charlie: 'Charlie' }, autre = q => q === 'come' ? 'charlie' : 'come', R = Tirs;
// deux places, Côme à gauche et Charlie à droite ; un autre joueur prend l'une des deux sous son propre nom
const titulaire = () => joueur === 'come' || joueur === 'charlie', monNom = () => joueur && !titulaire() ? JOUEURS[joueur] : NOMS[Ligne.moi];
const nomDe = n => n === Ligne.moi ? monNom() : (D ? D.enLigne : Ligne.la) && Ligne.nom || NOMS[n];
const REGLE = 2;   // à monter quand tirs.js change le résultat d'un tir
const DELAI = 15;   // secondes pour tirer
let niveau = 'normal'; try { const q = localStorage.getItem('essai-tirs-niveau'); if (R.NIVEAUX[q]) niveau = q; } catch (e) { /* stockage refusé */ }
let D = null;   // séance en cours

function ouvrirSeance(premier, enLigne, id = 0) {
  toutLacher(); taire(); $('tirs').classList.remove('ouvert'); $('defi').classList.remove('ouvert');
  D = { premier, enLigne, id, liste: [], phase: 'vs', t: 0, tir: null, plonge: null, fini: false, trace: null, confettis: [], sortie: 0, attente: 0, revanche: false, demande: false };
  etat = 'tirs'; document.body.classList.add('seance'); taille(); dire('allez', true);
}
const Moi = () => Ligne.moi, tireur = () => R.score(D.liste).tireur ? autre(D.premier) : D.premier;
// la croix ouvre un vrai choix ; contre l'ordinateur, le jeu attend
function demanderSortie() { if (!D || D.phase === 'fin') { quitterSeance(); return; } trait = null; $('sortie-texte').textContent = D.enLigne ? `Quitter arrête la séance pour ${nomDe(autre(Moi()))} aussi.` : 'Séance en pause'; $('sortie').classList.add('ouvert'); }
function quitterSeance(dit = true) { $('sortie').classList.remove('ouvert'); if (D && D.enLigne && dit) Ligne.envoyer({ t: 'quitte' }); D = null; trait = null; taire(); etat = 'titre'; document.body.classList.remove('seance'); taille(); }
// la vue du moment : derrière le tireur, ou dans le but derrière le gardien
const V = () => R.vue(W, H, (D.phase === 'bilan' ? D.quiTirait : tireur()) !== Moi() && D.phase !== 'fin', ST);

function frapper(tir) { D.tir = tir; D.phase = 'course'; D.t = -R.COURSE; D.plonge = null; D.trace = null; D.frappe = false; if (D.enLigne && tireur() === Moi()) Ligne.envoyer({ t: 'tir', n: D.liste.length, tir }); else if (!D.enLigne) { if (tireur() === Moi()) D.plonge = R.ordiPlonge(tir, niveau); else D.t -= Math.random() * R.NIVEAUX[niveau].feinte; } }   // l'ordi ralentit parfois sa course pour faire plonger trop tôt
// le geste mérite parfois mieux que « But ! »
function marquer(r) {
  const t = D.tir, a = Math.abs(t.X); if (r === 'arret') return R.claque(t, D.plonge) ? 'CLAQUÉE !' : 'CAPTÉ !'; if (r !== 'but') return '';
  if (a > R.LARG - 0.12 || t.Y > R.HAUT - 0.12) return 'POTEAU RENTRANT !'; if (a > 2.6 && t.Y > 1.65) return 'LUCARNE !'; if (a < 1.1 && t.p < 0.22 && D.plonge && Math.abs(D.plonge.x) > 1.2) return 'PANENKA !'; return '';
}
function conclure() {
  const r = R.resultat(D.tir, D.plonge), moiTire = tireur() === Moi(); const A = R.ballon(D.tir, 1, V()); D.quiTirait = tireur(); D.marque = marquer(r); D.liste.push(r); D.phase = 'bilan'; D.t = 0; D.dernier = r;
  if (r === 'but') { reaction('clameur', 0.9); dire(D.liste.length % 2 ? 'but' : 'goal', true, 3.2); SONS.but1(); secousse = 0.25; for (let i = 0; i < 80; i++) { const a = Math.random() * 6.3, v = 100 + Math.random() * 500; D.confettis.push({ x: A.x, y: A.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, t: 1.6, c: ['#ff4d4d', JAUNE, '#fff', '#3fa7ff', '#58d06b'][i % 5] }); } }
  else { (r === 'poteau' ? SONS.bloc : r === 'arret' ? SONS.arret : SONS.vide)(); reaction('silence', 1); if (r === 'arret') { if (!moiTire) dire('bienjoue', true); reaction('clameur', 0.4); } }
}
function suivant() {
  const s = R.score(D.liste); D.tir = D.plonge = null; D.t = 0; D.attente = 0;
  if (s.gagnant === null) { D.phase = 'vise'; if (s.subite && !D.subite) D.subite = 2.5; return; }
  D.phase = 'fin'; const g = s.gagnant ? autre(D.premier) : D.premier; D.gagnant = g; if (g === Moi()) { D.pochette = victoireTirs(); SONS.mat(); reaction('clameur', 1); } else SONS.toc();
}
function revanche() {
  if (!D.enLigne) { ouvrirSeance(autre(D.premier), false); return; }
  if (D.demande) { const p = autre(D.premier), id = D.id + 1; Ligne.envoyer({ t: 'ok', premier: p, id, regle: REGLE }); ouvrirSeance(p, true, id); } else { D.revanche = true; Ligne.envoyer({ t: 'defi', revanche: true }); }
}

// ---------- Doigt ----------
let trait = null;
const FERMER = () => ({ x: W - SR - 56, y: H > W ? V().tab + 150 : 56, r: 34 });
function doigtBas(p, e) {
  const u = FERMER();
  if (Math.hypot(p.x - u.x, p.y - u.y) < 48) { demanderSortie(); return; }
  if (D.phase === 'vs') return;
  if (D.phase === 'fin') { if (D.t > 1 && Math.abs(p.y - H / 2 - 260) < 70) { if (p.x < W / 2) revanche(); else quitterSeance(); } return; }
  if (!trait) trait = { id: e.pointerId, pts: [{ ...p, t: e.timeStamp }] };
}
function doigtBouge(e) {
  if (!trait || e.pointerId !== trait.id) return;
  const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) trait.pts.push({ ...versJeu(q), t: q.timeStamp });
}
function doigtHaut(e, annule) {
  if (!trait || e.pointerId !== trait.id) return; const pts = trait.pts; trait = null; if (annule || !D) return;
  const f = { ...versJeu(e), t: e.timeStamp }; pts.push(f);
  if (tireur() === Moi()) { if (D.phase !== 'vise' || attendAutre()) return; const t = R.geste(pts, V()); if (t) frapper(t); else D.aide = 2; }
  else if (D.phase === 'course' && !D.plonge) {   // le gardien plonge là où le doigt s'arrête
    D.plonge = R.propreP({ ...V().metres(f), t: D.t }); if (D.enLigne) Ligne.envoyer({ t: 'plonge', n: D.liste.length, q: D.plonge });
  }
}
const attendAutre = () => D.enLigne && !Ligne.la;

// ---------- Déroulement ----------
function avancerSeance(dt) {
  if ($('sortie').classList.contains('ouvert')) { if (D.phase === 'fin') $('sortie').classList.remove('ouvert'); else if (!D.enLigne) return; }
  const moiTire = tireur() === Moi(); if (D.aide > 0) D.aide -= dt; if (D.subite > 0) D.subite -= dt;
  if (attendAutre() && D.phase !== 'fin') { D.attente += dt; if (D.attente > 30) { D.phase = 'fin'; D.t = 0; D.abandon = true; D.gagnant = null; } if (D.phase !== 'bilan') return; } else D.attente = 0;
  if (D.phase === 'vs') { D.t += dt; if (D.t > 2.2) { D.phase = 'vise'; D.t = 0; } }
  else if (D.phase === 'vise') {
    D.t += dt;
    if (moiTire && D.t > DELAI && !trait) frapper(R.propre({ X: 0, Y: 0, p: 0, passe: true }));
    if (!moiTire && !D.enLigne && D.t > 1.6) frapper(R.ordiTire(D.liste.length, niveau));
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
const SOLX = (v, x, e) => v.cx + v.sens * x * e;
function ecranSeance(dt, now) {
  avancerSeance(dt); if (!D) return; secousse -= dt;
  const v = V(), tr = D.phase === 'bilan' ? D.quiTirait : tireur(), ga = autre(tr), moiTire = tr === Moi();
  if (D.phase === 'vs') { ecranVS(v, now); return; }
  ctx.save(); if (secousse > 0) ctx.translate(0, Math.sin(now / 11) * 5);
  if (!v.garde && D.phase !== 'vise') { const u = D.phase === 'bilan' ? 1 : Math.max(0, Math.min(1, D.t / R.duree(D.tir || { p: 1 }))), z = 1 + 0.1 * u * u * (3 - 2 * u), y = v.ligne - 1.2 * v.px; if (D.phase !== 'fin') { ctx.translate(v.cx, y); ctx.scale(z, z); ctx.translate(-v.cx, -y); } }   // la caméra suit le ballon
  fondSeance(v); const dedans = D.phase === 'bilan' && D.dernier === 'but';
  if (v.garde) { // caméra dans le but, derrière le gardien : le ballon vient vers soi
    dessinerTireur(tr, now, v); const pres = D.phase === 'bilan'; if (!pres) ballonSeance(v); dessinerGardien(ga, now, v); if (pres) ballonSeance(v); cage(v);
  } else { cage(v); if (dedans) ballonSeance(v); dessinerGardien(ga, now, v); poteaux(v); dessinerTireur(tr, now, v); if (!dedans) ballonSeance(v); }
  for (const c of D.confettis) { c.t -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 700 * dt; ctx.fillStyle = c.c; ctx.fillRect(c.x - 5, c.y - 5, 10, 10); } D.confettis = D.confettis.filter(c => c.t > 0);
  if (trait) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [l, c] of [[18, 'rgba(29,16,38,.5)'], [10, moiTire ? JAUNE : '#6fe0ff']]) { ctx.lineWidth = l; ctx.strokeStyle = c; ctx.beginPath(); for (const p of trait.pts) ctx.lineTo(p.x, p.y); ctx.stroke(); } const f = trait.pts[trait.pts.length - 1]; ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, 26, 0, 7); ctx.stroke(); const q = moiTire && D.phase === 'vise' && R.geste(trait.pts, v); if (q) texte(q.passe ? 'passe' : R.kmh(q) + ' km/h', f.x, f.y - 48, 30, q.p > 0.7 ? '#ff6a5d' : JAUNE); }
  ctx.restore(); if (D.phase !== 'fin') tableau(v, now); messages(now, moiTire, tr, v);
}
function fondSeance(v) {
  const y = v.herbe, h = Math.max(H > 720 ? 0 : 720, y / 0.77), F = IMG.stade;
  if (F.complete && F.naturalWidth) { const l = F.naturalWidth * h / 720, x0 = v.cx - l * 0.5; for (const k of [-1, 0, 1]) { ctx.save(); ctx.translate(x0 + k * l + (k ? l : 0), 0); if (k) ctx.scale(-1, 1); ctx.drawImage(F, 0, 0, l, h); ctx.restore(); } } else { ctx.fillStyle = '#4aa3e6'; ctx.fillRect(0, 0, W, H); }
  for (let i = 0; i < 9; i++) { const a = y + (H - y) * (i / 9) ** 1.5, b = y + (H - y) * ((i + 1) / 9) ** 1.5; ctx.fillStyle = i % 2 ? '#2f9e45' : '#37b04f'; ctx.fillRect(0, a, W, b - a + 1); }
  if (D.phase === 'vs') return;
  // lignes au sol, placées en mètres depuis le but
  const P = (x, d) => { const e = v.echelle(d / 11), yy = v.horizon + v.haut * e; return [SOLX(v, x, e), yy]; }, ligne = (...l) => { ctx.beginPath(); for (const q of l) ctx.lineTo(...P(...q)); ctx.stroke(); };
  ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = v.garde ? 9 : 5; ligne([-30, 0], [30, 0]); ctx.lineWidth = v.garde ? 6 : 5; ligne([-6.2, 0], [-6.2, 4], [6.2, 4], [6.2, 0]); if (v.garde) { ctx.lineWidth = 3; ligne([-16, 0], [-16, 15], [16, 15], [16, 0]); }
  const [px, py] = P(0, 11), e = v.echelle(1); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(px, py, 0.11 * e, 0.035 * e, 0, 0, 7); ctx.fill();
}
function bords(v) { return { g: v.cx - R.LARG * v.px, d: v.cx + R.LARG * v.px, h: v.ligne - R.HAUT * v.px, L: v.ligne }; }
// filet : au fond du but pour le tireur, devant la caméra pour le gardien
function cage(v) {
  const { g, d, h, L } = bords(v), u0 = v.garde ? -0.1 : 34 / 673, l = d - g, bas = v.garde ? L + 70 : L - 24, A = D.phase === 'bilan' ? R.ballon(D.tir, 1, v) : null;
  if (v.garde) poteaux(v); else { ctx.fillStyle = 'rgba(20,24,40,.42)'; ctx.beginPath(); ctx.moveTo(g, h); ctx.lineTo(d, h); ctx.lineTo(d - l * u0, bas); ctx.lineTo(g + l * u0, bas); ctx.fill(); }
  const bosse = A && D.dernier === 'but' ? Math.max(0, 1 - D.t * 1.6) : 0, nx = v.garde ? 13 : 26, ny = v.garde ? 5 : 8; ctx.strokeStyle = v.garde ? 'rgba(255,255,255,.3)' : 'rgba(255,255,255,.55)'; ctx.lineWidth = v.garde ? 4 : 2; ctx.beginPath();
  const pt = (a, b) => { let x = g + l * a + (0.5 - a) * 2 * l * u0 * b, y = h + (bas - h) * b; if (bosse) { const q = Math.hypot(x - A.x, y - A.y), k = Math.max(0, 1 - q / 150) * bosse * 30; x += (x - A.x) / (q + 1) * k; y += (y - A.y) / (q + 1) * k - k * 0.5; } return [x, y]; };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= 6; j++) ctx[j ? 'lineTo' : 'moveTo'](...pt(i / nx, j / 6)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= 26; i++) ctx[i ? 'lineTo' : 'moveTo'](...pt(i / 26, j / ny)); ctx.stroke();
}
function poteaux(v) { const { g, d, h, L } = bords(v), q = v.px / 92; ctx.lineCap = ctx.lineJoin = 'round'; for (const [l, c] of [[17, ENCRE], [10, '#fff']]) { ctx.lineWidth = l * q; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(g - 5, L); ctx.lineTo(g - 5, h - 5); ctx.lineTo(d + 5, h - 5); ctx.lineTo(d + 5, L); ctx.stroke(); } }
function ballonSeance(v) {
  let b, rot = 0, sol; const e = v.px;
  if (D.phase === 'course' && D.t > 0) {
    const f = R.duree(D.tir), u = Math.min(1, D.t / f); rot = D.t * (6 + D.tir.p * 20) * (D.tir.effet < 0 ? -1 : 1) * v.sens; for (let i = 5; i > 0; i--) { const q = R.ballon(D.tir, Math.max(0, u - i * 0.03 / f), v); ctx.globalAlpha = 0.1 * (6 - i) * (0.4 + D.tir.p); ctx.fillStyle = D.tir.effet ? '#8ff0ff' : '#fff'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * 0.9, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; b = R.ballon(D.tir, u, v);
  } else if (D.phase === 'bilan') {
    b = R.ballon(D.tir, 1, v); const t = D.t, bas = v.ligne + (v.garde ? 26 : -14), k = e / 92, s = v.garde ? -1 : 1;   // s : le ballon qui s'éloigne rapetisse, celui qui arrive grossit
    if (D.dernier === 'but') { b.y = Math.min(bas - 14, b.y + 500 * k * t * t); b.r *= 1 - 0.1 * s; sol = bas; }
    else if (D.dernier === 'arret') { if (D.marque === 'CLAQUÉE !') { const c = Math.sign(D.tir.X || 1) * v.sens; b.x += c * 330 * k * t; b.y = Math.min(v.ligne + 40, b.y - 200 * k * t + 620 * k * t * t); b.r *= Math.max(0.5, 1 + s * t * 0.3); } else { const m = mainsEcran(v); b.x = m.x; b.y = m.y; } }
    else if (D.dernier === 'poteau') { b.x += (D.tir.Y > R.HAUT - 0.1 ? 60 : -(Math.sign(D.tir.X) || 1) * 190) * v.sens * k * t; b.y = Math.min(v.ligne + 60 * s, b.y - 60 * t + 520 * k * t * t); b.r *= Math.max(0.4, 1 + s * t * 0.4); }
    else if (D.dernier === 'dehors') { b.y -= 60 * t; b.x += D.tir.X * v.sens * 40 * t; b.r *= Math.max(0.3, 1 - s * t * 0.8); if (t > 0.9) return; }
  } else if (D.phase === 'fin') return; else b = R.ballon({ X: 0, Y: 0.12, p: 1, effet: 0 }, 0, v);
  const y = sol || D.phase === 'course' && D.t > 0 ? v.horizon + v.haut * v.echelle(1 - Math.min(1, D.t / R.duree(D.tir))) : D.phase === 'bilan' ? v.ligne + 6 : v.balle; ctx.fillStyle = 'rgba(10,40,15,.3)'; ctx.beginPath(); ctx.ellipse(b.x, Math.max(y, v.herbe + 4), b.r * 1.1, b.r * 0.35, 0, 0, 7); ctx.fill(); ballon(b.x, b.y, b.r, rot);
}
const tGardien = () => D.phase === 'bilan' ? R.duree(D.tir) + D.t : D.t;
function mainsEcran(v) { const q = R.gardien(D.plonge, tGardien()), c = Math.min(1, Math.max(0, D.phase === 'bilan' ? (D.t - 0.15) / 0.5 : 0)); return { x: SOLX(v, q.mains.x, v.px), y: v.ligne - (q.mains.y * (1 - c) + Math.min(q.mains.y, 0.45) * c) * v.px, f: q.f, c }; }
// Corps sans bras, calculé une fois : le gardien reçoit deux bras articulés à la place de ceux du dessin.
const troncs = new Map(), MAILLOT = { come: '#0b72d9', charlie: '#ee1b24' };
function tronc(n, nom) {
  const cle = n + nom; if (troncs.has(cle)) return troncs.get(cle); const [sx, sy, w, h, ax] = POSES[n][nom], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.drawImage(IMG[n], sx, sy, w, h, 0, 0, w, h);
  for (const s of [-1, 1]) { const X = d => ax + s * d; g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (const [d, y] of [[14, 129], [27, 146], [24, 178], [25, 234], [32, 236], [32, 250], [90, 250], [90, 129]]) g.lineTo(X(d), y); g.fill(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = ENCRE; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const [d, y] of [[13, 132], [27, 147], [24, 178], [25, 233]]) g.lineTo(X(d), y); g.stroke(); }
  troncs.set(cle, c); return c;
}
// bras en deux segments de longueur fixe : manche, avant-bras, gant ; le coude se plie, le bras ne s'étire jamais
function bras(n, sx, sy, X, Y, cote, k, l) {
  const A = 46 * k * l, B = 48 * k * l, d0 = Math.hypot(X - sx, Y - sy) || 1, d = Math.min(d0, (A + B) * 0.99), a = Math.atan2(Y - sy, X - sx), p = Math.acos(Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d)))) * cote, ex = sx + Math.cos(a + p) * A, ey = sy + Math.sin(a + p) * A, mx = sx + Math.cos(a) * d, my = sy + Math.sin(a) * d;
  ctx.lineCap = ctx.lineJoin = 'round'; for (const [e, c] of [[25, ENCRE], [16, '#f6b48a']]) { ctx.strokeStyle = c; ctx.lineWidth = e * k; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(mx, my); ctx.stroke(); } for (const [e, c] of [[31, ENCRE], [21, MAILLOT[n]]]) { ctx.strokeStyle = c; ctx.lineWidth = e * k; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); }
  gant(mx, my, Math.atan2(my - ey, mx - ex) + Math.PI / 2, k * 1.45);
}
function gant(x, y, a, z) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(z, z); ctx.strokeStyle = ENCRE; ctx.lineWidth = 3.4; ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.roundRect(-11, -17, 22, 23, 8); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); for (const q of [-4, 3]) { ctx.moveTo(q, -15); ctx.lineTo(q, -7); } ctx.stroke(); ctx.lineWidth = 3.4; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-9, 3, 18, 8, 3); ctx.fill(); ctx.stroke(); ctx.restore(); }
// pieds en (x, y), corps penché de a, gants visés en G et D
function corpsGardien(n, nom, x, y, a, k, mains, l) {
  if (!POSES || !IMG[n].naturalWidth) return; const C = tronc(n, nom), [, , w, h, ax] = POSES[n][nom], ca = Math.cos(a), sa = Math.sin(a), P = (dx, dy) => [x + dx * k * ca - dy * k * sa, y + dx * k * sa + dy * k * ca];
  const tirer = () => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(C, -ax * k, -h * k, w * k, h * k); ctx.restore(); }, haut = mains.some(m => m[1] < P(0, -190)[1]);
  const lesBras = () => { for (const [i, s] of [[0, -1], [1, 1]]) bras(n, ...P(s * 24, 158 - h), ...mains[i], s, k, l); };
  if (nom === 'dos' && !haut) { lesBras(); tirer(); } else { tirer(); lesBras(); }   // de dos, les mains sont devant lui, donc derrière le maillot
}
function dessinerGardien(n, now, v) {
  if (D.phase === 'fin') return;
  const M = v.cx, L = v.ligne, k = v.kg, vole = (D.phase === 'course' || D.phase === 'bilan') && D.plonge ? mainsEcran(v) : null, nom = v.garde ? 'dos' : 'face', f = vole ? vole.f : 0;
  const bx = M + Math.sin(now / 330) * 14 * k * 2, pret = D.phase === 'course', b = Math.cos(now / 200) * 5 * k, repos = [-1, 1].map(s => [bx + s * (pret ? 104 : 84) * k, L - (pret ? 176 : 128) * k + b]);
  let px = bx, py = L + 7, a = 0, mains = repos;
  if (f) {
    const tx = SOLX(v, D.plonge.x, v.px) - M, ty = D.plonge.y * v.px, a1 = Math.atan2(tx * 0.9, ty + 0.3 * v.px), sol = Math.abs(D.plonge.x) > 0.7 ? Math.sign(tx) * 1.42 : 0; a = (a1 + (sol - a1) * vole.c) * f;
    const l = 262 * k, fx = vole.x - Math.sin(a) * l, fy = Math.min(L + 7, vole.y + Math.cos(a) * l), g = f * f * (3 - 2 * f); px = bx + (fx - bx) * g; py = L + 7 + (fy - L - 7) * g;
    mains = repos.map(([x, y], i) => { const s = i ? 1 : -1, X = vole.x + s * Math.cos(a) * 34 * k, Y = vole.y + s * Math.sin(a) * 34 * k; return [x + (X - x) * g, y + (Y - y) * g]; });
  }
  ctx.fillStyle = 'rgba(10,40,15,.3)'; ctx.beginPath(); ctx.ellipse(px + Math.sin(a) * 120 * k, L + 6, (80 + Math.abs(Math.sin(a)) * 60) * k, 15 * k, 0, 0, 7); ctx.fill();
  if (D.phase === 'bilan' && D.t > 1.05) { const rate = D.dernier === 'but'; pose(n, rate ? 'decu' : 'victoire', px + Math.sin(a) * 80 * k, L + 8 - (rate ? 0 : Math.abs(Math.sin(now / 160)) * 16), k); return; }
  corpsGardien(n, nom, px, py, a, k, mains, 1 + 0.32 * f);
}
function dessinerTireur(n, now, v) {
  if (D.phase === 'fin') return; const g = v.garde, k = v.kt, z = k / 0.82, s = v.sens, y = v.balle + (g ? -4 : 36), repos = g ? 'face' : 'dos'; let nom = repos, x = v.cx - s * v.cote * z;
  if (D.phase === 'course') { nom = D.t < -0.12 ? 'elan' : D.t < 0.4 ? 'frappe' : repos; x -= s * (32 - 60 * Math.min(1, (D.t + R.COURSE) / R.COURSE)) * z; }
  if (D.phase === 'bilan') { x -= s * (Math.min(1, D.t) * 60 - 28) * z; nom = D.dernier === 'but' ? 'victoire' : 'decu'; }
  const saut = nom === 'victoire' ? Math.abs(Math.sin(now / 150)) * 26 * z : 0; ctx.fillStyle = 'rgba(10,40,15,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 66 * z, 11 * z, 0, 0, 7); ctx.fill(); pose(n, nom, x, y - saut, k, g);
}
// portrait rond ; l'anneau vert se vide pendant les 15 secondes du tireur
function medaillon(n, x, y, r, reste) {
  ctx.fillStyle = n === 'come' ? '#2f8cff' : '#ff6a5d'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  if (POSES && IMG[n].naturalWidth) { const [sx, sy, w] = POSES[n].face; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.drawImage(IMG[n], sx, sy, w, w * 1.05, x - r * 0.95, y - r * 0.9, r * 1.9, r * 2); ctx.restore(); }
  ctx.lineWidth = r * 0.24; ctx.strokeStyle = ENCRE; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.stroke(); ctx.lineWidth = r * 0.16; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, 7); ctx.stroke();
  if (reste > 0) { ctx.lineCap = 'butt'; ctx.strokeStyle = reste < 0.34 ? '#ff4d3d' : '#7dff1f'; ctx.beginPath(); ctx.arc(x, y, r + 2, -1.571, -1.571 + 6.283 * reste); ctx.stroke(); }
}
function tableau(v, now) {
  const s = R.score(D.liste), M = v.cx, y0 = v.tab, tours = Math.max(R.TIRS, Math.ceil(D.liste.length / 2) + (s.subite && D.liste.length % 2 === 0 ? 1 : 0)), debut = tours - R.TIRS;
  boite(M - 290, y0, 580, 92, 24, 'rgba(18,38,63,.9)', 4);
  for (const j of [0, 1]) {   // Côme toujours à gauche
    const n = j ? 'charlie' : 'come', i = n === D.premier ? 0 : 1, c = M + (j ? 157 : -157), actif = D.phase !== 'bilan' && tireur() === n;
    medaillon(n, M + (j ? 300 : -300), y0 + 46, 46, actif ? D.phase === 'vise' ? Math.max(0.01, 1 - D.t / DELAI) : 0.01 : 0); texte(nomDe(n) + (n === Moi() ? ' (toi)' : ''), c, y0 + 34, 25, actif ? JAUNE : IVOIRE, 'center', 190);
    for (let q = 0; q < R.TIRS; q++) { const r = D.liste[(q + debut) * 2 + i], x = c + (q - 2) * 34, y = y0 + 64; ctx.fillStyle = r ? r === 'but' ? '#2fc45a' : '#e8352f' : 'rgba(255,255,255,.22)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); ctx.stroke(); if (r) { ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); if (r === 'but') { ctx.moveTo(x - 6, y); ctx.lineTo(x - 1, y + 6); ctx.lineTo(x + 7, y - 6); } else { ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); } ctx.stroke(); } }
  }
  const b = q => s.buts[q === D.premier ? 0 : 1]; texte(`${b('come')}–${b('charlie')}`, M, y0 + 62, 46); croix();
}
function croix() { const u = FERMER(); rond(u, false, 34, '#12263f'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(u.x - 11, u.y - 11); ctx.lineTo(u.x + 11, u.y + 11); ctx.moveTo(u.x + 11, u.y - 11); ctx.lineTo(u.x - 11, u.y + 11); ctx.stroke(); }
function ecranVS(v, now) {
  const debout = H > W, u = Math.min(1, D.t / 0.45), g = 1 - (1 - u) ** 3, M = v.cx, y = H / 2 + (debout ? 210 : 190), k = debout ? 1.15 : 1.25, e = (debout ? 185 : 330) + (1 - g) * W * 0.6;
  fondSeance({ ...v, herbe: H * 0.72 }); voile(0.35);
  for (const [n, s, c] of [['come', -1, 'rgba(47,140,255,.4)'], ['charlie', 1, 'rgba(255,70,60,.4)']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(M + s * 30, 0); ctx.lineTo(M + s * W, 0); ctx.lineTo(M + s * W, H); ctx.lineTo(M - s * 30, H); ctx.fill(); pose(n, 'face', M + s * e, y, k); texte(nomDe(n).toUpperCase(), M + s * e, y + 66, debout ? 48 : 60, n === Moi() ? JAUNE : IVOIRE, 'center', debout ? 320 : 460); if (n === Moi()) texte('toi', M + s * e, y + 104, 30); }
  if (D.t > 0.4) { const z = 1 + Math.max(0, 0.7 - D.t) * 2.4; texte('VS', M, H / 2 + 30, 110 * z, '#8ff0ff'); }
  texte('TIRS AU BUT', M, v.tab + 70, debout ? 74 : 80, JAUNE); texte(`${nomDe(D.premier)} tire en premier`, M, H - (debout ? 150 : 24), 32); if (!debout && matchMedia('(pointer: coarse)').matches) texte('Tu peux aussi tenir ton appareil debout', M, v.tab + 112, 24);
}
function messages(now, moiTire, tr, v) {
  const M = v.cx, debout = H > W, T1 = v.tab + (debout ? 190 : 140), bas = H - (debout ? 60 : 14), C = H / 2 - 360, petit = debout ? 26 : 27;
  if (attendAutre() && D.phase !== 'fin') { voile(0.4); texte(`${nomDe(autre(Moi()))} a perdu`, M, H / 2 - 60, 50, JAUNE, 'center', W - 60); texte('la connexion…', M, H / 2 - 4, 50, JAUNE); texte(`On attend encore ${Math.ceil(30 - D.attente)} s`, M, H / 2 + 50, 30); return; }
  const deux = (a, b) => { if (debout) { texte(a, M, bas - 34, petit); texte(b, M, bas, petit); } else texte(a + ' · ' + b, M, bas, 25); };
  if (D.phase === 'vise') {
    if (D.subite > 0) texte('MORT SUBITE !', M, H / 2 - 60, 84, JAUNE);
    if (moiTire) {
      const reste = Math.ceil(DELAI - D.t); texte(D.aide > 0 ? 'Glisse vers le but !' : 'À toi de tirer !', M, T1, 40, JAUNE);
      if (D.liste.length < 4 && !trait) { deux('Vite = tir canon · Doucement = petite passe', 'En courbe = effet'); const u = (now / 1500) % 1, q = Math.min(1, u * 1.5), x = M + 2.3 * v.px * q + 60 * Math.sin(Math.PI * q), y = v.balle - 12 + (v.ligne - 1.5 * v.px - v.balle) * q; ctx.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 0.95; ctx.fillStyle = '#fff'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 21, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
      if (reste <= 5) texte(Math.max(0, reste), W - SR - 80, v.balle - 60, 90, '#ff6a5d');
    } else { texte(`Tu gardes le but !`, M, T1, 40, '#8ff0ff'); if (D.liste.length < 4) deux(`Dès que ${nomDe(tr)} tire`, 'glisse là où tu veux plonger'); }
  } else if (D.phase === 'course' && !moiTire && !D.plonge && D.t > -0.3) texte('PLONGE !', M, T1 + 8, 56, '#8ff0ff');
  else if (D.phase === 'bilan') {
    const t = { but: 'BUT !', arret: 'ARRÊT !', poteau: 'POTEAU !', dehors: 'À CÔTÉ !', passe: 'Petite passe…' }[D.dernier], grand = D.marque || t, taille = grand.length > 9 ? 62 : 110, bon = moiTire === (D.dernier === 'but'), y = debout ? T1 + 60 : 262; texte(grand, M, y - Math.min(1, D.t * 5) * 20, taille * (0.55 + 0.45 * Math.min(1, D.t * 6)), bon ? JAUNE : IVOIRE);
    if (!D.tir.passe) texte(`${R.kmh(D.tir)} km/h${Math.abs(D.tir.effet) > 0.09 ? ' · avec effet !' : ''}`, M, y + 34, 32);
  } else if (D.phase === 'fin') {
    voile(0.55); const g = D.gagnant, s = R.score(D.liste), b = q => s.buts[q === D.premier ? 0 : 1]; texte(D.abandon ? `${nomDe(autre(Moi()))} a quitté` : `${nomDe(g).toUpperCase()} GAGNE !`, M, C + 170, D.abandon ? 60 : debout ? 74 : 92, JAUNE, 'center', W - 60);
    if (g) { texte(`${nomDe('come')} ${b('come')} – ${b('charlie')} ${nomDe('charlie')}`, M, C + 222, 38, IVOIRE, 'center', W - 60); pose(g, 'victoire', M - 110, C + 545 - Math.abs(Math.sin(now / 200)) * 24, 0.95); pose(autre(g), 'decu', M + 130, C + 545, 0.72); }
    if (D.pochette) texte('+ 1 pochette pour l’album', M, C + 262, 28, JAUNE);
    if (D.t > 1) { const parti = D.abandon || D.parti || attendAutre(); if (!parti) { boite(M - 340, C + 578, 320, 84, 30, D.demande ? '#2fc45a' : '#e8352f', 5); texte(D.demande ? 'Revanche acceptée ?' : D.revanche ? 'On attend…' : 'Revanche', M - 180, C + 632, D.demande ? 27 : 36); } boite(M + 20, C + 578, 320, 84, 30, '#12263f', 5); texte('Menu principal', M + 180, C + 632, 34); }
  }
}

// ---------- En ligne ----------
// calcul lent exprès : essayer des milliers de mots pour trouver la salle devient trop long
const empreintes = {};
async function empreinte(mot) {
  if (!empreintes[mot]) { const o = new TextEncoder(), k = await crypto.subtle.importKey('raw', o.encode(mot), 'PBKDF2', false, ['deriveBits']); empreintes[mot] = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: o.encode('come-defi'), iterations: 300000 }, k, 256); }
  return empreintes[mot];
}
let suivreJoueur;
// Le code secret reste sur l'appareil : seule son empreinte part au serveur, pour ouvrir la bonne salle.
const Ligne = {
  ws: null, moi: 'come', code: '', la: false, ouvert: false, double: false, voulu: false, nom: '', attend: false, essai: 0, vie: 0,
  envoyer(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); },
  // le nom et le meilleur score partent seulement à l'autre joueur de la salle ; le serveur les transmet sans les garder
  presenter(rep = false) { if (!this.la) return; const q = scores.find(s => deQui(s) === joueur); this.envoyer({ t: 'nom', nom: monNom(), s: q ? { score: q.score, niveau: q.niveau, date: q.date } : null, rep }); },
  async connecter() {
    clearTimeout(this.minuterie); this.fermer(); if (!SERVEUR || this.code.length < 8 || document.hidden || this.double || !joueur || !(titulaire() || this.voulu)) { montrerLigne(); return; }
    const tour = ++this.vie, h = await empreinte(this.code); if (tour !== this.vie) return;
    const w = this.ws = new WebSocket(`${SERVEUR}/salle/${[...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')}/${this.moi}`);
    w.onopen = () => { if (w !== this.ws) return; this.ouvert = true; this.essai = 0; this.pong = Date.now(); montrerLigne(); };
    w.onmessage = e => { if (w !== this.ws) return; this.pong = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } recevoir(m); };
    w.onclose = e => { if (w !== this.ws) return; this.ws = null; this.ouvert = this.la = false; if (e.code === 4001) this.double = true; else this.minuterie = setTimeout(() => this.connecter(), Math.min(15000, 1000 * 2 ** this.essai++)); montrerLigne(); };
  },
  fermer() { const w = this.ws; this.vie++; this.ws = null; this.ouvert = this.la = false; if (w) w.close(); },
};
function annoncer() { $('defi-texte').textContent = `${nomDe(autre(Ligne.moi))} te défie aux tirs au but !`; }
function recevoir(m) {
  if (!m || typeof m !== 'object') return;
  const lui = autre(Ligne.moi), N = D && D.enLigne ? D.liste.length : -1;
  if (m.t === 'nom') { Ligne.nom = netNom(m.nom); noterAmi(m.nom, m.s); if (!m.rep) Ligne.presenter(true); montrerLigne(); if ($('defi').classList.contains('ouvert')) annoncer(); }
  else if (m.t === 'presence') {
    const avant = Ligne.la, enSeance = D && D.enLigne; Ligne.la = Array.isArray(m.qui) && m.qui.includes(lui); if (!Ligne.la) { Ligne.attend = false; $('defi').classList.remove('ouvert'); if (D && D.enLigne) D.demande = false; }
    if (Ligne.la && !avant && enSeance && D.phase !== 'fin') Ligne.envoyer({ t: 'etat', id: D.id, premier: D.premier, liste: D.liste });
    if (Ligne.la && !avant) { if (!enSeance) Ligne.nom = ''; Ligne.presenter(); }
    montrerLigne();
  } else if ((m.t === 'ok' && (Ligne.attend || D && D.revanche) || m.t === 'defi' && N < 0) && m.regle !== REGLE) {   // les deux calculent le résultat : il faut les mêmes règles
    Ligne.attend = false; if (m.t === 'defi') Ligne.envoyer({ t: 'non' }); else Ligne.envoyer({ t: 'quitte' }); montrerLigne('Les deux jeux n’ont pas la même version : ferme et rouvre le jeu sur les deux appareils.'); $('tirs').classList.add('ouvert');
  } else if (m.t === 'defi') {
    if (D && D.enLigne) { if (D.revanche) { if (Ligne.moi === 'come') { D.demande = true; revanche(); } } else D.demande = true; return; }
    if (Ligne.attend) { if (Ligne.moi === 'come') accepter(); return; }   // les deux se défient en même temps
    annoncer(); $('defi-niveau').hidden = etat !== 'jeu' && etat !== 'pause'; $('defi').classList.add('ouvert'); melodie([784, 988, 1175, 1568], 0.09);
  } else if (m.t === 'ok') { if ((Ligne.attend || D && D.revanche) && ['come', 'charlie'].includes(m.premier)) { Ligne.attend = false; ouvrirSeance(m.premier, true, Number(m.id) || 0); } }
  else if (m.t === 'non') { Ligne.attend = false; montrerLigne(`${nomDe(lui)} ne peut pas jouer maintenant.`); }
  else if (m.t === 'annule') $('defi').classList.remove('ouvert');
  else if (N < 0) return;
  else if (m.t === 'quitte') { if (D.phase === 'fin') { D.abandon = !D.gagnant; D.parti = true; D.demande = D.revanche = false; } else { D.phase = 'fin'; D.t = 0; D.abandon = true; D.gagnant = null; } }
  else if (m.t === 'tir') { if (m.n === N && tireur() === lui && m.tir && typeof m.tir === 'object') { if (D.phase === 'bilan') suivant(); if (D.phase === 'vs') D.phase = 'vise'; if (D.phase === 'vise') frapper(R.propre(m.tir)); } }
  else if (m.t === 'plonge' && m.n === N && D.phase === 'course' && tireur() === Ligne.moi) { D.plonge = R.propreP(m.q); D.recu = true; }
  else if (m.t === 'fin' && m.n === N && D.phase === 'course' && tireur() === Ligne.moi) { D.plonge = R.propreP(m.q); D.recu = true; }
  else if (m.t === 'etat' && m.id === D.id && Array.isArray(m.liste)) {   // retour après coupure : la liste la plus longue fait foi, le tir en cours se rejoue
    if (m.liste.length > N) D.liste = m.liste.slice(0, 99).map(r => ['but', 'arret', 'poteau', 'dehors', 'passe'].includes(r) ? r : 'dehors'); D.recu = false; if (D.phase !== 'fin') suivant();
  }
}
function accepter() { const premier = autre(Ligne.moi), id = Date.now(); Ligne.attend = false; Ligne.envoyer({ t: 'ok', premier, id, regle: REGLE }); if (etat === 'jeu' || etat === 'pause') arreter(); ouvrirSeance(premier, true, id); }   // celui qui défie tire en premier

function montrerLigne(note = '') {
  $('contre-qui').hidden = !joueur || titulaire();
  const lui = nomDe(autre(Ligne.moi)), pret = Ligne.code.length >= 8; $('ligne').hidden = !SERVEUR; $('ligne-bientot').hidden = !!SERVEUR;
  for (const n of ['come', 'charlie']) $('contre-' + n).setAttribute('aria-pressed', String(Ligne.moi !== n));
  $('tirs-ordi').textContent = '▶ Jouer contre l’ordi'; $('tirs-defi').textContent = Ligne.attend ? 'Annuler le défi' : `Défier ${lui}`; $('tirs-defi').disabled = !Ligne.la;
  $('ligne-etat').textContent = note || (!pret ? '8 lettres ou plus, le même sur les deux appareils.' : Ligne.double ? `La place de ${NOMS[Ligne.moi]} est prise sur un autre appareil. Pour la reprendre, touche OK.` : !titulaire() && !Ligne.voulu ? `Touche OK pour jouer en ligne contre ${NOMS[autre(Ligne.moi)]}.` : !Ligne.ouvert ? 'Connexion…' : Ligne.attend ? `On attend la réponse de ${lui}…` : Ligne.la ? `🟢 ${lui} est là !` : `${lui} n’a pas encore ouvert le jeu.`);
  for (const n in R.NIVEAUX) $('niv-' + n).setAttribute('aria-pressed', String(niveau === n)); $('tirs-petit').textContent = Ligne.la ? `🟢 ${lui} est là !` : 'au doigt';
}
{
  const P = 'essai-defi'; try { const q = JSON.parse(localStorage.getItem(P)); if (q) { Ligne.moi = q.moi === 'charlie' ? 'charlie' : 'come'; Ligne.code = String(q.code || ''); } } catch (e) { /* stockage refusé */ }
  const garder = () => { try { localStorage.setItem(P, JSON.stringify({ moi: Ligne.moi, code: Ligne.code })); } catch (e) { /* idem */ } }, plat = s => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().slice(0, 30);
  const clic = (id, f) => $(id).addEventListener('click', () => { $(id).blur(); audio(); f(); });
  $('mot').value = Ligne.code;
  clic('ouvrir-tirs', () => { montrerLigne(); $('tirs').classList.add('ouvert'); }); clic('tirs-fermer', () => $('tirs').classList.remove('ouvert'));
  for (const n of ['come', 'charlie']) clic('contre-' + n, () => { const place = autre(n); if (Ligne.moi === place && !Ligne.double) return; if (Ligne.attend) Ligne.envoyer({ t: 'annule' }); Ligne.attend = Ligne.double = false; Ligne.moi = place; garder(); Ligne.connecter(); });
  for (const n in R.NIVEAUX) clic('niv-' + n, () => { niveau = n; try { localStorage.setItem('essai-tirs-niveau', n); } catch (e) { /* idem */ } montrerLigne(); });
  clic('tirs-ordi', () => { if (Ligne.attend) Ligne.envoyer({ t: 'annule' }); Ligne.attend = false; ouvrirSeance(Ligne.moi, false); });
  clic('tirs-defi', () => { Ligne.attend = !Ligne.attend; Ligne.envoyer({ t: Ligne.attend ? 'defi' : 'annule', regle: REGLE }); montrerLigne(); });
  clic('mot-ok', () => { Ligne.code = plat($('mot').value); $('mot').value = Ligne.code; Ligne.double = false; Ligne.voulu = true; garder(); Ligne.connecter(); poserTableau([]); Compte.relancer(); });
  $('mot').addEventListener('keydown', e => { if (e.key === 'Enter') $('mot-ok').click(); });
  clic('defi-oui', () => { $('defi').classList.remove('ouvert'); accepter(); }); clic('defi-non', () => { $('defi').classList.remove('ouvert'); Ligne.envoyer({ t: 'non' }); });
  for (const q of [$('tirs'), $('defi')]) for (const n of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'keydown', 'selectstart', 'contextmenu']) q.addEventListener(n, e => e.stopPropagation());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!(D && D.enLigne)) Ligne.voulu = false; trait = null; Ligne.fermer(); clearTimeout(Ligne.minuterie); } else { Ligne.essai = 0; Ligne.connecter(); } });
  addEventListener('resize', () => { trait = null; });
  clic('sortie-non', () => $('sortie').classList.remove('ouvert')); clic('sortie-oui', () => quitterSeance());
  clic('tourne-tirs', () => $('ouvrir-tirs').click()); clic('tourne-menu', arreter);
  clic('tourne-aventure', () => { $('tourne-aide').textContent = 'Tourne ton appareil. Rien ne bouge ? Désactive le verrouillage de la rotation.'; });
  for (const q of [$('tourne'), $('sortie')]) for (const n of ['pointerdown', 'pointermove', 'touchstart', 'touchmove']) q.addEventListener(n, e => e.stopPropagation());
  addEventListener('online', () => Ligne.connecter());
  setInterval(() => { if (!Ligne.ouvert) return; if (Date.now() - Ligne.pong > 25000) { Ligne.connecter(); return; } Ligne.ws.send('ping'); }, 10000);
  // Côme et Charlie ont leur place et se connectent seuls ; les autres jouent d'office contre Côme et se connectent avec OK, pour ne pas prendre la place de Charlie sans le vouloir
  suivreJoueur = () => { if (Ligne.attend) Ligne.envoyer({ t: 'annule' }); Ligne.attend = Ligne.double = Ligne.voulu = false; Ligne.moi = titulaire() ? joueur : 'charlie'; garder(); Ligne.connecter(); };
  if (titulaire()) Ligne.moi = joueur; montrerLigne(); Ligne.connecter();
}
Compte.demarrer();
