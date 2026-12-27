// node tests.js : règles des ballons + un robot qui finit le niveau comme un joueur
const G = require('./logique.js'), { TILE, SOL } = G, DT = 1 / 120;
let rates = 0;
const verifie = (nom, ok, info = '') => { console.log((ok ? 'OK    ' : 'RATÉ  ') + nom + (info ? '  · ' + info : '')); if (!ok) rates++; };
const avance = (S, s, k = {}) => { for (let t = 0; t < s; t += DT) { G.pas(S, DT, k); k = { ...k, sautAppui: false, tirAppui: false }; } };
const place = (S, col) => { S.c.x = col * TILE + 32; S.c.y = SOL * TILE; S.c.vx = S.c.vy = 0; };

{ const S = G.nouvelle(2); avance(S, 0.1, { tirAppui: true }); verifie('un tir retire un ballon', S.c.tenus === 0 && S.balles.length === 1);
  avance(S, 0.5); const n = S.tirs; avance(S, 0.1, { tirAppui: true }); verifie('sans ballon, pas de tir', S.tirs === n && S.c.tenus === 0); }
{ const S = G.nouvelle(2), m = S.mechants[0]; place(S, 21); S.c.dir = 1; m.x = 25 * TILE; avance(S, 0.9, { tirAppui: true }); verifie('le ballon élimine le méchant', m.mort);
  avance(S, 2.5); verifie('le ballon revient et se récupère', S.c.tenus === 1, 'ballons ' + S.c.tenus); }
{ const S = G.nouvelle(2), m = S.mechants[0]; S.c.tenus = 2; place(S, 24); m.x = S.c.x; m.a = m.b = m.x; S.c.y -= 250; S.c.sol = false; avance(S, 0.7); verifie('sauter dessus n’élimine pas et coûte un ballon', !m.mort && S.c.tenus === 1); }
{ const S = G.nouvelle(2), m = S.mechants[0]; S.c.tenus = 0; place(S, 24); m.x = S.c.x + 20; avance(S, 0.05); verifie('touché sans ballon : retour au point de reprise avec un ballon', S.morts === 1 && S.c.x < 5 * TILE && S.c.tenus === 1); }
{ const S = G.nouvelle(2); S.c.tenus = 0; place(S, 17); avance(S, 0.1); verifie('ballon visible', S.c.tenus === 1); avance(S, 5.2); verifie('le ballon visible revient', S.c.tenus === 2); avance(S, 12); verifie('jamais plus de 3', S.c.tenus === 3); }
for (const [nom, col, n] of [['caché dans la caisse', 35, 1], ['secret', 62, 2]]) { const S = G.nouvelle(2); S.mechants.forEach(m => { m.mort = true; }); S.c.tenus = 0; place(S, col); const f = S.filets.map(q => { q.pret = false; q.t = 99; }); avance(S, 0.5, { s: true, sautAppui: true }); verifie('ballon ' + nom, S.balles.length + S.c.tenus === n, 'sortis ' + (S.balles.length + S.c.tenus)); }
{ const S = G.nouvelle(2), m = S.mechants[3]; place(S, 68); S.c.tenus = 1; m.x = 73 * TILE; avance(S, 1, { tirAppui: true }); verifie('le grand méchant résiste au premier tir', !m.mort && m.pv === 1); }
{ const S = G.nouvelle(2), m = S.mechants[0]; place(S, 23); S.c.dir = 1; m.x = 20 * TILE; m.a = m.x; avance(S, 0.5, { tirAppui: true }); verifie('talonnade automatique vers l’arrière', m.mort); }

{ const S = G.nouvelle(2); S.c.x = 68.6 * TILE; S.c.tenus = 0; S.filets[4].pret = false; S.filets[4].t = 4; S.mechants[3].x = 73 * TILE; const s = G.source(S); verifie('la flèche ne mène jamais derrière un méchant', s && s.x < 73 * TILE, 'colonne ' + Math.floor(s.x / TILE)); }
{ const S = G.nouvelle(2); let haut = 0; G.pas(S, DT, { sautAppui: true }); for (let i = 0; i < 120; i++) { G.pas(S, DT, {}); haut = Math.max(haut, SOL * TILE - S.c.y); } verifie('un appui bref passe un plot (64)', haut > 75, Math.round(haut) + ' px'); }

// ---------- secrets, surprises et nouveaux méchants ----------
const seul = S => { S.mechants.forEach(m => { m.mort = true; }); return S; };
{ const S = seul(G.nouvelle(2)); S.c.x = 103.9 * TILE; S.c.y = SOL * TILE + 80; avance(S, 1); verifie('le trou aux médailles mène aux vestiaires', S.zone === 1 && S.morts === 0 && S.secrets.has('vestiaires'));
  S.c.x = (G.SORTIE + 0.5) * TILE; avance(S, 1.5); verifie('les vestiaires ont une sortie', S.zone === 0 && S.c.sol && S.c.y === SOL * TILE); }
{ const S = seul(G.nouvelle(2)); place(S, 68); avance(S, 2.5, { d: true }); verifie('trampoline puis faux mur : couloir secret', S.secrets.has('couloir')); }
{ const S = seul(G.nouvelle(2)); place(S, 151); avance(S, 1.6, { d: true }); verifie('trampoline puis toit', S.secrets.has('toit')); verifie('le Ballon d’Or rend invincible', (avance(S, 0.6, { d: true }), S.c.or > 0)); }
{ const S = seul(G.nouvelle(2)); place(S, 126); avance(S, 0.5, { s: true, sautAppui: true }); for (let i = 0; i < 400 && !S.c.brassard; i++) { const b = S.bonus.find(q => q.type === 'brassard'); G.pas(S, DT, b ? { d: b.x > S.c.x + 5, g: b.x < S.c.x - 5 } : {}); } verifie('la caisse donne le brassard', S.c.brassard);
  const m = S.mechants[0], n = S.c.tenus; m.mort = false; S.c.invuln = 0; m.x = S.c.x + 20; m.a = m.b = m.x; avance(S, 0.05); verifie('le brassard protège une fois, sans perdre de ballon', !S.c.brassard && S.c.tenus === n); }
{ const S = G.nouvelle(2); S.mechants.forEach(q => { q.mort = q.type !== 'arbitre'; }); place(S, 110); let sonne = false; for (let i = 0; i < 500; i++) { G.pas(S, DT, {}); sonne = sonne || S.c.geste === 'assis'; } verifie('L’arbitre étourdit sans prendre de ballon', sonne && S.c.tenus === 1); }
{ const S = seul(G.nouvelle(2)); S.c.x = S.N.surface; S.gardien.att = 9; avance(S, 0.6, { tirAppui: true }); verifie('le gardien arrête un tir au sol', S.gardien.buts === 0 && S.balles.length + S.c.tenus === 0 && !S.fini); S.balles = []; S.c.tenus = 1; S.gardien.att = 0; avance(S, 0.12); avance(S, 0.6, { tirAppui: true }); verifie('on marque pendant son saut', S.gardien.buts === 1); }
{ const S = G.nouvelle(2); let ok = true; for (const m of S.mechants) if (true) for (let x = m.a; x <= m.b; x += 32) { const c = Math.floor(x / TILE); if (!G.solide(S, c, SOL) || G.solide(S, c, SOL - 1)) ok = false; } for (const f of [...S.filets, ...S.drapeaux]) { const c = Math.floor(f.x / TILE); if (!G.solide(S, c, SOL) || G.solide(S, c, SOL - 1)) ok = false; } verifie('méchants, ballons et drapeaux posés sur un sol libre', ok); }
{ const S = G.nouvelle(2); verifie('aucune médaille dans un bloc', S.medailles.every(p => !G.solide(S, Math.floor(p.x / TILE), Math.floor(p.y / TILE))), S.medailles.length + ' médailles'); }

{ const S = seul(G.nouvelle(2)); S.c.x = S.N.surface; S.fini = true; S.gardien.y = 300; avance(S, 1.5); verifie('le gardien retombe après le dernier but', S.gardien.y === SOL * TILE); }

{ const S = seul(G.nouvelle(2)); S.c.x = S.N.surface; S.c.tenus = 1; S.gardien.att = 99; avance(S, 2, { tirAppui: true }); verifie('finale sans but : la partie continue et une source existe', !S.fini && S.c.tenus === 0 && !!G.source(S)); S.c.tenus = 1; S.gardien.att = 0; avance(S, 0.12); avance(S, 2, { tirAppui: true }); verifie('un seul but suffit pour gagner', S.fini && S.gardien.buts === 1); }
{ // tireur au hasard : la moyenne de buts doit monter avec le nombre de ballons gardés
  let a = 7; const hasard = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, bilan = [1, 2, 3].map(n => { let buts = 0, gagne = 0; for (let p = 0; p < 300; p++) { const S = seul(G.nouvelle(2)); S.c.x = S.N.surface; S.c.tenus = n; let att = hasard() * 3; for (let i = 0; i < 20 / DT && !S.fini && (S.c.tenus || S.balles.length); i++) { att -= DT; const t = att <= 0; if (t) att = 0.4 + hasard() * 2; G.pas(S, DT, { tirAppui: t }); } for (let i = 0; i < 5 && !S.fini; i++) G.pas(S, DT, {}); buts += S.gardien.buts; gagne += S.fini; if (S.gardien.tirs > n) buts = NaN; } return [buts / 300, gagne / 3]; });
  verifie('plus de ballons gardés = plus de chances', bilan[0][1] < bilan[1][1] && bilan[1][1] < bilan[2][1] && bilan[0][0] < bilan[1][0] && bilan[1][0] < bilan[2][0], bilan.map(([b, g], i) => `${i + 1} ballon(s) : ${b.toFixed(2)} but, ${Math.round(g)} % de victoires`).join(' · ')); }

{ const rates = []; for (const type of ['joueur', 'arbitre', 'costaud']) for (let d = 70; d <= 460; d += 10) { const S = G.nouvelle(2), m = S.mechants.find(q => q.type === type); S.mechants.forEach(q => { q.mort = q !== m; }); S.medailles = []; S.ressorts = []; S.c.x = 20 * TILE; m.x = m.a = m.b = S.c.x + d; m.y = SOL * TILE; const pv = m.pv; S.c.invuln = 9; avance(S, 0.8, { tirAppui: true }); if (m.pv === pv) rates.push(type + ' à ' + d); } verifie('un tir au sol touche les méchants à toute distance', !rates.length, rates.slice(0, 6).join(', ')); }
{ const S = seul(G.nouvelle(2)); S.c.x = S.N.finale - 60; S.gardien.y = 200; S.gardien.vy = -300; avance(S, 1.2, { tirAppui: true }); verifie('un tir de trop loin ne compte pas comme but', S.gardien.buts === 0); }

{ const S = G.nouvelle(2), m = S.mechants[0]; S.c.tenus = 0; S.c.or = 5; m.x = m.a = m.b = S.c.x + 10; avance(S, 0.5); verifie('Ballon d’Or sans ballon : protégé, mais aucun méchant éliminé', !m.mort && S.morts === 0); }

{ const lis = f => require('fs').readFileSync(__dirname + '/' + f, 'utf8'), sw = lis('sw.js'), fichiers = JSON.parse(sw.match(/FICHIERS = (\[[^\]]*\])/)[1]);
  verifie('version affichée = version du cache', lis('jeu.js').match(/VERSION = (\d+)/)[1] === sw.match(/come-v(\d+)/)[1]);
  verifie('tous les fichiers du mode hors ligne existent', fichiers.every(f => require('fs').existsSync(__dirname + '/' + f))); }
// ---------- nouveaux obstacles ----------
const cas = (n, type) => { const S = seul(G.nouvelle(n)); S.pieges = S.pieges.filter(p => p.type === type).slice(0, 1); return S; };
{ const S = seul(G.nouvelle(0)); avance(S, 0.1); const m = S.mobiles.find(q => q.x > 34 * TILE && q.x < 40 * TILE); S.c.x = m.x; S.c.y = m.y - 60; S.c.sol = false; avance(S, 0.6); const e = S.c.x - m.x, x = S.c.x; avance(S, 0.8); verifie('le bus porte Côme', S.c.sup === m && Math.abs(S.c.x - m.x - e) < 1 && S.c.x > x + 80); }
{ const S = seul(G.nouvelle(3)), m = S.mobiles[0]; S.c.x = m.x; S.c.y = m.y - 40; S.c.sol = false; avance(S, 0.4); const pose = S.c.sup === m; avance(S, 2); verifie('la plateforme tient, puis s’écroule', pose && S.morts === 1); avance(S, 2); verifie('la plateforme écroulée revient', m.y === m.y0); }
{ const S = seul(G.nouvelle(1)), m = S.mobiles[0]; avance(S, 0.05); S.c.x = m.x; S.c.y = m.y - 30; S.c.sol = false; avance(S, 0.3); const y = S.c.y; avance(S, 2); verifie('la nacelle monte Côme', S.c.sup === m && y - S.c.y > 150, Math.round(y - S.c.y) + ' px'); }
{ const S = cas(2, 'jet'); S.c.tenus = 2; place(S, 64); S.pieges[0].x = S.c.x; S.filets = []; avance(S, 0.3); verifie('le fumigène allumé coûte un ballon', S.c.tenus === 1); const Q = cas(2, 'jet'); Q.c.tenus = 2; Q.filets = []; Q.t = 1.3; place(Q, 64); Q.pieges[0].x = Q.c.x; avance(Q, 0.9); verifie('éteint, il laisse passer', Q.c.tenus === 2); }
{ const S = cas(4, 'canon'); S.filets = []; S.c.tenus = 2; place(S, 12); S.c.dir = 1; avance(S, 2.65); const n = S.obus.length; avance(S, 0.7, { tirAppui: true }); verifie('un tir détruit le ballon du canon', n === 1 && !S.obus.length && S.score >= 50); }
{ const S = cas(4, 'gant'); S.filets = []; S.c.tenus = 2; S.pieges[0].x = 42 * TILE; place(S, 40); avance(S, 1); verifie('le gant s’écrase quand on approche', S.pieges[0].etat === 2 && S.c.tenus === 2); }
{ const S = seul(G.nouvelle(5)); S.c.tenus = 2; S.filets = []; place(S, 77); avance(S, 4); verifie('le ballon géant rattrape celui qui ne court pas', S.c.tenus < 2); avance(S, 12); verifie('puis il éclate', !S.boule && S.bouleFaite); }
{ const S = seul(G.nouvelle(5)); place(S, 23); avance(S, 1, { d: true }); const x = S.c.x; avance(S, 1.2); const g = S.c.x - x, R = seul(G.nouvelle(5)); place(R, 62); avance(R, 0.8, { d: true }); const y = R.c.x; avance(R, 1.2); verifie('la pelouse mouillée glisse', g > (R.c.x - y) * 3, Math.round(g) + ' px contre ' + Math.round(R.c.x - y)); }
{ const signature = N => new Set([...N.mobiles.map(m => m[0]), ...N.pieges.map(p => p[0]), ...(N.poursuite ? ['boule'] : []), ...(N.glisse ? ['glisse'] : [])]), vus = new Set(); verifie('chaque niveau apporte un obstacle jamais vu', G.NIVEAUX.every(N => { const neuf = [...signature(N)].filter(q => !vus.has(q)); neuf.forEach(q => vus.add(q)); return neuf.length > 0; }), [...vus].join(', ')); }
{ const S = seul(G.nouvelle(4)); S.graine.x = S.c.x; S.c.tenus = 2; avance(S, 0.1); const f = S.fou && S.fou.type; Object.assign(S.pieges[0], { type: 'mur', x: S.c.x, w: 124, ph: 1 }); const n = S.pieges.length; avance(S, 0.1); verifie('moment fou géant : les pièges cassent, aucun ballon perdu', f === 'geant' && S.pieges.length === n - 1 && S.c.tenus === 2); avance(S, 12); verifie('le moment fou s’arrête', !S.fou); }
{ const haut = fou => { const S = seul(G.nouvelle(1)); if (fou) S.fou = { type: 'lune', t: 9, n: 0 }; S.graine.x = -999; let h = 0; G.pas(S, DT, { s: true, sautAppui: true }); for (let i = 0; i < 200; i++) { G.pas(S, DT, { s: true }); h = Math.max(h, SOL * TILE - S.c.y); } return h; }; verifie('moment fou lune : on saute plus haut', haut(true) > haut(false) * 1.3, Math.round(haut(false)) + ' puis ' + Math.round(haut(true)) + ' px'); }
{ const S = seul(G.nouvelle(0)); S.c.y = 13 * TILE; G.pas(S, DT, {}); verifie('tomber dans le vide déclenche le son de chute', S.ev.some(e => e[0] === 'chute')); }
const T_PLOT = G.T.PLOT, T_HAIE = G.T.HAIE;
for (const [n, N] of G.NIVEAUX.entries()) {
  const S = G.nouvelle(n), libre = (x, y = SOL * TILE) => { const c = Math.floor(x / TILE), r = Math.round(y / TILE); return G.solide(S, c, r) && !G.solide(S, c, r - 1) && !G.solide(S, c, r - 2); };
  verifie(N.id + ' : tout le monde posé sur un sol libre', [...S.filets, ...S.drapeaux, S.mamie, ...S.ressorts].every(q => libre(q.x)) && S.mechants.every(m => { for (let x = m.a; x <= m.b; x += 32) if (!libre(x, m.y)) return false; return true; }));
  verifie(N.id + ' : aucune médaille dans un bloc', S.medailles.every(p => !G.solide(S, Math.floor(p.x / TILE), Math.floor(p.y / TILE))), S.medailles.length + ' médailles');
  const secrets = S.tuiles.filter(v => v === G.T.SECRET).length + (S.tuiles.includes(G.T.FAUX) ? 1 : 0) + (N.toit ? 1 : 0) + (N.vestiaires ? 1 : 0);
  { const pieges = []; for (let c = 1; c < N.fin; c++) if ([T_PLOT, T_HAIE].includes(G.lire(S, c, 8)) && N.trous.some(([a, b]) => a > c && a - c < 5)) pieges.push(c); verifie(N.id + ' : pas de trou juste après un plot ou une haie', !pieges.length, pieges.join(' ')); }
  if (N.toit) { const R = seul(G.nouvelle(n)); R.c.x = (N.toit[1] - 1) * TILE; R.c.y = 3 * TILE; let mort = false; for (let i = 0; i < 1.6 / DT; i++) { G.pas(R, DT, { d: R.c.y < SOL * TILE - 1 }); mort = mort || R.morts > 0; } verifie(N.id + ' : on descend du toit sans tomber dans un trou', !mort); }
  verifie(N.id + ' : nombre de secrets annoncé', secrets === N.secrets, secrets);
  verifie(N.id + ' : jamais plus de 3 adversaires sur un écran d’iPhone', S.mechants.every(m => S.mechants.filter(q => q.x >= m.x && q.x < m.x + 1560).length <= 3));
  if (N.toit) { const R = seul(G.nouvelle(n)); place(R, N.toit[0] - (n ? 2 : 2)); const r = R.ressorts.find(q => q.x < N.toit[0] * TILE && q.x > (N.toit[0] - 5) * TILE); R.c.x = r.x; avance(R, 1.6, { d: true }); verifie(N.id + ' : le toit s’atteint au trampoline', R.secrets.has('toit')); }
  { const R = seul(G.nouvelle(n)); R.pieges = []; R.c.x = R.mamie.x - 60; avance(R, 0.2); verifie(N.id + ' : mamie donne un ballon une seule fois', R.c.tenus === 2 && (avance(R, 1), R.c.tenus === 2)); }
}
{ const S = seul(G.nouvelle(0)); S.c.x = 111.5 * TILE; avance(S, 0.5, { d: true }); const bas = S.score, H = seul(G.nouvelle(0)); H.c.x = 111.5 * TILE; H.c.y = 5 * TILE; avance(H, 0.5, { d: true }); verifie('grand drapeau : plus haut, plus de points', S.fini && H.fini && H.score > bas, bas + ' / ' + H.score); }
{ const S = G.nouvelle(1, { tenus: 3, score: 500, pieces: 12 }); verifie('ballons, points et médailles passent au niveau suivant', S.c.tenus === 3 && S.score === 500 && S.pieces === 12); }

console.log(rates ? rates + ' échec(s)' : 'Tout passe'); process.exit(rates ? 1 : 0);
