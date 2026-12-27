// node robot.js [parties] : un joueur simulé finit chaque niveau. Il essaie plusieurs gestes sur une copie de la partie, garde le meilleur, et le fait avec un léger retard, comme une main.
const G = require('./logique.js'), { TILE, SOL } = G, Y = SOL * TILE, DT = 1 / 120;
const copie = S => { const { N, ev, tuiles, medailles, drapeaux, ...r } = S, q = structuredClone(r); return Object.assign(q, { N, ev: [], tuiles: tuiles.slice(), medailles: [], drapeaux: [] }); };
// un geste = suite de [durée, sens, saut, tir]
const GESTES = [[[0.5, 1], [0.9, 0]], [[0.25, 1], [1.15, 0]], [[1.4, 1]], [[0.55, 1, 1], [0.85, 1]], [[0.12, 1, 1], [1.2, 1]], [[0.25, 1], [0.55, 1, 1], [0.6, 1]], [[1.4, 0]], [[0.4, 0], [1, 1]], [[0.4, 0], [0.55, 1, 1], [0.45, 1]], [[0.8, 0], [0.55, 1, 1], [0.05, 1]], [[0.1, 1, 0, 1], [0.6, 0], [0.7, 1]], [[0.55, 0, 1], [0.8, 0]], [[0.5, -1], [0.9, 0]], [[0.55, -1, 1], [0.8, 0]], [[0.35, 1, 1], [0.6, 0], [0.45, 1]]];
function touches(plan, t) { let d = 0; for (const [l, s, j, f] of plan) { if (t < d + l) return { d: s > 0, g: s < 0, s: !!j, sautAppui: !!j && t - d < 0.02, tirAppui: !!f && t - d < 0.02 }; d += l; } return {}; }
let hardi = 0;   // monte quand il n'avance plus : il accepte alors de perdre un ballon pour passer
function valeur(S0, plan, retard) {
  const S = copie(S0), m0 = S.morts, k0 = S.kos; let v = 0, tot = 0;
  for (let i = 0; i < (hardi ? 160 : 84); i++) { G.pas(S, 1 / 60, touches(plan, i / 60 - retard)); tot += S.c.x; if (S.fini || (S0.zone && !S.zone)) return 9e5 - i; if (S.morts > m0) return -9000 + S.c.x * 0.001 + i; }
  const c = S.c; v = c.x + 0.35 * (Y - Math.min(Y, c.y)) + S.c.tenus * 330 + (S.kos - k0) * 420 + (c.brassard ? 200 : 0) + (S.fou && !S0.fou ? 150 : 0) + 0.35 * (tot / (hardi ? 160 : 84) - S0.c.x);
  if (S.N.id === '3-2' && c.x > 59 * TILE && c.x < 78 * TILE && !S.zone) v = 60 * TILE - Math.abs(c.x - 72 * TILE - 32) + 1.5 * (Y - Math.min(Y, c.y));   // il connaît la bonne porte, celle du haut
  if (!c.sol && c.y > Y - 30) v -= 1500;
  return v + hardi * (c.x - S0.c.x);
}
function robot(graine, n) {
  let a = graine; const hasard = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const S = G.nouvelle(n, { diff: +(process.env.DIFF || 1) }); let plan = GESTES[2], debut = 0, mini = 9, maxi = 0, loin = 0, depuis = 0, zone = 0; const chutes = {};
  for (let i = 0; i < 300 / DT; i++) {
    const t = i * DT, c = S.c, morts = S.morts, x0 = c.x; let k;
    if (c.x > loin + 60 || (S.zone ? 1 : 0) !== zone) { loin = c.x; depuis = t; zone = S.zone ? 1 : 0; } hardi = Math.min(6, Math.max(0, t - depuis - 4) / 2);
    if (c.x > S.N.surface - 40 && !S.zone && S.N.but) { // devant le but : tirer quand le gardien saute, sinon aller chercher un ballon
      const s = !c.tenus && !S.balles.some(b => b.fin) && G.source(S); k = s ? { g: s.x < c.x - 6, d: s.x > c.x + 6 } : {}; if (c.tenus) { c.dir = 1; k.tirAppui = S.gardien.vy < -350 && S.gardien.y < Y - 20 && hasard() < 0.1; } debut = -9;
    } else if (S.N.but && !S.zone && !c.tenus && c.x > S.N.finale) { const s = G.source(S); k = s ? { g: s.x < c.x - 6, d: s.x > c.x + 6 } : {}; }
    else {
      if (t - debut >= 0.2) { const r = hasard() * 0.06; // finir le geste commencé, sauf si un autre est nettement meilleur : sinon il attend sans fin
        const suite = []; let d = t - debut; for (const [l, ...q] of plan) { if (d < l) suite.push([l - Math.max(0, d), ...q]); d -= l; } suite.push([1.4, 1]);
        let m = valeur(S, suite, 0) + 70, garde = true; const avant = plan; const essais = hardi ? GESTES.concat(Array.from({ length: 22 }, () => Array.from({ length: 5 }, () => [0.12 + hasard() * 0.7, hasard() < 0.6 ? 1 : hasard() < 0.6 ? 0 : -1, hasard() < 0.35 ? 1 : 0, hasard() < 0.15 ? 1 : 0]))) : GESTES; for (const g of essais) { const v = valeur(S, g, r); if (v > m) { m = v; plan = g; garde = false; } } if (garde) { plan = suite.map((q, z) => z ? q : [q[0], q[1], avant && q[2], 0]); debut = t; } else debut = t + r; }
      k = touches(plan, t - debut); if (t >= debut && t - debut < DT && plan[0][2]) k.sautAppui = true;
    }
    G.pas(S, DT, k); mini = Math.min(mini, c.tenus); maxi = Math.max(maxi, c.tenus);
    if (S.morts > morts) { const q = Math.floor(x0 / TILE); chutes[q] = (chutes[q] || 0) + 1; }
    if (S.fini) return { ok: true, t, mini, maxi, morts: S.morts, chutes };
  }
  return { ok: false, t: 300, mini, maxi, morts: S.morts, chutes, col: Math.floor(S.c.x / TILE) };
}
if (process.argv[2] === 'un') { const r = []; for (let i = 0; i < +process.argv[4]; i++) r.push(robot(1234 + (i + +(process.argv[5] || 0)) * 777, +process.argv[3])); console.log(JSON.stringify(r)); }
else {
  const { execFile } = require('child_process'), parties = +(process.argv[2] || 5);
  // trois programmes à la fois au maximum : six à la fois ont coïncidé avec un blocage du Mac
  const file = [0, 1, 2].map(() => Promise.resolve());
  Promise.all(G.NIVEAUX.map((N, n) => file[n % 3] = file[n % 3].then(() => new Promise(f => execFile(process.execPath, [__filename, 'un', n, parties], (e, s) => { if (e) { console.log(e.message.slice(0, 900)); return f(false); } const r = JSON.parse(s), ok = r.every(p => p.ok && p.mini >= 0 && p.maxi <= 3), moy = q => (r.reduce((a, p) => a + p[q], 0) / r.length).toFixed(1); console.log(ok ? 'OK    ' : 'RATÉ  ', N.id, `${r.filter(p => p.ok).length}/${parties} · ${moy('t')} s · retours au drapeau ${moy('morts')}`, JSON.stringify(r.reduce((a, p) => { for (const c in p.chutes) a[c] = (a[c] || 0) + p.chutes[c]; return a; }, {})), r.filter(p => !p.ok).map(p => 'bloqué col ' + p.col).join(' ')); f(ok); }))))).then(r => process.exit(r.every(Boolean) ? 0 : 1));
}
