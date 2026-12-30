'use strict';
const VERSION = 29;   // même numéro que le cache de sw.js, vérifié par tests.js
const { TILE, ROWS, SOL, COLS, BMAX, T, NIVEAUX } = G;
let H = 720; const ENCRE = '#1d1026', IVOIRE = '#fff6e0', JAUNE = '#ffc61a', BLEU = '#0b6fe0';
const cv = document.getElementById('jeu'), ctx = cv.getContext('2d');
let W = 1280, ech = 1, offX = 0, offY = 0, SL = 0, SR = 0, ST = 0;
function taille() {
  // appli installée sur iPhone, debout : iOS oublie la barre d'état et annonce un écran trop court
  const innerHeight = navigator.standalone && window.innerHeight > innerWidth ? Math.max(window.innerHeight, screen.height) : window.innerHeight;
  // seule la séance de tirs au but se joue aussi debout
  if (document.body.classList.contains('seance') && innerHeight > innerWidth) { W = 720; H = Math.round(Math.min(1600, Math.max(960, W * innerHeight / innerWidth))); }
  else { H = 720; W = Math.round(Math.min(1600, Math.max(960, H * innerWidth / innerHeight))); }
  ech = Math.min(innerWidth / W, innerHeight / H);
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * ech * d); cv.height = Math.round(H * ech * d);
  cv.style.width = W * ech + 'px'; cv.style.height = H * ech + 'px';
  offX = (innerWidth - W * ech) / 2; offY = (innerHeight - H * ech) / 2;
  cv.style.left = offX + 'px'; cv.style.top = offY + 'px';
  ctx.setTransform(ech * d, 0, 0, ech * d, 0, 0);
  const st = getComputedStyle(document.getElementById('safe'));
  SL = parseFloat(st.paddingLeft) / ech || 0; SR = parseFloat(st.paddingRight) / ech || 0; ST = parseFloat(st.paddingTop) / ech || 0;
}
addEventListener('resize', taille); taille();

const image = src => { const i = new Image(); i.src = src; return i; };
const IMG = { come: image('../assets/come.webp'), charlie: image('../assets/charlie.webp'), autres: image('../assets/autres.webp'), route: image('../assets/bus_supporters.webp'), parvis: image('../assets/parvis_paris.webp'), stade: image('../assets/stade_paris.webp'), barcelone: image('../assets/stade_barcelone.webp'), madrid: image('../assets/stade_madrid.webp'), lisbonne: image('../assets/stade_lisbonne.webp'), vestiaires: image('../assets/vestiaires.webp'), tuiles: image('../assets/tuiles.png'), tuiles2: image('../assets/tuiles2.png') };
// décors de nuit et de ciel, peints une fois à partir des images déjà chargées
const PEINTS = { carnaval: ['barcelone', '#5a4bb8'], hante: ['madrid', '#3f7f8f'], ciel: [null, '#3fa0ea', '#bfeaff'], dore: [null, '#ff9d3c', '#fff0b0'] };
function peindre(nom) {
  const [base, haut, bas] = PEINTS[nom], B = base && IMG[base]; if (B && !(B.complete && B.naturalWidth)) return B;
  const l = B ? B.naturalWidth : 1800, c = document.createElement('canvas'), g = c.getContext('2d'), h = i => Math.abs(Math.sin(i * 91.7) * 4375.5) % 1; c.width = l; c.height = H;
  const rond = (x, y, q, coul) => { g.fillStyle = coul; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  if (B) {
    g.drawImage(B, 0, 0, l, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = haut; g.fillRect(0, 0, l, H); g.globalCompositeOperation = 'source-over';
    if (nom === 'hante') { rond(520, 120, 92, 'rgba(255,255,220,.18)'); rond(520, 120, 66, '#fff6c8'); rond(500, 104, 12, '#e8dba0'); rond(540, 140, 16, '#e8dba0'); const z = g.createLinearGradient(0, 380, 0, 640); z.addColorStop(0, 'rgba(190,255,230,0)'); z.addColorStop(1, 'rgba(190,255,230,.3)'); g.fillStyle = z; g.fillRect(0, 380, l, 340); }
    else for (let k = 0; k < 3; k++) { g.strokeStyle = ENCRE; g.lineWidth = 3; for (let x = 0; x < l; x += 181) { const y = 60 + k * 66; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 90, y + 56, x + 181, y); g.stroke(); for (let i = 1; i < 6; i++) { const u = i / 6, q = y + 112 * u * (1 - u); rond(x + 181 * u, q + 8, 17, 'rgba(255,230,120,.2)'); rond(x + 181 * u, q + 8, 8, ['#ff5a4d', '#ffd21a', '#4de08a', '#5ab8ff', '#ff8ad8'][(i + k) % 5]); } } }
  } else {
    const z = g.createLinearGradient(0, 0, 0, H); z.addColorStop(0, haut); z.addColorStop(1, bas); g.fillStyle = z; g.fillRect(0, 0, l, H); rond(300, 130, 105, 'rgba(255,255,200,.3)'); rond(300, 130, 72, '#fff3a0');
    for (let i = 0; i < 26; i++) { const x = 130 + h(i + 1) * (l - 260), y = 80 + i * 24, q = 20 + i * 1.5; g.globalAlpha = 0.45 + i * 0.015; for (const [a, b, s] of [[-1.5, 0.2, 0.8], [-0.6, -0.4, 1.1], [0.5, -0.2, 1.2], [1.5, 0.25, 0.8]]) rond(x + a * q, y + b * q, q * s, '#fff'); } g.globalAlpha = 1;
    for (const [x, y, q, coul] of [[760, 190, 62, '#ff5a4d'], [1330, 300, 46, '#ffc61a'], [1560, 130, 34, '#58d06b']]) { g.strokeStyle = ENCRE; g.lineWidth = 3; g.beginPath(); g.moveTo(x - q * 0.6, y + q * 0.7); g.lineTo(x - q * 0.25, y + q * 1.6); g.moveTo(x + q * 0.6, y + q * 0.7); g.lineTo(x + q * 0.25, y + q * 1.6); g.stroke(); rond(x, y, q, coul); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, q * 0.36, q, 0, 0, 7); g.fill(); g.fillStyle = '#9a6232'; g.fillRect(x - q * 0.28, y + q * 1.55, q * 0.56, q * 0.4); }
  }
  c.complete = true; c.naturalWidth = l; return IMG[nom] = c;
}
let POSES = null, heros = persoDe(joueur);
fetch('../assets/poses.json').then(r => r.json()).then(p => { POSES = p; });
// dessine une pose ancrée aux pieds et à la tête
function pose(atlas, nom, x, y, k = 0.5, gauche = false) {
  if (!POSES) return; const [sx, sy, w, h, ax] = POSES[atlas][nom];
  ctx.save(); ctx.translate(x, y); if (gauche) ctx.scale(-1, 1); ctx.drawImage(IMG[atlas], sx, sy, w, h, -ax * k, -h * k, w * k, h * k); ctx.restore();
}

// le héros porte un contour blanc : il se détache de la foule peinte. Calculé une fois par pose.
const contours = new Map();
function poseHeros(nom, x, y, k, gauche) {
  if (!POSES || !IMG[heros].naturalWidth) return; const cle = heros + nom, [sx, sy, w, h, ax] = POSES[heros][nom], m = 8; let c = contours.get(cle);
  if (!c) {
    c = document.createElement('canvas'); c.width = w + m * 2; c.height = h + m * 2; const g = c.getContext('2d');
    for (let i = 0; i < 16; i++) g.drawImage(IMG[heros], sx, sy, w, h, m + Math.cos(i * Math.PI / 8) * 6, m + Math.sin(i * Math.PI / 8) * 6, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over'; g.drawImage(IMG[heros], sx, sy, w, h, m, m, w, h); contours.set(cle, c);
  }
  ctx.save(); ctx.translate(x, y); if (gauche) ctx.scale(-1, 1); ctx.drawImage(c, -(ax + m) * k, -(h + m) * k, c.width * k, c.height * k); ctx.restore();
}
function banderole(x, y, t) {
  ctx.font = '900 34px system-ui,-apple-system,sans-serif'; const l = ctx.measureText(t).width + 44; ctx.fillStyle = '#fff'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - l / 2, y); ctx.quadraticCurveTo(x, y + 12, x + l / 2, y); ctx.lineTo(x + l / 2, y + 52); ctx.quadraticCurveTo(x, y + 64, x - l / 2, y + 52); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9202a'; ctx.textAlign = 'center'; ctx.fillText(t, x, y + 44);
}

let gel = 0, tasse = 0, enLair = false;
let enAccueil = null, S = G.nouvelle(), etat = 'titre', effets = [], bulle = null, secousse = 0, carteT = 0, dialogue = [], bilan = { secrets: 0, buts: 0 };
// ---------- Histoire : le Ballon d'Or volé ----------
let recit = null;
const LUI = () => heros === 'charlie' ? 'Charlie' : 'Côme';
const PAGES = {
  debut: [
    { decor: 'jardin', textes: ['Côme a 10 ans !', 'Toute la famille lui offre un Ballon d’Or.'], qui: [['autres', 'mamie_bravo', -330, 0.8], ['autres', 'maman_content', -165, 0.8], ['come', 'victoire', 0, 0.95], ['autres', 'papa_content', 185, 0.75]], or: [0, 235] },
    { decor: 'route', textes: ['Mais deux voleurs l’attrapent…', '… et sautent dans le bus des supporters !'], qui: [['come', 'touche', -330, 0.8], ['autres', 'chino_course1', 90, 0.8], ['autres', 'wick_course2', 300, 0.8]], or: [385, 300], bouge: 1 },
    { decor: 'parvis', textes: [], qui: [['charlie', 'victoire', -170, 0.85], ['come', 'elan', 60, 0.9], ['autres', 'mamie_crie', 290, 0.78]] },
  ],
  fin: [{ decor: 'lisbonne', textes: ['Les voleurs rendent le Ballon d’Or !', '« Bien joué, champion. Et joyeux anniversaire ! »'], qui: [['autres', 'wick_face', -330, 0.75], ['autres', 'chino_face', -190, 0.75], ['come', 'victoire', 60, 0.95], ['charlie', 'victoire', 250, 0.8]], or: [60, 215] }],
};
const PISTES = { '2-1': 'Le Ballon d’Or est passé par Barcelone !', '3-1': 'Des supporters l’ont vu à Madrid !', '4-1': 'Il est à Lisbonne. Va le chercher !' };
function raconter(nom, puis) { toutLacher(); taire(); recit = { pages: PAGES[nom], i: 0, t: 0, puis }; etat = 'recit'; SONS.or(); }
function tournerPage(p) {
  if (p && p.x > W - SR - 230 && p.y < 110) { recit.puis(); return; }
  if (recit.t < 0.5) return; if (++recit.i >= recit.pages.length) recit.puis(); else { recit.t = 0; SONS.porte(); }
}
function ecranRecit(dt, now) {
  recit.t += dt; const g = recit.pages[recit.i], M = W / 2, x0 = g.bouge ? recit.t * 60 : 0; if (g.decor === 'jardin') fond('stade', 540); else fond(g.decor, 400 + x0); voile(0.22);
  for (const [i, [a, n, x, k]] of g.qui.entries()) pose(a, n, M + x + (g.bouge && i ? x0 : 0), 610 - Math.abs(Math.sin(now / 260 + i)) * 14, k);
  if (g.or) { const x = M + g.or[0] + x0, y = g.or[1] + Math.sin(now / 300) * 6; etoile(x, y, 62, 'rgba(255,255,255,.55)'); ballon(x, y, 36, now / 900, JAUNE); }
  const l = g.textes.length ? g.textes : [heros === 'charlie' ? 'Charlie part l’aider à le reprendre,' : 'Côme part le reprendre,', 'de Paris à Lisbonne. Allez !'];
  l.forEach((q, i) => texte(q, M, 92 + i * 58, i ? 36 : 50, i ? IVOIRE : JAUNE)); if (recit.pages.length > 1) texte('Passer ▸▸', W - SR - 30, 60, 24, IVOIRE, 'right');
  if (recit.t > 0.8) texte('Touche pour continuer', M, 690, 28);
}
function lancer(n, garde) { taire(); S = G.nouvelle(n, { diff: progres.diff, ...garde }); S.pieces0 = S.pieces; effets = []; bulle = null; dialogue = []; etat = 'carte'; carteT = voyage() ? 4.4 : 2.6; }
const voyage = () => S.N.id.endsWith('-1') && S.n > 0;   // nouvelle ville : on prend le bus
// à Lisbonne, papa et maman se relaient après chaque but ; celui qui vient d'encaisser reste le temps de bouder
const quiGarde = () => S.N.duo ? ['papa', 'maman'][Math.max(0, S.gardien.buts - (S.fini || S.gardien.battu > 0 ? 1 : 0)) % 2] : S.N.gardien;

// ---------- Meilleurs scores, gardés sur l'appareil ----------
const CLE = 'essai-scores';
let partie = 0, dejaNotee = null, scores = [];
try { const l = JSON.parse(localStorage.getItem(CLE)); if (Array.isArray(l)) scores = l.filter(q => q && q.score > 0).slice(0, 60); } catch (e) { /* stockage illisible ou refusé : on joue sans */ }
const deQui = q => q.joueur || q.heros, nomScore = q => q.ami ? q.nom : JOUEURS[deQui(q)] || q.nom || 'Côme';
// meilleur score des autres téléphones, reçu pendant un défi en ligne
const CLE_AMIS = 'essai-amis'; let amis = [];
const propreAmi = (nom, s) => (nom = netNom(nom)) && s && Number.isInteger(s.score) && s.score > 0 && s.score < 1e7 && NIVEAUX.some(N => N.id === s.niveau) && Number.isFinite(s.date) && Math.abs(s.date) < 8e15 ? { ami: true, nom, score: s.score, niveau: s.niveau, date: s.date } : null;
try { amis = (JSON.parse(lireCle(CLE_AMIS)) || []).map(q => propreAmi(q.nom, q)).filter(Boolean).slice(0, 12); } catch (e) { /* illisible */ }
function noterAmi(nom, s) { nom = netNom(nom); if (!nom || memeNom(nom, 'Invité') || amisServeur.some(q => memeNom(q.nom, nom))) return; const q = propreAmi(nom, s); amis = [...(q ? [q] : []), ...amis.filter(a => !memeNom(a.nom, nom))].slice(0, 12); ecrireCle(CLE_AMIS, JSON.stringify(amis)); }
// meilleurs scores des autres comptes qui ont le même mot secret, venus du serveur ; gardés pour l'écran sans réseau
const CLE_TABLEAU = 'essai-tableau'; let amisServeur = [];
try { amisServeur = (JSON.parse(lireCle(CLE_TABLEAU)) || []).map(q => propreAmi(q.nom, q)).filter(Boolean); } catch (e) { /* illisible */ }
function poserTableau(l) { amisServeur = l.map(q => propreAmi(q.nom, q)).filter(Boolean).slice(0, 50); ecrireCle(CLE_TABLEAU, JSON.stringify(amisServeur)); if (amis.some(a => amisServeur.some(q => memeNom(q.nom, a.nom)))) { amis = amis.filter(a => !amisServeur.some(q => memeNom(q.nom, a.nom))); ecrireCle(CLE_AMIS, JSON.stringify(amis)); } }
// d'abord le meilleur de chacun, puis les autres parties s'il reste de la place
function classement() {
  const vus = new Set(), tous = [...scores, ...amis, ...amisServeur].sort((a, b) => b.score - a.score), un = [], reste = []; for (const q of tous) { const n = nomScore(q); (vus.has(n) ? reste : un).push(q); vus.add(n); }
  return (un.length > 5 ? un.slice(0, 8) : [...un, ...reste].slice(0, 5)).sort((a, b) => b.score - a.score);
}
// noté à la fin de chaque niveau : une partie arrêtée en route compte, et ne prend qu'une ligne
function noterScore() {
  if (dejaNotee === S || !partie) return; dejaNotee = S;
  const moi = { id: partie, heros, joueur, nom: JOUEURS[joueur], score: S.score, niveau: S.N.id, date: Date.now() }, deja = scores.find(q => q.id === partie);
  if (deja && deja.score >= moi.score) return;
  // cinq par joueur : les bonnes parties de l'un n'effacent pas celles des autres
  const miens = [...scores.filter(q => q.id !== partie && deQui(q) === joueur), moi].sort((a, b) => b.score - a.score).slice(0, 5);
  scores = [...scores.filter(q => q.id !== partie && deQui(q) !== joueur), ...miens].sort((a, b) => b.score - a.score);
  try { localStorage.setItem(CLE, JSON.stringify(scores)); } catch (e) { /* idem */ }
  Ligne.presenter(); Compte.marquer();
}

// partie en cours, gardée au début de chaque niveau : on peut fermer le jeu et reprendre
const CLE_SUITE = 'essai-suite';
let suite = null;
function lireSuite() { suite = null; if (joueur) try { const q = JSON.parse(localStorage.getItem(cleDe(CLE_SUITE))); if (q && q.garde && q.bilan) { q.n = NIVEAUX.findIndex(N => N.id === (q.id || ['1-1', '1-2', '1-3', '2-1', '3-1', '4-1'][q.n])); if (q.n > 0) suite = q; } } catch (e) { /* idem */ } }
lireSuite();
function garderSuite(q) { suite = q; if (joueur) { ecrireCle(cleDe(CLE_SUITE), q ? JSON.stringify(q) : null); Compte.marquer(); } }
// recommencer rend le score et les ballons du début du niveau, pas ceux perdus depuis
function recommencer() { toutLacher(); lancer(S.n, { ...(suite && suite.n === S.n ? suite.garde : {}), diff: S.diff, dur: S.dur }); }
function arreter() { toutLacher(); taire(); S = G.nouvelle(); effets = []; bulle = null; dialogue = []; etat = 'titre'; }
function reprendre() { heros = persoDe(joueur); partie = suite.partie; bilan = { ...suite.bilan }; lancer(suite.n, { ...suite.garde, diff: progres.diff }); }

// ---------- Répliques ----------
const REPLIQUES = {
  papa: { arrivee: [['Papa, tu es prêt ?', 'Prêt ? Je suis né prêt !'], ['Encore toi, papa ?', 'J’ai pris le bus d’avant !'], ['Papa, laisse-moi passer !', 'Marque d’abord, champion !']], but: [['Papa, le ballon est derrière toi !', 'J’avais le soleil dans les yeux !'], ['Papa, tu ranges les ballons !', 'On refait un match ?'], ['Papa, elle était belle, hein ?', 'Je regardais les pigeons !']], arret: [['Pas mal… pour un papa.', 'Et encore, je m’échauffe !'], ['Papa, tu triches !', 'Non, j’ai de grands bras !']] },
  maman: { arrivee: [['Maman, pas de cadeau, hein ?', 'Tu as rangé ta chambre ?'], ['Maman, tu me suis partout ?', 'Toujours ! Tu as pris ton pull ?'], ['Maman, tu as vu les fantômes ?', 'Ta chambre fait plus peur !']], but: [['Maman… allez hop… encore un but !', 'Celui-là, je te l’ai laissé !'], ['Maman, tu l’as vu passer ?', 'J’ai cligné des yeux !']], arret: [['Maman ! C’était mon plus beau tir !', 'Et moi, mon plus bel arrêt !'], ['Encore arrêté ?!', 'Eh oui, quels réflexes !']] },
  aide: [['Mamie, c’est dur !', 'Tiens, mon brassard magique !'], ['Encore toi, mamie ?', 'Mamie veille au grain !']],
  eau: [['Mamie, je n’ai pas soif… merci.', 'Alors prends ce ballon !'], ['Mamie, encore de l’eau ?', 'Un champion, ça boit !']], meche: [['Mamie, pas devant tout le stade !', 'Voilà, tu es tout beau !'], ['Mamie, ma mèche va très bien !', 'Laisse faire mamie !']], bisou: [['Mamie, je suis en plein match !', 'Un tout petit, alors !'], ['Mamie, tout Lisbonne regarde !', 'Tant mieux !']],
};
const tours = new Map();   // chaque liste avance à son rythme : pas deux fois de suite la même phrase
// à chaque retrouvaille avec papa ou maman, une autre phrase, même après avoir fermé le jeu
const rencontre = () => NIVEAUX.slice(0, S.n).filter(N => N.gardien === quiGarde()).length;
// Charlie n'est pas de la famille : avec lui, seule la réponse s'affiche
function parler(paires, qui, i = tours.get(paires) || 0) { tours.set(paires, i + 1); const [a, b] = paires[i % paires.length]; dialogue = heros === 'come' ? [{ qui: 'heros', texte: a, t: 1.7 }, { qui, texte: b, t: 1.9 }] : [{ qui, texte: b, t: 1.9 }]; }

// ---------- Son ----------
let AC = null;
function audio() {
  if (!AC) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (AC.state !== 'running') AC.resume();
}
function note(f0, f1, d, type = 'square', v = 0.08, dans = 0) {
  if (!AC || AC.state !== 'running' || muet) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + dans;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
// souffle : un fumigène siffle, il ne ronfle pas comme un moteur
function souffle(d, v) {
  if (!AC || AC.state !== 'running' || muet) return;
  const b = AC.createBuffer(1, Math.ceil(AC.sampleRate * d), AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.min(1, i / 2000) * (1 - i / x.length);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = v; s.connect(f).connect(g).connect(AC.destination); s.start();
}
let muet = false; try { muet = localStorage.getItem('essai-muet') === '1'; } catch (e) { /* stockage refusé */ }
// ---------- Supporters ----------
// Vrais sons, coupés par sons.py. Un nombre = longueur d'une boucle, en secondes.
const VOIX = {}, foule = { pret: false }, BOUCLES = { stade: 10.5, bus: 13, tribune: 8.48, tribune2: 5.6, chants: 16.812, france: 17.351 };
let sonsLus = false, creux = 0;
{ const lecteur = window.OfflineAudioContext || window.webkitOfflineAudioContext, noms = ['stade', 'chants', 'france', 'clameur', 'tribune', 'tribune2', 'bus', 'goal', 'but', 'chute', 'bienjoue', 'allez', 'allezcome', 'jambes'];
  Promise.all(noms.map(n => fetch(`../assets/sons/${n}.mp3`).then(r => r.arrayBuffer()).then(d => new Promise((ok, ko) => new lecteur(1, 1, 44100).decodeAudioData(d, ok, ko))).then(b => { VOIX[n] = b; }).catch(() => { /* ce son manquera, le jeu continue */ }))).then(() => { sonsLus = true; }); }
function joueVoix(n, v, pan = 0, vers = foule.filtre, depart = 0) {
  const s = AC.createBufferSource(), g = AC.createGain(), p = AC.createStereoPanner(), b = BOUCLES[n]; s.buffer = VOIX[n] || null; g.gain.value = v; p.pan.value = pan;
  if (b) { s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + b; }
  s.connect(g).connect(p).connect(vers); s.start(0, depart); return { s, g: g.gain, p: p.pan };
}
function ambiance() {   // appelée à chaque image
  if (!AC || AC.state !== 'running') return;
  if (!foule.pret) {
    if (!sonsLus) return; foule.pret = true;
    const fin = AC.createDynamicsCompressor(); fin.connect(AC.destination);
    foule.filtre = AC.createBiquadFilter(); foule.filtre.type = 'lowpass'; foule.filtre.frequency.value = 9000; foule.vol = AC.createGain(); foule.vol.gain.value = 0; foule.filtre.connect(foule.vol).connect(fin);
    foule.voix = AC.createGain(); foule.voix.gain.value = 0; foule.voix.connect(fin); foule.route = AC.createGain(); foule.route.gain.value = 0; foule.route.connect(fin);
    joueVoix('stade', 0.5, -0.7); joueVoix('stade', 0.5, 0.7, foule.filtre, 5); foule.paris = joueVoix('france', 0, -0.2); foule.ailleurs = joueVoix('chants', 0, 0.2); foule.come = joueVoix('tribune', 0); foule.charlie = joueVoix('tribune2', 0); foule.bus = joueVoix('bus', 0, 0, foule.route);
  }
  const t = AC.currentTime, coupe = muet || document.hidden, calme = etat === 'pause' || panneauOuvert(), but = etat === 'fete' || S.fini, finale = S.N.but && S.c.x > S.N.surface - 900 && !S.zone;
  const enVoix = t < parole.fin ? 0.55 : 1;   // la tribune baisse un peu quand quelqu'un parle
  foule.vol.gain.setTargetAtTime(coupe ? 0 : calme ? 0.12 : t < creux ? 0.2 : (etat === 'titre' ? 0.55 : finale || but ? 1 : 0.95) * enVoix, t, 0.25);
  foule.voix.gain.setTargetAtTime(coupe || calme ? 0 : 1, t, 0.05); foule.route.gain.setTargetAtTime(coupe || calme ? 0 : 1, t, 0.1);
  foule.filtre.frequency.setTargetAtTime(S.zone && etat === 'jeu' ? 420 : 9000, t, 0.2);   // depuis les vestiaires, le stade s'entend à travers le mur
  const chante = but || finale ? 0.6 : t % 34 < 8.5 ? 0.32 : 0;
  // Paris a les tambours et les chants de France, les autres villes le leur ; ils s'effacent quand la tribune scande
  const chant = chante ? 0.12 : 0.42, paris = S.n < 3;
  foule.paris.g.setTargetAtTime(paris ? chant : 0, t, 0.6); foule.ailleurs.g.setTargetAtTime(paris ? 0 : chant, t, 0.6);
  foule.come.g.setTargetAtTime(heros === 'come' ? chante : 0, t, 0.5); foule.charlie.g.setTargetAtTime(heros === 'come' ? 0 : chante, t, 0.5);
  // un bus gronde quand il passe près du héros, de gauche à droite ; sur la carte du trajet, on est dedans
  let pres = 0, cote = 0;
  if (etat === 'jeu') for (const m of S.mobiles) if (m.type === 'bus') { const d = m.x - S.c.x, q = Math.max(0, 1 - Math.abs(d) / 620) ** 2; if (q > pres) { pres = q; cote = d / 620; } }
  if (etat === 'carte' && voyage()) pres = 0.8;
  foule.bus.g.setTargetAtTime(pres * 0.75, t, 0.12); foule.bus.p.setTargetAtTime(cote * 0.8, t, 0.12);
}
function reaction(n, v) { if (n === 'silence') { if (AC) creux = AC.currentTime + v; } else if (foule.pret && !muet) joueVoix(n, v, (Math.random() - 0.5) * 0.6); }
// une seule voix à la fois ; les commentaires laissent la place aux buts et aux chutes, et ne s'enchaînent pas
const parole = { son: null, fin: 0, calme: 0 };
function taire() { if (parole.son && AC) { parole.son.g.setTargetAtTime(0, AC.currentTime, 0.08); parole.son.s.stop(AC.currentTime + 0.5); } parole.son = null; parole.fin = 0; }
function dire(n, urgent = false, duree = 99) {
  if (!foule.pret || !VOIX[n]) return; const t = AC.currentTime; if (!urgent && t < parole.calme) return;
  taire(); const d = Math.min(duree, VOIX[n].duration), q = parole.son = joueVoix(n, 0.95, 0, foule.voix);
  if (d < VOIX[n].duration) { q.g.setValueAtTime(0.95, t + d - 0.6); q.g.linearRampToValueAtTime(0, t + d); q.s.stop(t + d + 0.05); }
  parole.fin = t + d; parole.calme = t + d + 5;
}
let beaux = 0;
const DIRE = {
  but1: v => v % 2 ? dire('goal', true, 3.6) : dire('but', true), but: () => dire('goal', true), chute: () => dire('chute', true), mat: () => dire('bienjoue', true),
  ko: v => { if (v > 1 || ++beaux % 3 === 0) dire('bienjoue'); }, secret: () => dire('bienjoue'), super: () => dire('jambes'), fou: v => dire(v === 'turbo' ? 'jambes' : 'allez'),
  drapeau: () => dire(heros === 'come' ? 'allezcome' : 'allez'), seance: () => dire('allez'), court: () => dire('allez', true),
};
const FOULE = { but1: ['clameur', 1], but: ['clameur', 0.9], mat: ['clameur', 0.9], ko: ['clameur', 0.28], secret: ['clameur', 0.28], arret: ['silence', 1.2], rate: ['silence', 1.2], reprise: ['silence', 1.5] };
function reglerSon() { muet = !muet; try { localStorage.setItem('essai-muet', muet ? '1' : '0'); } catch (e) { /* idem */ } montrerSon(); }
function montrerSon() { $('son').textContent = muet ? '🔇 Son coupé' : '🔊 Son'; $('son').setAttribute('aria-pressed', String(!muet)); }

const melodie = (n, d) => n.forEach((f, i) => note(f, f, d * 1.5, 'square', 0.07, i * d));
const SONS = {
  saut: () => note(280, 620, 0.14), tir: () => note(200, 70, 0.12, 'triangle', 0.3), super: () => note(900, 120, 0.4, 'sawtooth', 0.12),
  ballon: () => melodie([660, 990], 0.06), caisse: () => melodie([440, 550, 660], 0.06), secret: () => melodie([523, 659, 784, 1047, 1319], 0.08),
  ko: () => note(500, 60, 0.3, 'sawtooth', 0.1), choc: () => note(180, 90, 0.15), aie: () => note(320, 110, 0.3, 'triangle', 0.2),
  vide: () => note(150, 120, 0.12), drapeau: () => melodie([523, 784], 0.1), but: () => melodie([523, 523, 523, 698, 880, 784, 698, 880, 1047], 0.12), toc: () => note(120, 90, 0.07),
  piece: () => note(1180, 1560, 0.09, 'square', 0.045), bonus25: () => melodie([784, 988, 1175], 0.07), or: () => melodie([523, 659, 784, 1047, 784, 1047], 0.07), brassard: () => melodie([440, 554, 740], 0.08), brassardPerdu: () => note(600, 150, 0.35),
  ressort: () => note(180, 900, 0.25), porte: () => melodie([392, 330, 262], 0.08), boum: () => note(110, 40, 0.3, 'triangle', 0.35), carton: () => { note(2100, 2250, 0.12, 'square', 0.04); note(2250, 2050, 0.22, 'square', 0.04, 0.13); }, sonne: () => note(700, 200, 0.4, 'triangle', 0.15),
  jet: () => souffle(0.6, 0.16), canon: () => note(160, 45, 0.22, 'triangle', 0.35), craque: () => note(200, 90, 0.18, 'sawtooth', 0.06), pan: () => note(420, 90, 0.2, 'sawtooth', 0.1), court: () => melodie([220, 220, 220, 294], 0.12), eclate: () => { note(120, 35, 0.6, 'triangle', 0.45); melodie([523, 784, 1047], 0.09); },
  fou: () => melodie([523, 659, 784, 1047, 1319, 1568], 0.06), finfou: () => note(900, 300, 0.3), casse: () => note(130, 40, 0.35, 'triangle', 0.4),
  charge: () => melodie([262, 330, 392], 0.07), lance: () => { note(150, 40, 0.35, 'triangle', 0.45); note(300, 1300, 0.5, 'square', 0.05); }, nuage: () => note(260, 760, 0.2, 'triangle', 0.18), aile: () => souffle(0.16, 0.12), perdu: () => melodie([880, 740, 880, 740, 880, 740], 0.09),
  bloc: () => note(240, 160, 0.12), arret: () => note(260, 120, 0.2, 'triangle', 0.25), but1: () => melodie([523, 659, 784, 1047], 0.09), mat: () => melodie([392, 523, 659, 784, 1047, 1319], 0.1), mamie: () => melodie([660, 784, 660, 880], 0.08), aide: () => melodie([660, 784, 660, 880], 0.08), dribble: () => souffle(0.2, 0.12), pont: () => melodie([523, 784, 1047], 0.06), geste: () => note(420, 620, 0.12, 'triangle', 0.14), rattrape: () => note(180, 900, 0.3),
};
const FOUS = { pluie: 'MOMENT FOU : il pleut des médailles !', lune: 'MOMENT FOU : comme sur la Lune !', ombres: 'MOMENT FOU : extinction des feux !', turbo: 'MOMENT FOU : turbo, rien ne t’arrête !', geant: 'MOMENT FOU : GÉANT ! Écrase les pièges !', mini: 'MOMENT FOU : MINUSCULE ! File dans le trou de souris !', aimant: 'MOMENT FOU : aimant à médailles !', ailes: 'MOMENT FOU : des AILES ! Tape SAUT pour voler !' };
const CRIS = { ronaldo: ['SIUUU !', 'Regardez-moi !'], mbappe: ['Trop lent !', 'Zoum !'], lamine: ['Raté !', 'Hop !'], chino: ['MEUUUH !', 'Dégage !'], wick: ['Viens…', 'Mauvaise idée.'], jim: ['Tacle !', 'À moi !'], michael: ['Tacle !', 'Je l’ai !'], simon: ['Glissade !', 'Bouge pas !'] };
const TEXTES = { casse: 'CRAC ! +100', pan: '+50', eclate: 'OUF ! +300', choc: 'Encore un !', secret: 'SECRET !', caisse: 'Surprise !', or: 'BALLON D’OR : INVINCIBLE !', brassard: 'Brassard : protégé une fois', brassardPerdu: 'Protégé !', rattrape: 'Merci mamie !', pont: 'PETIT PONT ! +150', bonus25: '25 médailles : +1 ballon', porte: 'Hop, passage !', lance: 'BOUM !', perdu: 'Hihihi !', sonne: 'Carton rouge !', arret: 'Arrêt !', super: 'RETOURNÉ !', drapeau: 'Point de reprise' };
function evenements() {
  for (const [n, x, y, v] of S.ev) {
    if (SONS[n]) SONS[n]();
    if (FOULE[n]) reaction(...FOULE[n]);
    if (DIRE[n]) DIRE[n](n === 'ko' || n === 'but1' || n === 'fou' ? v : 0);
    if (n === 'ko') effets.push({ texte: v > 1 ? `COMBO ×${v}` : 'K.O. !', x, y: y - 40, t: 1 });
    if (n === 'combo') geste(v, x, y);
    if (n === 'pont') geste('pont');
    if (n === 'geste') { const l = CRIS[v]; if (l) effets.push({ texte: l[Math.floor(Math.random() * l.length)], x, y: y - 62, t: 0.9, s: 26, c: '#ff8a7a' }); }
    if (n === 'mat') { effets.push({ texte: '+' + v, x: x + 40, y, t: 1.4 }); }
    if (n === 'mamie') parler(REPLIQUES[v], 'mamie');
    if (n === 'but1') { bulle = { texte: v > 1 ? `BUT ! ${v} !` : 'BUT !', t: 1.6 }; parler(REPLIQUES[quiGarde()].but, 'gardien'); }
    if (n === 'arret') parler(REPLIQUES[quiGarde()].arret, 'gardien');
    if (n === 'seance') { bulle = { texte: v > 1 ? `${v} ballons = ${v} tirs au but !` : '1 ballon = 1 seul tir au but !', t: 2.6 }; parler(REPLIQUES[quiGarde()].arrivee, 'gardien', rencontre()); }
    if (n === 'demuni') bulle = { texte: 'Pas de ballon, pas de tir ! Recule en chercher.', t: 2.4 };
    if (n === 'rate') bulle = { texte: 'Raté ! Recule chercher des ballons.', t: 2.4 };
    if (TEXTES[n]) effets.push({ texte: TEXTES[n], x, y: y - 40, t: 1 });
    if (['ko', 'secret', 'caisse', 'but', 'but1', 'or', 'mat', 'ballon', 'pan', 'eclate', 'casse', 'fou'].includes(n)) for (let i = 0; i < (n === 'but' || n === 'mat' ? 90 : 12); i++) { const a = Math.random() * 6.3, v = 80 + Math.random() * (n === 'but' ? 600 : 220); effets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150, t: n === 'but' ? 2 : 0.6, coul: ['#ff4d4d', JAUNE, '#fff', '#3fa7ff', '#58d06b'][i % 5] }); }
    if (n === 'ko' || n === 'aie' || n === 'but' || n === 'eclate' || n === 'casse' || (n === 'boum' && Math.abs(x - S.c.x) < 700)) secousse = 0.18;
    if (n === 'fou') { bulle = { texte: FOUS[v], t: 2.6 }; secousse = 0.4; reaction('clameur', 0.7); }
    if (n === 'ko' || n === 'casse' || n === 'fou') gel = 0.07;   // arrêt bref : le coup se sent
    if (n === 'court') { secousse = 0.6; bulle = { texte: 'COURS, le ballon géant arrive !', t: 2.4 }; }
    if (n === 'perdu') bulle = { texte: 'Une porte farceuse ! Cherche plus haut…', t: 2.8 };
    if (n === 'lance') { secousse = 0.2; reaction('clameur', 0.35); }
    if (n === 'vide') bulle = { texte: 'Plus de ballon ! Recule en chercher.', t: 2 };
    if (n === 'reprise') bulle = { texte: 'On repart du drapeau !', t: 1.8 };
    if (n === 'aide') { bulle = { texte: 'Brassard de mamie : il te sauve une fois, même d’une chute !', t: 3.4 }; parler(REPLIQUES.aide, 'aide'); }
  }
  S.ev.length = 0;
}

// ---------- Commandes ----------
const clav = { g: false, d: false, s: false }, doigts = new Map();
let sautAppui = false, tirAppui = false, combo = null, touches = [];
// les suites de touches rapides déclenchent les gestes (G.combo) ; une suite réussie ne sert qu'une fois
function noterTouche(z) { if (etat !== 'jeu') return; touches = [...touches.slice(-2), { z, t: performance.now() }]; const q = G.combo(touches); if (q) { combo = q; touches = []; } }
const BTN = () => ({ g: { x: SL + 92, y: 622, r: 64 }, d: { x: SL + 250, y: 622, r: 64 }, saut: { x: W - SR - 92, y: 610, r: 74 }, tir: { x: W - SR - 262, y: 632, r: 66 } });
const PAUSE = () => ({ x: W - SR - 56, y: 56, r: 48 });
const versJeu = e => ({ x: (e.clientX - offX) / ech, y: (e.clientY - offY) / ech });
function zone(p) {
  const b = BTN();
  if (p.x < W * 0.45) return p.x < (b.g.x + b.d.x) / 2 ? 'g' : 'd';
  return p.x < (b.tir.x + b.saut.x) / 2 ? 'tir' : 'saut';
}
function action(p) { // écrans titre, carte, pause et fin
  if (etat === 'titre' && p && p.y < 262 && classement().length) { etat = 'scores'; Compte.relancer(); }
  else if (etat === 'scores') etat = 'titre';
  else if (etat === 'titre' && p && p.y > 642 && suite) reprendre();
  else if (etat === 'titre') { if (!reglesVues()) { ouvrirRegles(true); return true; } SONS.toc(); aller('niveaux'); }
  else if (etat === 'anniv') souffler(p);
  else if (['niveaux', 'gain', 'pochette', 'album', 'gestes'].includes(etat)) toucherEcran(p);
  else if (etat === 'recit') tournerPage(p);
  else if (etat === 'carte') return true;
  else if (etat === 'pause') { if (!p) etat = 'jeu'; }   // au doigt, seuls les boutons agissent
  else if (etat === 'fete') { if (carteT < -2) etat = 'scores'; }
  else if (S.fini && S.finT > 1.5) {
    bilan.secrets += S.secrets.size; bilan.buts += S.gardien.buts;
    // gardé avant l'écran des étoiles : fermer le jeu à ce moment-là ne perd rien
    const n = S.n + 1, garde = { score: S.score, pieces: S.pieces, tenus: S.c.tenus, diff: S.diff, dur: S.dur + (S.morts ? 0 : 0.02) }; if (!S.N.dernier) garderSuite({ n, id: NIVEAUX[n].id, garde, heros, partie, bilan: { ...bilan } });
    gagnerNiveau(() => { if (n === NIVEAUX.length) { garderSuite(null); dialogue = []; bulle = null; raconter('fin', () => { etat = 'fete'; carteT = 0; }); } else lancer(n, garde); });
  } else return false;
  return true;
}
document.addEventListener('pointerdown', e => {
  e.preventDefault(); audio(); const p = versJeu(e), u = PAUSE(); if (etat === 'tirs') { doigtBas(p, e); return; }
  if (action(p)) return;
  if (Math.hypot(p.x - u.x, p.y - u.y) < u.r + 8) { etat = 'pause'; toutLacher(); return; }
  const z = zone(p); doigts.set(e.pointerId, z); noterTouche(z);
  // mémorisé tout de suite : un toucher très bref compte quand même
  if (z === 'saut') sautAppui = true; if (z === 'tir') tirAppui = true;
});
document.addEventListener('pointermove', e => {
  if (etat === 'tirs') { doigtBouge(e); return; }
  const a = doigts.get(e.pointerId); if (a !== 'g' && a !== 'd') return;
  const z = zone(versJeu(e)); if ((z === 'g' || z === 'd') && z !== a) { doigts.set(e.pointerId, z); noterTouche(z); }
});
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { doigts.delete(e.pointerId); if (etat === 'tirs') doigtHaut(e, n === 'pointercancel'); });
for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('touchend', audio);
function toutLacher() { doigts.clear(); clav.g = clav.d = clav.s = false; sautAppui = tirAppui = false; combo = null; touches = []; }
addEventListener('blur', toutLacher);
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume().catch(() => {}); if (document.hidden) { toutLacher(); if (etat === 'jeu') etat = 'pause'; } });
const TOUCHES = { ArrowLeft: 'g', ArrowRight: 'd', ArrowUp: 's', ' ': 's' };
addEventListener('keydown', e => {
  if (panneauOuvert()) { if (e.key === 'Escape') { panneauOuvert().classList.remove('ouvert'); puisJouer = false; } return; }
  if (e.key === 'm' || e.key === 'M') { audio(); reglerSon(); return; }
  if (etat === 'tirs') { if (e.key === 'Escape') demanderSortie(); return; }
  audio(); const k = TOUCHES[e.key], tir = e.key === 'x' || e.key === 'X';
  if (!k && !tir && !'pPrR'.includes(e.key)) return;
  e.preventDefault(); if (e.repeat) return;
  if (etat === 'titre' && (k === 'g' || k === 'd')) return;
  if ('rR'.includes(e.key)) { if (etat === 'jeu' || etat === 'pause') recommencer(); return; }
  if ('pP'.includes(e.key)) { if (etat === 'jeu' || etat === 'pause') etat = etat === 'jeu' ? 'pause' : 'jeu'; return; }
  if (action()) return;
  if (tir) { tirAppui = true; noterTouche('tir'); } else { clav[k] = true; noterTouche(k === 's' ? 'saut' : k); if (k === 's') sautAppui = true; }
});
addEventListener('keyup', e => { const k = TOUCHES[e.key]; if (k) clav[k] = false; });
function commandes() {
  const v = [...doigts.values()], k = { g: clav.g || v.includes('g'), d: clav.d || v.includes('d'), s: clav.s || v.includes('saut'), sautAppui, tirAppui, combo };
  sautAppui = tirAppui = false; combo = null; return k;
}

// ---------- Dessin ----------
function ballon(x, y, r, rot = 0, coul = peau()) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = coul; ctx.strokeStyle = ENCRE; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ENCRE; ctx.beginPath(); for (let i = 0; i < 5; i++) ctx.lineTo(Math.sin(i * 1.2566) * r * 0.42, -Math.cos(i * 1.2566) * r * 0.42); ctx.fill();
  ctx.lineWidth = 2.5; for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.beginPath(); ctx.moveTo(Math.sin(a) * r * 0.4, -Math.cos(a) * r * 0.4); ctx.lineTo(Math.sin(a) * r * 0.9, -Math.cos(a) * r * 0.9); ctx.stroke(); }
  ctx.restore();
}
function texte(t, x, y, s, coul = IVOIRE, al = 'center', max = 0) {
  if (max) { ctx.font = `900 ${s}px system-ui,-apple-system,sans-serif`; s *= Math.min(1, max / ctx.measureText(t).width); }   // un nom long rétrécit
  ctx.font = `900 ${s}px system-ui,-apple-system,sans-serif`; ctx.textAlign = al; ctx.lineJoin = 'round'; ctx.lineWidth = s * 0.24; ctx.strokeStyle = ENCRE; ctx.strokeText(t, x, y); ctx.fillStyle = coul; ctx.fillText(t, x, y);
}
function fond(nom = S.zone ? S.N.decor === 'ciel' ? 'dore' : 'vestiaires' : S.N.decor, o = (S.camX - (S.zone ? G.CAVE * TILE : 0)) * 0.35) {
  const F = IMG[nom] || peindre(nom); if (!F.complete || !F.naturalWidth) { ctx.fillStyle = '#4aa3e6'; ctx.fillRect(0, 0, W, H); return; }
  const p = F.naturalWidth;   // une copie sur deux en miroir : le raccord est toujours exact
  for (let k = Math.floor(o / p); k * p - o < W; k++) { ctx.save(); ctx.translate(Math.round(k * p - o), 0); if (k % 2) { ctx.translate(p, 0); ctx.scale(-1, 1); } ctx.drawImage(F, 0, 0, p, H); ctx.restore(); }
  if (etat !== 'titre' && ['stade', 'barcelone', 'madrid', 'lisbonne', 'carnaval'].includes(nom)) { const h = heros === 'come' ? 'CÔME' : 'CHARLIE'; for (let k = Math.floor(o / p); k * p - o < W; k++) for (const [d, t] of [[330, `ALLEZ ${h} !`], [1690, `${h} N° ${heros === 'come' ? 10 : 7}`]]) { const x = k * p - o + (k % 2 ? p - d : d); if (x > -300 && x < W + 300) banderole(x, 322, t); } }
}
const ATLAS = { [T.SOL]: 1, [T.TERRE]: 2, [T.BRIQUE]: 3, [T.VIDEE]: 5 };
const SOLS = { parvis: 0, vestiaires: 2, hante: 2, carnaval: 0 };
function decor() {
  const c0 = Math.floor(S.camX / TILE), dedans = G.lire(S, Math.floor(S.c.x / TILE), Math.floor((S.c.y - 60) / TILE)) === T.FAUX; ctx.imageSmoothingEnabled = false;
  // le vide doit se voir ; bus et bateaux passent devant lui et derrière le sol
  const creux = { route: ['#4b5160', '#434957', '#3a404d'], eau: ['#2f8fd0', '#2277b5', '#185f97'] }[S.N.vide] || ['#26315f', '#182048', '#0d1230'];
  for (let c = c0; c <= Math.min(COLS - 1, c0 + W / TILE + 1); c++) for (let r = SOL; r < ROWS; r++) if (S.N.vide !== 'ciel' && !G.lire(S, c, r)) {
    const x = c * TILE, y = r * TILE; ctx.fillStyle = creux[r - SOL]; ctx.fillRect(x, y, TILE + 1, TILE + 1);
    if (S.N.vide === 'route' && r === 11) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 12, y + 30, 38, 7); }
    if (S.N.vide === 'eau') { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 32 + Math.sin(S.t * 2 + r) * 12, y + 22, 13, 0.4, 2.7); ctx.stroke(); }
  }
  S.mobiles.forEach(mobile); ctx.lineCap = 'butt';
  for (let c = c0; c <= c0 + W / TILE + 1; c++) for (let r = 0; r < ROWS; r++) {
    const v = G.lire(S, c, r), x = c * TILE, y = r * TILE; if (c >= COLS) continue;
    if (!v) continue;
    const base = SOLS[S.zone && S.N.decor !== 'ciel' ? 'vestiaires' : S.N.decor];
    if (v === T.CAISSE) { ctx.drawImage(IMG.tuiles2, 64, 0, 16, 16, x, y, TILE, TILE); continue; }
    if (base !== undefined && (v === T.SOL || v === T.TERRE)) { ctx.drawImage(IMG.tuiles2, (base + (v === T.TERRE ? 1 : 0)) * 16, 0, 16, 16, x, y, TILE, TILE); continue; }
    if (v === T.FAUX) { ctx.globalAlpha = dedans ? 0.25 : 1; ctx.drawImage(IMG.tuiles, ATLAS[T.BRIQUE] * 16, 0, 16, 16, x, y, TILE, TILE); ctx.globalAlpha = 1; }
    else if (v in ATLAS) ctx.drawImage(IMG.tuiles, ATLAS[v] * 16, 0, 16, 16, x, y, TILE, TILE);
    else if (v === T.SECRET) { const a = Math.max(0, Math.sin(S.t * 2.2 + c)) ** 6; if (a > 0.02) { ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? 4 : 15; ctx.lineTo(x + 32 + Math.sin(i * 0.785) * q, y + 32 - Math.cos(i * 0.785) * q); } ctx.fill(); ctx.globalAlpha = 1; } }
    else if (v === T.PLOT) { ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x + 10, y + 56); ctx.lineTo(x + 25, y + 4); ctx.lineTo(x + 39, y + 4); ctx.lineTo(x + 54, y + 56); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 18, y + 38); ctx.lineTo(x + 22, y + 22); ctx.lineTo(x + 42, y + 22); ctx.lineTo(x + 46, y + 38); ctx.fill(); ctx.fillStyle = '#e85d00'; ctx.fillRect(x + 3, y + 53, 58, 10); ctx.strokeRect(x + 3, y + 53, 58, 10); }
    else if (v === T.HAIE) { ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.fillStyle = '#d9dee5'; for (const q of [8, 48]) { ctx.fillRect(x + q, y + 14, 8, 50); ctx.strokeRect(x + q, y + 14, 8, 50); } for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e8352f'; ctx.fillRect(x + i * 16, y + 3, 16, 20); } ctx.strokeRect(x, y + 3, 64, 20); }
  }
  for (const [a, b] of S.N.glisse || []) { const x = a * TILE, l = (b - a + 1) * TILE; for (let q = x; q < x + l; q += 32) if (G.solide(S, Math.floor(q / TILE), SOL)) { ctx.fillStyle = 'rgba(150,225,255,.6)'; ctx.fillRect(q, SOL * TILE, 32, 9); ctx.fillStyle = 'rgba(255,255,255,.85)'; if ((q / 32 + Math.floor(S.t * 3)) % 4 < 1) ctx.fillRect(q + 6, SOL * TILE + 2, 18, 3); } }
  ctx.imageSmoothingEnabled = true; if (S.zone) return;
  for (const [a, b, v] of S.N.tapis || []) for (let c = a; c <= b; c++) if (G.solide(S, c, SOL)) { const x = c * TILE, y = SOL * TILE; ctx.fillStyle = '#343a48'; ctx.fillRect(x, y, TILE + 1, 24); ctx.fillStyle = JAUNE; const d = ((S.t * v) % 32 + 32) % 32, s = Math.sign(v) * 7; ctx.save(); ctx.beginPath(); ctx.rect(x, y, TILE, 24); ctx.clip(); for (let q = x - 32 + d; q < x + 96; q += 32) { ctx.beginPath(); ctx.moveTo(q - s, y + 4); ctx.lineTo(q + s, y + 12); ctx.lineTo(q - s, y + 20); ctx.lineTo(q - s - 6 * Math.sign(s), y + 20); ctx.lineTo(q + s - 6 * Math.sign(s), y + 12); ctx.lineTo(q - s - 6 * Math.sign(s), y + 4); ctx.fill(); } ctx.restore(); }
  for (const [a, b] of S.N.caches || []) { const x = (a - 1) * TILE, y = 8 * TILE, l = (b - a + 3) * TILE; ctx.fillStyle = 'rgba(29,16,38,.62)'; ctx.fillRect(x, y, l, TILE); ctx.fillStyle = JAUNE; for (const q of [x + 4, x + l - 10]) ctx.fillRect(q, y + 4, 6, 60); }
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 5;
  for (const [a, b, e] of S.N.courants || []) for (let i = 0; i < (b - a) * 2; i++) { const x = a * TILE + 20 + i * 32, y = 740 - ((S.t * 330 + i * 197) % (740 - e * TILE)); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 9, y + 22, x, y + 46); ctx.stroke(); }
  for (const [a, b, v] of S.N.vent || []) for (let i = 0; i < b - a; i++) { const l = (b - a) * TILE, x = a * TILE + (S.t * v * 2.2 + i * 211) % l, y = 210 + (i * 83) % 330; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 58, y); ctx.stroke(); }
  ctx.lineCap = 'butt'; S.portes.forEach(porte);
}
function porte(p) {
  const c = S.c, d = Math.hypot(p.x - c.x, p.y - c.y); if (Math.abs(p.x - S.camX - W / 2) > W) return;
  if (p.cache) { if (d > 330) { const a = Math.max(0, Math.sin(S.t * 2.2)) ** 6; ctx.globalAlpha = a; etoile(p.x, p.y - 70, 17, '#e3c8ff'); ctx.globalAlpha = 1; return; } ctx.globalAlpha = Math.min(1, (330 - d) / 130); }   // la porte cachée n'apparaît que de près
  ctx.save(); ctx.translate(p.x, p.y); boite(-46, -138, 92, 138, 14, '#fff', 5); boite(-36, -128, 72, 128, 10, p.coul, 4);
  ctx.beginPath(); ctx.rect(-34, -126, 68, 124); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.32 - S.t * 3; ctx.lineTo(Math.cos(a) * i * 1.1, -64 + Math.sin(a) * i * 1.1); } ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
}
function lanceur(q) {
  const dedans = S.c.canon === q, a = q.ang * Math.PI / 180, e = q.feu > 0 ? 1.18 : dedans ? 1 + Math.sin(S.t * 16) * 0.03 : 1, bas = SOL * TILE;
  if (bas - q.y > 90) { ctx.strokeStyle = 'rgba(29,16,38,.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(q.x, 0); ctx.lineTo(q.x, q.y); ctx.stroke(); }
  else { ctx.fillStyle = '#8a4b22'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(q.x - 46, bas); ctx.lineTo(q.x, q.y); ctx.lineTo(q.x + 46, bas); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.PI / 2 - a);
  if (dedans) poseHeros('victoire', 0, 32, 0.5, false);
  ctx.scale(e, 2 - e); ctx.fillStyle = '#d9202a'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-36, -44); ctx.lineTo(36, -44); ctx.lineTo(46, 30); ctx.arc(0, 30, 46, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); boite(-44, -58, 88, 20, 8, JAUNE, 5); etoile(0, 14, 25, '#fff'); ctx.restore();
  if (dedans) { texte('SAUTE !', q.x, q.y - 150 + Math.sin(S.t * 9) * 5, 34, JAUNE); ctx.fillStyle = '#fff'; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.arc(q.x + Math.cos(a) * (70 + i * 26), q.y - Math.sin(a) * (70 + i * 26), 6 - i * 0.6, 0, 7); ctx.fill(); } }
}
function boite(x, y, w, h, r, coul, e = 4) { ctx.fillStyle = coul; ctx.strokeStyle = ENCRE; ctx.lineWidth = e; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke(); }
function mobile(m) {
  if (Math.abs(m.x - S.camX - W / 2) > W) return; const g = m.x - m.w / 2, y = m.y;
  if (m.type === 'bus') {
    const coul = ['#1f5fd6', '#e8352f', '#23a455'][m.i % 3], av = Math.sign(m.v);
    boite(g, y, m.w, 128, 16, coul, 5); boite(g + 14, y + 22, m.w - 28, 46, 8, '#bfe9ff'); ctx.fillStyle = '#fff'; ctx.fillRect(g + 4, y + 80, m.w - 8, 12);
    for (let i = 0; i < Math.floor((m.w - 60) / 50); i++) { const x = g + 42 + i * 50, h = Math.abs(Math.sin(S.t * 7 + i * 1.7 + m.i)) * 6; ctx.fillStyle = ['#f2c39b', '#8d5a3a', '#e0a878'][i % 3]; ctx.beginPath(); ctx.arc(x, y + 52 - h, 12, 0, 7); ctx.fill(); ctx.fillStyle = JAUNE; ctx.fillRect(x - 13, y + 60 - h, 26, 8); }
    ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.arc(m.x + av * (m.w / 2 - 10), y + 102, 8, 0, 7); ctx.fill();
    for (const x of [g + 52, g + m.w - 52]) { ctx.fillStyle = ENCRE; ctx.beginPath(); ctx.arc(x, y + 128, 25, 0, 7); ctx.fill(); ctx.fillStyle = '#cfd6de'; ctx.beginPath(); ctx.arc(x, y + 128, 11, 0, 7); ctx.fill(); }
  } else if (m.type === 'nacelle') {
    ctx.strokeStyle = 'rgba(29,16,38,.75)'; ctx.lineWidth = 5; ctx.beginPath(); if (m.ay) for (const x of [g + 12, g + m.w - 12]) { ctx.moveTo(x, 0); ctx.lineTo(x, y); } else { ctx.moveTo(m.x0 - m.ax, y + 34); ctx.lineTo(m.x0 + m.ax, y + 34); } ctx.stroke();
    boite(g, y, m.w, 24, 6, JAUNE); ctx.fillStyle = ENCRE; for (let x = g + 12; x < g + m.w - 20; x += 32) { ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x + 12, y + 3); ctx.lineTo(x + 24, y + 3); ctx.lineTo(x + 12, y + 22); ctx.fill(); }
  } else if (m.type === 'nuage') {
    const e = Math.max(0, m.creux || 0) * 50; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5b8fc4'; ctx.lineWidth = 8; const bulles = [[-0.36, 26, 26], [-0.14, 16, 34], [0.14, 18, 33], [0.37, 27, 25]];
    for (const trait of [1, 0]) for (const [d, h, q] of bulles) { ctx.beginPath(); ctx.ellipse(m.x + d * m.w, y + h + e, q + e * 0.4, q - e * 0.4, 0, 0, 7); trait ? ctx.stroke() : ctx.fill(); }
    ctx.fillStyle = ENCRE; for (const d of [-13, 9]) ctx.fillRect(m.x + d, y + 14 + e, 5, e > 2 ? 3 : 10); ctx.strokeStyle = ENCRE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.x, y + 26 + e, 7, 0.2, 2.9); ctx.stroke();
  } else if (m.type === 'bateau') {
    const t = Math.sin(S.t * 2 + m.x0) * 2; ctx.fillStyle = '#c8452f'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(g - 14, y + 12); ctx.lineTo(g + m.w + 14, y + 12); ctx.lineTo(g + m.w - 22, y + 76 + t); ctx.lineTo(g + 22, y + 76 + t); ctx.closePath(); ctx.fill(); ctx.stroke(); boite(g, y, m.w, 18, 6, '#e8b46a'); ctx.fillStyle = JAUNE; ctx.fillRect(g + 16, y + 36, m.w - 32, 9);
  } else {
    const q = m.tt > 0 && m.tt < 0.65 ? Math.sin(m.tt * 90) * 4 : 0; boite(g + q, y, m.w, 22, 5, '#b9763b'); ctx.fillStyle = ENCRE; for (const d of [0.32, 0.66]) ctx.fillRect(g + q + m.w * d, y + 2, 4, 18);
    ctx.fillStyle = m.tt ? '#ff5a4d' : '#fff'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const x = g + q + 8 + i * (m.w - 16) / 4, l = (m.w - 16) / 4; ctx.beginPath(); ctx.moveTo(x, y + 23); ctx.lineTo(x + l, y + 23); ctx.lineTo(x + l / 2, y + 45); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
}
function piege(p) {
  if (S.zone || Math.abs(p.x - S.camX - W / 2) > W) return; const y0 = SOL * TILE;
  if (p.type === 'jet') {
    if (p.on) for (let i = 0; i < 15; i++) { const u = (i / 15 + S.t * 1.9) % 1; ctx.globalAlpha = 0.85 * (1 - u * 0.55); ctx.fillStyle = ['#ff3b30', '#ff7a1a', '#ffd21a'][i % 3]; ctx.beginPath(); ctx.arc(p.x + Math.sin(i * 2.4 + S.t * 6) * (6 + u * 16), y0 - 22 - u * 268, 14 + u * 16, 0, 7); ctx.fill(); }
    else if (p.alerte) for (let i = 0; i < 4; i++) { ctx.fillStyle = JAUNE; ctx.fillRect(p.x + Math.sin(S.t * 40 + i * 2) * 14, y0 - 34 - i * 11, 6, 6); }
    ctx.globalAlpha = 1; boite(p.x - 17, y0 - 26, 34, 26, 5, '#d9202a');
  } else if (p.type === 'mur') {
    ombre(p.x, y0 + 3); for (const [i, d] of [-42, 0, 42].entries()) { const x = p.x + d; boite(x - 18, p.y - 74, 36, 60, 9, ['#1f5fd6', '#f2b91a', '#1f5fd6'][i]); boite(x - 15, p.y - 16, 12, 16, 3, ENCRE, 1); boite(x + 3, p.y - 16, 12, 16, 3, ENCRE, 1); ctx.fillStyle = '#f2c39b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, p.y - 88, 17, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = ENCRE; ctx.fillRect(x - 8, p.y - 92, 5, 6); ctx.fillRect(x + 3, p.y - 92, 5, 6); boite(x - 9, p.y - 48, 18, 15, 5, '#f2c39b', 3); }
  } else if (p.type === 'canon') {
    const r = p.recul > 0 ? -p.dir * 12 : 0; boite(p.x - 30 + r, p.y - 30, 60, 62, 10, '#3b4252', 5); boite(p.x + (p.dir > 0 ? 18 : -60) + r, p.y - 24, 42, 48, 8, '#5b6478', 5); ctx.fillStyle = ENCRE; ctx.beginPath(); ctx.ellipse(p.x + p.dir * 58 + r, p.y, 8, 20, 0, 0, 7); ctx.fill(); ballon(p.x - p.dir * 4 + r, p.y, 15);
  } else if (p.type === 'barre') { ctx.strokeStyle = ENCRE; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.ang) * p.n * 37, p.y + Math.sin(p.ang) * p.n * 37); ctx.stroke(); for (let i = 1; i <= p.n; i++) ballon(p.x + Math.cos(p.ang) * i * 37, p.y + Math.sin(p.ang) * i * 37, 17, S.t * 4, '#ff7a4d'); }
  else {
    const y = p.y, t = p.etat === 1 && p.t > 0 ? Math.sin(S.t * 90) * 5 : 0; ctx.strokeStyle = 'rgba(29,16,38,.7)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, y - 112); ctx.stroke(); ctx.fillStyle = 'rgba(20,10,30,.28)'; ctx.beginPath(); ctx.ellipse(p.x, y0 + 2, 56, 8, 0, 0, 7); ctx.fill();
    for (const [i, d] of [-36, -12, 12, 36].entries()) boite(p.x + d - 13 + t, y - 52, 26, i % 3 ? 52 : 44, 11, '#2fbf4f'); boite(p.x - 66 + t, y - 84, 30, 44, 13, '#2fbf4f'); boite(p.x - 50 + t, y - 104, 100, 62, 18, '#2fbf4f', 5); boite(p.x - 34 + t, y - 120, 68, 24, 8, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 30 + t, y - 82, 60, 9);
  }
}
function etoile(x, y, r, coul) { ctx.fillStyle = coul; ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.sin(i * 0.628) * q, y - Math.cos(i * 0.628) * q); } ctx.closePath(); ctx.fill(); }
function surprises() {
  ctx.strokeStyle = ENCRE;
  for (const p of S.medailles) if (!p.pris && Math.abs(p.x - S.camX - W / 2) < W) {
    const l = Math.abs(Math.cos(S.t * 3.5 + p.x * 0.01)) * 15 + 3; ctx.lineWidth = 3.5; ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.ellipse(p.x, p.y, l, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (l > 11) etoile(p.x, p.y, 9, '#fff3b0');
  }
  for (const r of S.ressorts) { const y = SOL * TILE, e = r.t > 0.3 ? 8 : 26; ctx.lineWidth = 4; ctx.fillStyle = '#2358e0'; ctx.beginPath(); ctx.moveTo(r.x - 26, y); ctx.lineTo(r.x - 18, y - e); ctx.moveTo(r.x + 26, y); ctx.lineTo(r.x + 18, y - e); ctx.stroke(); ctx.beginPath(); ctx.roundRect(r.x - 34, y - e - 10, 68, 13, 6); ctx.fill(); ctx.stroke(); }
  for (const b of S.bonus) {
    if (b.type === 'or') { ctx.globalAlpha = 0.45; etoile(b.x, b.y, 38 + Math.sin(S.t * 8) * 5, '#fff3b0'); ctx.globalAlpha = 1; ballon(b.x, b.y, 21, S.t * 2, JAUNE); }
    else { ctx.lineWidth = 4; ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.roundRect(b.x - 24, b.y - 15, 48, 30, 7); ctx.fill(); ctx.stroke(); texte('C', b.x, b.y + 9, 24, '#fff'); }
  }
  for (const o of S.ondes) if (o.sol) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.globalAlpha = Math.min(1, o.vie * 2); ctx.beginPath(); ctx.arc(o.x, o.y + 6, 34, -2.6, -0.5); ctx.stroke(); ctx.globalAlpha = 1; } else { ctx.save(); ctx.translate(o.x, o.y - 30); ctx.rotate(S.t * 11 * Math.sign(o.vx)); ctx.lineWidth = 4; ctx.strokeStyle = ENCRE; ctx.fillStyle = '#ee1c25'; ctx.beginPath(); ctx.roundRect(-15, -21, 30, 42, 5); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (S.zone) { const x = (G.SORTIE + 1.4) * TILE, y = SOL * TILE; ctx.lineWidth = 5; ctx.strokeStyle = ENCRE; ctx.fillStyle = '#35c04f'; ctx.fillRect(x - 52, y - 170, 104, 170); ctx.strokeRect(x - 52, y - 170, 104, 170); texte('SORTIE', x, y - 186, 26); }
}
function famille() {
  const y = SOL * TILE + 3, a = S.mamie;
  if (S.aide) pose('autres', S.aide.t > 3.6 ? 'mamie_court1' : 'mamie_meche', S.aide.x, y, 0.5, true);
  else if (!S.zone) { const g = { eau: 'mamie_eau', meche: 'mamie_meche', bisou: 'mamie_bisou' }[a.geste], n = a.t > 0 ? g : ['mamie_bras', 'mamie_bravo', 'mamie_crie', 'mamie_bravo'][Math.floor(S.t * 2.5) % 4]; pose('autres', n, a.x, y - (a.t <= 0 && n === 'mamie_bras' ? 8 : 0), 0.5, a.t > 0 && S.c.x < a.x); }
  if (!S.N.but || S.zone) return;
  const g = S.gardien, n = S.fini || g.battu > 0 ? 'battu' : g.y < SOL * TILE ? 'saut' : g.joie > 0 ? 'content' : ['pret', 'gauche', 'pret', 'droite'][Math.floor(S.t * 4) % 4];
  ombre(g.x, y); pose('autres', quiGarde() + '_' + n, g.x, g.y + 3, quiGarde() === 'maman' ? 0.56 : 0.5);
}
function ombre(x, y) { ctx.fillStyle = 'rgba(20,10,30,.25)'; ctx.beginPath(); ctx.ellipse(x, y - 1, 40, 7, 0, 0, 7); ctx.fill(); }
function objets() {
  for (const f of S.filets) {
    const y = SOL * TILE; ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.fillStyle = JAUNE;
    ctx.beginPath(); ctx.moveTo(f.x - 24, y); ctx.lineTo(f.x - 12, y - 52); ctx.lineTo(f.x + 12, y - 52); ctx.lineTo(f.x + 24, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (f.pret) ballon(f.x, f.y + Math.sin(S.t * 4 + f.x) * 4, 19); else { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(f.x, f.y, 18, -1.57, -1.57 + 6.28 * (1 - f.t / 5)); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  for (const d of S.drapeaux) { const y = SOL * TILE; ctx.fillStyle = '#fff'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 3; ctx.fillRect(d.x - 4, y - 140, 8, 140); ctx.strokeRect(d.x - 4, y - 140, 8, 140); ctx.fillStyle = d.pris ? '#35c04f' : '#e8352f'; ctx.beginPath(); ctx.moveTo(d.x + 4, y - 138); ctx.lineTo(d.x + 60 + Math.sin(S.t * 6) * 5, y - 115); ctx.lineTo(d.x + 4, y - 92); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (S.N.mat) { const x = S.N.mat * TILE + 26, y = SOL * TILE; ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, y - 470, 12, 470); ctx.strokeRect(x - 6, y - 470, 12, 470); ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.arc(x, y - 482, 17, 0, 7); ctx.fill(); ctx.stroke(); const d = S.fini ? Math.min(1, S.finT) * 330 : 0, f = Math.sin(S.t * 5) * 7; ctx.fillStyle = S.fini ? '#35c04f' : '#e8352f'; ctx.beginPath(); ctx.moveTo(x - 6, y - 455 + d); ctx.lineTo(x - 116, y - 415 + d + f); ctx.lineTo(x - 6, y - 370 + d); ctx.closePath(); ctx.fill(); ctx.stroke(); ballon(x - 38, y - 414 + d, 15); return; }
  const y = SOL * TILE, x = S.N.butX; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= 12; i++) { ctx.moveTo(x + i * 20, y - 190); ctx.lineTo(x + i * 20, y); } for (let i = 0; i <= 9; i++) { ctx.moveTo(x, y - i * 21); ctx.lineTo(x + 245, y - i * 21); } ctx.stroke();
  for (const [e, q] of [[ENCRE, 18], ['#fff', 11]]) { ctx.strokeStyle = e; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 192); ctx.lineTo(x + 247, y - 192); ctx.stroke(); }
}
function creature(m) {   // fantôme en maillot, pigeon supporter
  const g = m.type === 'fantome', v = Math.sin(m.t * (g ? 4 : 16)); ctx.save();
  if (m.mort) { ctx.translate(m.x, m.y - 50 - m.t * 220); ctx.rotate(m.t * 9); ctx.globalAlpha = Math.max(0, 1 - m.t / 0.7); ctx.translate(0, 50); } else ctx.translate(m.x, m.y + (g ? v * 5 : 0));
  ctx.scale(m.dir, 1); ctx.strokeStyle = ENCRE; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  if (g) {
    if (m.timide) ctx.globalAlpha *= 0.5; ctx.fillStyle = '#f4f7ff'; ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(-34, -62); ctx.arc(0, -62, 34, Math.PI, 0); ctx.lineTo(34, -6); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(34 - i * 17 - 8, 10 + v * 4 * (i % 2 ? 1 : -1), 34 - (i + 1) * 17, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7b4dd6'; ctx.fillRect(-31, -42, 62, 26); ctx.fillStyle = '#fff'; ctx.font = '900 22px system-ui'; ctx.textAlign = 'center'; ctx.save(); ctx.scale(m.dir, 1); ctx.fillText('0', 0, -21); ctx.restore();
    if (m.timide) { ctx.fillStyle = '#fff'; for (const x of [-9, 17]) { ctx.beginPath(); ctx.arc(x, -64, 11, 0, 7); ctx.fill(); ctx.stroke(); } }   // il se cache les yeux
    else { ctx.fillStyle = ENCRE; for (const x of [-3, 17]) { ctx.beginPath(); ctx.ellipse(x, -70, 5, 9, 0, 0, 7); ctx.fill(); } ctx.fillStyle = '#d9202a'; ctx.beginPath(); ctx.ellipse(8, -51, 11, m.charge ? 9 : 4, 0, 0, 7); ctx.fill(); }
  } else {
    ctx.fillStyle = '#8f9bb3'; ctx.beginPath(); ctx.ellipse(0, -22, 34, 20, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(29, -40, 15, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.moveTo(42, -44); ctx.lineTo(57, -38); ctx.lineTo(42, -33); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9202a'; ctx.fillRect(13, -31, 24, 9); ctx.fillRect(9, -29, 9, 24); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(33, -43, 5, 0, 7); ctx.fill(); ctx.fillStyle = ENCRE; ctx.beginPath(); ctx.arc(35, -43, 2.5, 0, 7); ctx.fill(); ctx.fillStyle = '#c3cbdb'; ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(12, -26); ctx.lineTo(-12, -26 - v * 36); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore(); if (!m.mort && m.charge) texte('!', m.x, m.y - 118, 40, '#ff5a4d');
}
function mechant(m) {
  if (m.mort && m.t > 0.7) return;
  if (m.type === 'fantome' || m.type === 'pigeon') return creature(m);
  const k = m.type === 'costaud' ? 0.6 : 0.49, course = m.charge && m.type !== 'arbitre';
  const n = m.type === 'arbitre' ? (m.charge || m.att > 1.9 ? 'face' : 'debout') : course ? ['course1', 'course2'][Math.floor(m.t * 9) % 2] : ['marche1', 'marche2'][Math.floor(m.t * 5) % 2];
  if (!m.mort) ombre(m.x, m.y + 3);
  ctx.save(); if (m.mort) { ctx.translate(m.x + m.t * 160 * -m.dir, m.y - 60 - m.t * 420 + m.t * m.t * 700); ctx.rotate(m.t * 9); ctx.globalAlpha = 1 - m.t / 0.7; pose('autres', m.qui + '_' + n, 0, 60, k, m.dir < 0); }
  else { const tacle = m.ph === 'fonce' && ['jim', 'michael', 'simon', 'wick'].includes(m.qui); if (tacle) { ctx.translate(m.x, m.y); ctx.rotate(-m.dir * 0.75); ctx.translate(-m.x, -m.y); } else if (m.ph === 'elan') ctx.translate(Math.sin(m.t * 50) * 3, 0); if (m.choc > 0 && Math.floor(m.choc * 20) % 2) ctx.globalAlpha = 0.35; pose('autres', m.qui + '_' + n, m.x + (m.choc > 0 ? Math.sin(m.choc * 60) * 5 : 0), m.y + 3, k, n !== 'face' && m.dir < 0); }
  ctx.restore();
  if (!m.mort && (m.sonne > 0 || m.ph === 'souffle')) for (let i = 0; i < 3; i++) etoile(m.x + Math.cos(m.t * 6 + i * 2.1) * 34, m.y - m.h - 26 + Math.sin(m.t * 6 + i * 2.1) * 9, 11, JAUNE);
  if (!m.mort && course) texte('!', m.x, m.y - (m.type === 'costaud' ? 195 : 165), 40, '#ff5a4d');
}
const PERIODE = 0.72;
function posCome() {
  if (S.c.geste === 'roulette') return ['face', 'gauche', 'dos', 'gauche'][Math.floor(S.t * 16) % 4];
  if (S.c.geste === 'retourne') return S.c.gesteT > 0.25 ? 'retourne1' : 'retourne2';
  const c = S.c, ph = (S.t / PERIODE) % 1, cote = Math.floor(S.t / PERIODE) % 2;
  if (S.fini) return S.N.mat ? (c.sol ? 'victoire' : 'descend') : S.finT < 1 ? 'glissade' : 'victoire';
  if (c.geste) return c.geste;
  if (!c.sol) return c.vy < -250 ? 'monte' : c.vy < 250 ? 'sommet' : 'descend';
  const contact = c.tenus && (ph < 0.16 || ph > 0.88);
  if (Math.abs(c.vx) < 25) return !c.tenus ? 'debout' : contact ? (cote ? 'jongleG' : 'jongleD') : 'debout';
  if (contact) return cote ? 'jongleG' : 'jongleD';
  return ['course1', 'marche2', 'course2', 'marche2'][Math.floor(c.dist / 42) % 4];
}
function come() {
  const c = S.c; if (!POSES || c.canon || (c.invuln > 0 && Math.floor(S.t * 14) % 2 && c.geste !== 'assis' && c.geste !== 'roulette')) return;
  const p = posCome();
  ctx.fillStyle = 'rgba(20,10,30,.22)'; if (c.sol) { ctx.beginPath(); ctx.ellipse(c.x, c.y + 2, 38, 7, 0, 0, 7); ctx.fill(); }
  if (c.or > 0 && (c.or > 2 || Math.floor(c.or * 8) % 2)) { ctx.globalAlpha = 0.5; etoile(c.x, c.y - 62, 92 + Math.sin(S.t * 12) * 8, JAUNE); ctx.globalAlpha = 1; }
  if (c.brassard) { ctx.strokeStyle = JAUNE; ctx.lineWidth = 5; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(c.x, c.y - 60, 56, 74, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  // Côme s'étire en sautant et s'écrase un peu en retombant
  if (c.sol && enLair) tasse = 1; enLair = !c.sol; tasse = Math.max(0, tasse - 0.09);
  const et = c.sol ? -0.16 * tasse : Math.min(0.1, Math.abs(c.vy) / 9000), gr = S.fou && S.fou.type === 'geant' ? 1.7 : c.h < 100 ? 0.44 : 1;
  if (S.fou && S.fou.type === 'ailes') { const b = Math.sin(S.t * (c.vy < -200 ? 26 : 8)) * 24; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5b8fc4'; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(c.x + s * 12, c.y - 70); ctx.quadraticCurveTo(c.x + s * 60, c.y - 130 - b, c.x + s * 96, c.y - 92 - b); ctx.quadraticCurveTo(c.x + s * 70, c.y - 62, c.x + s * 12, c.y - 52); ctx.fill(); ctx.stroke(); } }
  if (S.fou && S.fou.type === 'turbo') for (let i = 3; i > 0; i--) { ctx.globalAlpha = 0.16 * (4 - i); pose(heros, p, c.x - c.dir * i * 34, c.y + 3, 0.5, c.dir < 0); ctx.globalAlpha = 1; }
  ctx.save(); ctx.translate(c.x, c.y + 3); ctx.scale(gr * (1 - et * 0.7), gr * (1 + et)); poseHeros(p, 0, 0, 0.5, c.dir < 0); ctx.restore();
  // jongle automatique : chaque ballon suit la même cloche, décalée des autres
  for (let i = 0; i < c.tenus && !S.fini; i++) { const f = (S.t / PERIODE + i / c.tenus) % 1; ballon(c.x + c.dir * (gr < 1 ? 24 + i * 3 : 44 + i * 5 + (gr > 1 ? 44 : 0)), c.y - (gr < 1 ? 12 + 4 * f * (1 - f) * 40 : 40 + 4 * f * (1 - f) * (c.tenus > 1 ? 145 : 95)), gr < 1 ? 8 : 16, S.t * 5 + i); }
}
function interfaceJeu() {
  for (let i = 0; i < BMAX; i++) { const x = SL + 50 + i * 54; if (i < S.c.tenus) ballon(x, 52, 22); else { ctx.strokeStyle = 'rgba(29,16,38,.65)'; ctx.setLineDash([7, 6]); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, 52, 20, 0, 7); ctx.stroke(); ctx.setLineDash([]); } }
  texte(String(S.score), W / 2, 64, 38);
  ctx.strokeStyle = ENCRE; ctx.lineWidth = 3.5; ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.arc(SL + 46, 108, 14, 0, 7); ctx.fill(); ctx.stroke(); texte(String(S.pieces), SL + 68, 118, 28, IVOIRE, 'left');
  etoile(SL + 142, 108, 17, ENCRE); etoile(SL + 142, 108, 12, '#8ff0ff'); texte(`${S.secrets.size}/${S.N.secrets}`, SL + 166, 118, 28, IVOIRE, 'left');
  if (S.N.but && !S.zone && S.c.x > S.N.surface - 500) for (let i = 0; i < G.BUTS; i++) ballon(W / 2 + (i - 1) * 50, 104, 17, 0, i < S.gardien.buts ? JAUNE : 'rgba(255,255,255,.45)');
  const u = PAUSE(); rond(u, false, 34); ctx.fillStyle = '#fff'; ctx.fillRect(u.x - 12, u.y - 14, 8, 28); ctx.fillRect(u.x + 4, u.y - 14, 8, 28);
  const b = BTN(), v = [...doigts.values()];
  rond(b.g, v.includes('g')); rond(b.d, v.includes('d')); rond(b.saut, v.includes('saut'), 74, BLEU); rond(b.tir, v.includes('tir'), 66, S.c.tenus ? '#e8352f' : '#6b7280');
  for (const [q, s] of [[b.g, -1], [b.d, 1]]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(q.x + s * 24, q.y); ctx.lineTo(q.x - s * 14, q.y - 24); ctx.lineTo(q.x - s * 14, q.y + 24); ctx.fill(); }
  texte('SAUT', b.saut.x, b.saut.y + 10, 29); texte('TIR', b.tir.x, b.tir.y + 10, 29);
  if (!S.c.tenus && !S.fini) { // sans ballon : une flèche mène à la source la plus proche
    const s = G.source(S);
    if (s) { const x = Math.max(SL + 90, Math.min(W - SR - 90, s.x - S.camX)), hors = Math.abs(x - (s.x - S.camX)) > 1, g = s.x < S.c.x ? -1 : 1, saute = Math.sin(S.t * 8) * 7;
      ctx.save(); ctx.translate(x + (hors ? g * saute : 0), hors ? 330 : s.y - 60 + saute); ctx.rotate(hors ? (g < 0 ? Math.PI : 0) : Math.PI / 2); ctx.fillStyle = JAUNE; ctx.strokeStyle = ENCRE; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(0, -28); ctx.lineTo(0, -11); ctx.lineTo(-32, -11); ctx.lineTo(-32, 11); ctx.lineTo(0, 11); ctx.lineTo(0, 28); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); if (hors) ballon(x, 270, 20); }
  }
}
function rond(b, actif, r = b.r, coul = '#12263f') { ctx.globalAlpha = actif ? 0.95 : 0.62; ctx.fillStyle = coul; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, r * (actif ? 0.93 : 1), 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
// au départ du 1-1, les deux voleurs filent avec le Ballon d'Or ; décor seulement, ils ne touchent personne
function voleurs() {
  if (S.n || S.zone || S.t > 6) return; const u = Math.max(0, S.t - 0.7), [a, b] = S.N.trous[0], g = a * TILE - 40, l = (b - a + 1) * TILE + 80;
  [['wick', 420, 0], ['chino', 540, 0.4]].forEach(([qui, d, o]) => { const x = 192 + d + 440 * u, v = (x - g) / l, y = SOL * TILE - (v > 0 && v < 1 ? Math.sin(Math.PI * v) * 170 : 0); if (x > S.camX + W + 200) return;
    pose('autres', `${qui}_course${1 + Math.floor((S.t + o) * 9) % 2}`, x, y, 0.5); if (o) { ballon(x, y - 158, 22, S.t * 6, '#ffc61a'); if (S.t < 3) texte('Attrape-nous !', x - 40, y - 200, 30, JAUNE); } });
}
function voile(a = 0.55) { ctx.fillStyle = `rgba(18,20,50,${a})`; ctx.fillRect(0, 0, W, H); }

function dessiner(dt) {
  const c = S.c, g = W * 0.3, d = W * 0.46;
  if (c.x - S.camX > d) S.camX = c.x - d; if (c.x - S.camX < g) S.camX = c.x - g;
  S.camX = S.zone ? Math.max(G.CAVE * TILE, Math.min((G.CAVE_FIN + 1) * TILE - W, S.camX)) : Math.max(0, Math.min(S.N.fin * TILE - W, S.camX));
  fond(); ctx.save(); secousse -= dt;
  ctx.translate(-Math.round(S.camX), secousse > 0 ? Math.sin(S.t * 90) * 5 : 0);
  decor(); objets(); surprises(); voleurs(); S.pieges.forEach(piege); famille(); S.mechants.forEach(mechant); for (const o of S.obus) ballon(o.x, o.y, o.r, o.x / o.r, '#ff7a4d'); if (S.boule) ballon(S.boule.x, S.boule.y, S.boule.r, S.boule.rot); come(); S.lanceurs.forEach(lanceur);
  for (const b of S.balles) if (b.vie > 2.5 || Math.floor(b.vie * 8) % 2) { if (b.tir) { ctx.strokeStyle = b.sup ? 'rgba(255,198,26,.9)' : 'rgba(255,255,255,.7)'; ctx.lineWidth = b.sup ? 22 : 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.09, b.y - b.vy * 0.09); ctx.stroke(); } ballon(b.x, b.y, b.r, b.rot); }
  for (const e of effets) { e.t -= dt; if (e.texte) { e.y -= 60 * dt; texte(e.texte, e.x, e.y, e.s || 32, e.c || JAUNE); } else { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 700 * dt; ctx.fillStyle = e.coul; ctx.fillRect(e.x - 5, e.y - 5, 10, 10); } }
  effets = effets.filter(e => e.t > 0);
  if (dialogue.length) { const q = dialogue[0]; paroles(q); q.t -= dt; if (q.t <= 0) dialogue.shift(); }
  if (S.graine && !S.graine.pris && !S.zone) { const q = S.graine, y = q.y + Math.sin(S.t * 3) * 9; ctx.beginPath(); ctx.arc(q.x, y, 52 + Math.sin(S.t * 7) * 4, 0, 7); ctx.fillStyle = 'rgba(29,16,38,.82)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.save(); ctx.translate(q.x, y); ctx.rotate(S.t); etoile(0, 0, 42, '#fff'); etoile(0, 0, 34, `hsl(${S.t * 160 % 360} 95% 62%)`); ctx.restore(); }
  ctx.restore();
  if (S.fou && S.fou.type === 'ombres') { const x = c.x - S.camX, y = c.y - 70, r = 330 + Math.sin(S.t * 3) * 14, z = ctx.createRadialGradient(x, y, r * 0.55, x, y, r); z.addColorStop(0, 'rgba(8,8,30,0)'); z.addColorStop(1, 'rgba(8,8,30,.93)'); ctx.fillStyle = z; ctx.fillRect(0, 0, W, H); }
  if (S.fou && S.fou.type === 'lune') { ctx.fillStyle = 'rgba(40,20,110,.28)'; ctx.fillRect(0, 0, W, H); }
  if (S.fou) { ctx.fillStyle = ENCRE; ctx.fillRect(W / 2 - 154, 84, 308, 16); ctx.fillStyle = `hsl(${S.t * 160 % 360} 95% 62%)`; ctx.fillRect(W / 2 - 150, 88, 300 * Math.max(0, S.fou.t) / 11, 8); }
  interfaceJeu();
  if (bulle) { bulle.t -= dt; texte(bulle.texte, W / 2, 168, 34, JAUNE); if (bulle.t <= 0) bulle = null; }
  if (etat === 'pause') { voile(); texte('PAUSE', W / 2, 270, 90); }
  if (S.fini && S.finT > 0.4) { texte(S.N.mat ? 'BRAVO !' : 'VICTOIRE !', W / 2, 235, 110, JAUNE); if (S.finT > 0.9) texte(`${S.N.but ? S.gardien.buts + (S.gardien.buts > 1 ? ' buts · ' : ' but · ') : ''}${S.pieces} médailles · ${S.secrets.size} secret${S.secrets.size > 1 ? 's' : ''} sur ${S.N.secrets}`, W / 2, 292, 32); if (S.finT > 1.5) texte('Touche pour continuer', W / 2, 340, 28); }
}
function paroles(q) {
  const [x, y] = q.qui === 'heros' ? [S.c.x, S.c.y - 168] : q.qui === 'mamie' || q.qui === 'aide' ? [q.qui === 'aide' && S.aide ? S.aide.x : S.mamie.x, SOL * TILE - 172] : [S.gardien.x, S.gardien.y - 178];
  ctx.font = '800 25px system-ui,-apple-system,sans-serif'; const l = ctx.measureText(q.texte).width / 2 + 20, cx = Math.max(S.camX + l + 12, Math.min(S.camX + W - l - 12, x)), px = Math.max(cx - l + 24, Math.min(cx + l - 24, x));
  ctx.fillStyle = '#fff'; ctx.strokeStyle = ENCRE; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.roundRect(cx - l, y - 52, l * 2, 46, 16); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px - 11, y - 8); ctx.lineTo(px, y + 9); ctx.lineTo(px + 11, y - 8); ctx.fill(); ctx.stroke(); ctx.fillRect(px - 10, y - 13, 20, 7);
  ctx.fillStyle = ENCRE; ctx.textAlign = 'center'; ctx.fillText(q.texte, cx, y - 20);
}
const CARTES = () => [[heros, W / 2, 292, 340, 0.92]];
function ecranTitre(now) {
  fond('stade', 540 + Math.sin(now / 9000) * 200); voile(0.28); texte('CÔME', W / 2, 168 + Math.sin(now / 420) * 4, 160, JAUNE); texte('le roi du jongle', W / 2, 216, 34); const R1 = classement()[0]; if (R1) texte(`★ Record : ${R1.score} · voir les scores`, W / 2, 250, 25, JAUNE); if (joueur) { texte('Salut', W / 2 + 280, 420, 40, '#fff'); texte(JOUEURS[joueur] + ' !', W / 2 + 280, 468, 44, JAUNE, 'center', 200); }
  for (const [n, x, y, l, k] of CARTES()) { const a = heros === n; ctx.fillStyle = a ? 'rgba(255,198,26,.94)' : 'rgba(18,38,63,.76)'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(x - l / 2, y, l, 638 - y, 28); ctx.fill(); ctx.stroke(); pose(n, a ? 'victoire' : 'face', x, 578 - (a ? Math.abs(Math.sin(now / 260)) * 10 : 0), k); texte((JOUEURS[joueur] || 'Côme').toUpperCase(), x, 622, l > 300 ? 44 : 32, IVOIRE, 'center', l - 40); }
  if (suite) { ctx.fillStyle = '#e8352f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(W / 2 - 300, 650, 600, 60, 30); ctx.fill(); ctx.stroke(); texte(`▶ Reprendre : ${NIVEAUX[suite.n].id} ${NIVEAUX[suite.n].nom}`, W / 2, 690, 28); }
  else texte(matchMedia('(pointer: coarse)').matches ? 'Touche ton joueur pour commencer' : 'Clavier : flèches, Espace, X pour tirer', W / 2, 690, 20);
}
function ecranScores() {
  fond('stade', 540); voile(0.5); texte('MEILLEURS SCORES', W / 2, 130, 72, JAUNE);
  const L = classement(), pas = L.length > 5 ? 57 : 86, d = L.length > 5 ? -13 : 0;
  for (const [i, q] of L.entries()) {
    const x = W / 2 - 400, moi = q.id === partie || !q.ami && L.length > 5 && deQui(q) === joueur; let y = (L.length > 5 ? 172 : 200) + i * pas; ctx.fillStyle = moi ? 'rgba(255,198,26,.92)' : 'rgba(18,38,63,.78)'; ctx.beginPath(); ctx.roundRect(x, y, 800, pas - (L.length > 5 ? 6 : 12), L.length > 5 ? 16 : 20); ctx.fill(); y += d;
    texte(i + 1, x + 44, y + 50, 38); texte(nomScore(q), x + 84, y + 49, 34, IVOIRE, 'left', 250); texte(q.score, x + 470, y + 50, 40, IVOIRE, 'right');
    texte(`niveau ${q.niveau}`, x + 510, y + 47, 24, IVOIRE, 'left'); texte(new Date(q.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }), x + 770, y + 47, 24, IVOIRE, 'right');
  }
  if (Ligne.code.length < 8) texte('Avec votre mot secret (dans Tirs au but), les scores des autres arrivent ici', W / 2, 650, 22); texte('Touche pour revenir', W / 2, 690, 28);
}
function ecranCarte() { if (voyage()) { fond('route', 400 + (2.8 - carteT) * 170); voile(0.45); texte(PISTES[S.N.id], W / 2, 130, 40); } else { ctx.fillStyle = '#12142e'; ctx.fillRect(0, 0, W, H); } texte('NIVEAU ' + S.N.id, W / 2, 220, 74, JAUNE); texte(S.N.nom, W / 2, 290, 44); pose(heros, 'debout', W / 2 - 60, 500, 0.6); texte('× ' + S.c.tenus, W / 2 + 82, 450, 46); ballon(W / 2 + 20, 434, 24); texte(S.N.nouveau, W / 2, 590, 36, JAUNE); }
function ecranFete(now) {
  fond('lisbonne', 540); voile(0.25); for (let i = 0; i < 70; i++) { ctx.fillStyle = ['#ff4d4d', JAUNE, '#fff', '#3fa7ff', '#58d06b'][i % 5]; ctx.fillRect((i * 197 + Math.sin(now / 700 + i) * 40) % W, (i * 91 + now * (0.08 + (i % 5) * 0.02)) % H, 11, 11); }
  texte('JOYEUX ANNIVERSAIRE', W / 2, 130, 74, JAUNE); texte('CÔME !', W / 2, 225, 100, JAUNE); texte('10 ans, champion du jongle', W / 2, 285, 40);
  const h = i => Math.abs(Math.sin(now / 280 + i)) * 20, y = 610; for (const [i, [a, n, k]] of [['autres', 'mamie_bras', 0.62], ['autres', 'maman_content', 0.7], ['come', 'victoire', 0.8], ['autres', 'papa_content', 0.62], ['charlie', 'victoire', 0.62]].entries()) pose(a, n, W / 2 + (i - 2) * 185, y - h(i), k);
  etoile(W / 2, 338, 52, 'rgba(255,255,255,.5)'); ballon(W / 2, 338, 30, now / 900, JAUNE);
  texte(`${S.score} points · ${S.pieces} médailles · ${Album.total(progres, NIVEAUX)} étoiles sur ${NIVEAUX.length * 4} · ${bilan.buts} but${bilan.buts > 1 ? 's' : ''}`, W / 2, 680, 28);
}
let avant = 0, reste = 0;
function boucle(now) {
  const dt = Math.min(0.05, (now - avant) / 1000 || 0); avant = now;
  if (etat === 'jeu') {
    gel -= dt; if (gel <= 0) reste += dt;
    // un appui n'est consommé que si au moins un pas de calcul a lieu
    if (reste >= 1 / 120) { const k = commandes(); while (reste >= 1 / 120) { G.pas(S, 1 / 120, k); k.sautAppui = k.tirAppui = false; k.combo = null; reste -= 1 / 120; } }
    evenements(); if (S.fini && S.finT > 0.5) noterScore();
  }
  ecranT += dt; if (etat === 'titre' && POSES && !panneauOuvert() && !Compte.attend()) { if (!Compte.pret()) Compte.ouvrir(); else if (joueur) auMenu(!debout.matches); else ouvrirJoueurs(); }
  if (etat !== 'carte' || !debout.matches) carteT -= dt; if (etat === 'carte' && carteT <= 0) { etat = 'jeu'; reste = 0; }
  $('menu').classList.toggle('ouvert', etat === 'titre'); if (document.body.classList.toggle('accueil', etat === 'titre') !== enAccueil) { enAccueil = etat === 'titre'; $('tourne-aide').textContent = enAccueil ? '' : 'Tourne ton appareil pour continuer'; } $('pause').classList.toggle('ouvert', etat === 'pause'); $('son').classList.toggle('ouvert', etat === 'titre' || etat === 'pause'); ambiance();
  if (etat === 'titre') ecranTitre(now); else if (etat === 'scores') ecranScores(); else if (etat === 'carte') ecranCarte(); else if (etat === 'fete') ecranFete(now); else if (etat === 'recit') ecranRecit(dt, now); else if (etat === 'niveaux') ecranNiveaux(now); else if (etat === 'gain') ecranGain(now); else if (etat === 'pochette') ecranPochette(now); else if (etat === 'album') ecranAlbum(now); else if (etat === 'gestes') ecranGestes(); else if (etat === 'anniv') ecranAnniversaire(dt, now); else if (etat === 'tirs') ecranSeance(dt, now); else dessiner(dt);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// ---------- Installation ----------
const debout = matchMedia('(orientation: portrait) and (pointer: coarse)');
debout.addEventListener('change', () => { if (debout.matches && etat === 'jeu') { toutLacher(); etat = 'pause'; } });
const $ = id => document.getElementById(id), panneauOuvert = () => document.querySelector('.panneau.ouvert');
let puisJouer = false, invite = null;
function reglesVues() { try { return !!localStorage.getItem('essai-regles'); } catch (e) { return true; } }
function ouvrirRegles(jouer) {
  puisJouer = jouer; $('regles-ok').textContent = jouer ? 'C’est parti !' : 'Retour'; $('regles').classList.add('ouvert'); $('regles').scrollTop = 0;
  if (POSES) for (const li of document.querySelectorAll('[data-pose]')) {
    let [atlas, nom] = li.dataset.pose.split(' '); if (atlas === 'heros') atlas = heros;
    portrait(li, atlas, nom);
  }
}
function portrait(li, atlas, nom) {
  const c = li.querySelector('canvas') || li.insertBefore(document.createElement('canvas'), li.firstChild), [x, y, w, h] = POSES[atlas][nom], k = Math.min(174 / w, 198 / h);
  c.width = 174; c.height = 198; c.getContext('2d').drawImage(IMG[atlas], x, y, w, h, (174 - w * k) / 2, (198 - h * k) / 2, w * k, h * k);
}

// ---------- Qui joue ? ----------
function ouvrirJoueurs() {
  if (!Object.keys(PERSOS).length) { ouvrirNouveau(); return; }
  $('joueurs-titre').textContent = 'Qui joue ?'; $('joueurs-aide').textContent = 'Chacun garde ses étoiles, ses gestes et son album.';
  montrerCartes(); $('joueurs-choix').hidden = false; $('nouveau').hidden = true; $('joueur-nouveau').hidden = Object.keys(PERSOS).length >= JOUEURS_MAX; $('joueurs-retour').hidden = !joueur;
  $('compte-changer').textContent = Compte.connecte() ? 'Changer de compte' : 'Se connecter avec Google'; $('compte-effacer').hidden = !Compte.connecte(); $('joueurs').classList.add('ouvert'); $('joueurs').scrollTop = 0;
}
// une carte par joueur ajouté, avant « Nouveau »
function montrerCartes() {
  for (const b of document.querySelectorAll('.equipe [data-ajout]')) b.remove();
  for (const id in PERSOS) { const b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.id = 'joueur-' + id; b.dataset.ajout = b.dataset.joueur = id; n.textContent = JOUEURS[id]; b.append(n); b.setAttribute('aria-pressed', String(id === joueur)); $('joueur-nouveau').before(b); portrait(b, PERSOS[id], 'victoire'); }
}
let persoNeuf = 'come';
function ouvrirNouveau() {
  const premier = !Object.keys(PERSOS).length; $('joueurs-titre').textContent = premier ? 'Bienvenue ! Qui es-tu ?' : 'Nouveau joueur'; $('nouveau-retour').hidden = premier; $('joueurs').classList.add('ouvert'); $('joueurs-choix').hidden = true; $('nouveau').hidden = false; $('nom').value = ''; $('nom-aide').textContent = 'Ce nom sera dans les scores.'; montrerPerso('come'); $('joueurs').scrollTop = 0;
}
function montrerPerso(p) { persoNeuf = p; for (const q of ['come', 'charlie']) { portrait($('perso-' + q), q, 'victoire'); $('perso-' + q).setAttribute('aria-pressed', String(q === p)); } }
function creerJoueur() {
  const nom = netNom($('nom').value); if (!/[\p{L}\p{N}]/u.test(nom)) { $('nom-aide').textContent = 'Écris d’abord ton nom.'; return; }
  if (Object.values(JOUEURS).some(n => memeNom(n, nom))) { $('nom-aide').textContent = 'Ce nom est déjà pris.'; return; }
  const id = idDe(nom); JOUEURS[id] = { come: 'Côme', charlie: 'Charlie' }[id] || nom; PERSOS[id] = persoNeuf; garderJoueurs(); Compte.marquer(id); $('nom').blur();
  // il y avait un invité jusqu'à la v22 : le premier qui donne son nom garde sa partie
  if (lireCle('essai-joueur') === 'invite') { for (const k of [CLE_PROGRES, CLE_SUITE]) ecrireCle(cleDe(k, id), lireCle(cleDe(k, 'invite'))); viderInvite(); for (const q of scores) if (q.joueur === 'invite') { q.joueur = id; q.nom = nom; } ecrireCle(CLE, JSON.stringify(scores)); }
  choisirJoueur(id);
}
function viderInvite() { ecrireCle(cleDe(CLE_PROGRES, 'invite'), null); ecrireCle(cleDe(CLE_SUITE, 'invite'), null); }
function choisirJoueur(j) {
  if (j !== joueur) {
    joueur = j; ecrireCle('essai-joueur', j); annivVu = false; rechargerJoueur(); suivreJoueur();
  }
  montrerJoueur(); $('joueurs').classList.remove('ouvert');
}
// l'avancement a changé dans la mémoire : un autre joueur, ou une version venue d'un autre appareil
function rechargerJoueur() { progres = lireProgres(cleDe(CLE_PROGRES)); lireSuite(); partie = 0; accueilPret = false; heros = persoDe(joueur); montrerAlbum(); montrerJoueur(); }
function montrerJoueur() { $('changer-nom').textContent = joueur ? JOUEURS[joueur] : ''; $('effacer').textContent = `Tout effacer pour ${JOUEURS[joueur] || 'ce joueur'} : scores, étoiles, album`; }
function oublierJoueur(id) {
  for (const k of [CLE_PROGRES, CLE_SUITE]) ecrireCle(cleDe(k, id), null); scores = scores.filter(q => deQui(q) !== id); ecrireCle(CLE, JSON.stringify(scores));
  delete PERSOS[id]; delete JOUEURS[id]; garderJoueurs(); if (joueur === id) { joueur = null; suite = null; progres = Album.propre(null); ecrireCle('essai-joueur', null); montrerJoueur(); }
}
function effacerJoueur() { Compte.retirer(joueur); oublierJoueur(joueur); ecrireCle('essai-regles', null); }
{
  const P = new URLSearchParams(location.search), force = P.get('installer'), tactile = matchMedia('(pointer: coarse)').matches;
  const ios = force ? force === 'ios' : /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ordi = force ? force === 'ordi' : !ios && !tactile;
  const installe = navigator.standalone === true || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches;
  $('installer-ios').hidden = !ios; $('installer-ordi').hidden = !ordi; $('installer-android').hidden = ios || ordi;
  $('ouvrir-installer').hidden = installe; $('regles-clavier').hidden = tactile; $('version').textContent = 'Version ' + VERSION;
  // le jeu bloque les gestes sur tout le document : menu et panneaux gardent les leurs
  for (const [id, f] of [['pause-reprendre', () => { etat = 'jeu'; }], ['pause-recommencer', recommencer], ['pause-niveaux', () => { arreter(); aller('niveaux'); }], ['pause-arreter', arreter]]) $(id).addEventListener('click', () => { $(id).blur(); audio(); if (etat === 'pause') f(); });
  montrerSon(); $('son').addEventListener('click', () => { $('son').blur(); audio(); reglerSon(); });
  for (const q of [$('menu'), $('son'), $('pause'), $('regles'), $('installer'), $('joueurs'), $('connexion')]) for (const n of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'keydown', ...(q.id === 'joueurs' ? ['selectstart', 'contextmenu'] : [])]) q.addEventListener(n, e => e.stopPropagation());
  // Android et Chrome proposent une installation en une touche
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; $('installer-android').hidden = false; $('installer-bouton').hidden = false; $('installer-etapes').hidden = true; });
  $('installer-bouton').addEventListener('click', async () => { if (!invite) return; invite.prompt(); const r = await invite.userChoice; invite = null; $('installer-bouton').hidden = true; if (r.outcome === 'accepted') $('installer').classList.remove('ouvert'); else $('installer-etapes').hidden = false; });
  addEventListener('appinstalled', () => { $('installer').classList.remove('ouvert'); $('ouvrir-installer').hidden = true; });
  $('ouvrir-installer').addEventListener('click', () => { $('ouvrir-installer').blur(); $('installer').classList.add('ouvert'); });
  $('ouvrir-album').addEventListener('click', () => { $('ouvrir-album').blur(); audio(); aller('album'); });
  { const b = $('effacer'); let sur = 0; b.addEventListener('click', () => { if (!sur) { b.textContent = `Sûr ? Touche encore : ${JOUEURS[joueur]} perd tout`; sur = setTimeout(() => { sur = 0; montrerJoueur(); }, 5000); return; } clearTimeout(sur); effacerJoueur(); location.reload(); }); }
  montrerJoueur(); $('changer').addEventListener('click', () => { $('changer').blur(); audio(); if (POSES) ouvrirJoueurs(); }); $('joueurs-retour').addEventListener('click', () => $('joueurs').classList.remove('ouvert'));
  document.querySelector('.equipe').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; audio(); SONS.toc(); const j = b.dataset.joueur; if (!j) ouvrirNouveau(); else choisirJoueur(j); });
  for (const q of ['come', 'charlie']) $('perso-' + q).addEventListener('click', () => { audio(); SONS.toc(); montrerPerso(q); });
  $('nouveau-ok').addEventListener('click', () => { audio(); creerJoueur(); }); $('nom').addEventListener('keydown', e => { if (e.key === 'Enter') creerJoueur(); }); $('nouveau-retour').addEventListener('click', () => { $('nom').blur(); ouvrirJoueurs(); });
  $('ouvrir-regles').addEventListener('click', () => { $('ouvrir-regles').blur(); ouvrirRegles(false); });
  $('installer-passer').addEventListener('click', () => { $('installer-passer').blur(); $('installer').classList.remove('ouvert'); audio(); });
  $('regles-ok').addEventListener('click', () => {
    $('regles-ok').blur(); $('regles').classList.remove('ouvert'); audio(); try { localStorage.setItem('essai-regles', '1'); } catch (e) { /* stockage refusé */ }
    if (puisJouer) { puisJouer = false; aller('niveaux'); }
  });
  if (force || (tactile && !installe)) $('installer').classList.add('ouvert');
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || P.has('sw'))) {
    const dejaLa = !!navigator.serviceWorker.controller; let aRecharger = false;
    const recharger = () => { if (aRecharger && etat === 'titre' && !panneauOuvert()) { aRecharger = false; location.reload(); } };   // jamais en pleine partie
    navigator.serviceWorker.addEventListener('controllerchange', () => { aRecharger = dejaLa; recharger(); });
    setInterval(recharger, 2000);
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  }
}
