// node duel.mjs [séances] : deux navigateurs séparés, Côme et Charlie, jouent des séances par le serveur local et doivent finir d'accord.
// D'abord : jeu sur le port 8710, et « npx wrangler dev --port 8787 » dans serveur/. Pour le vrai serveur : SERVEUR=wss://… node duel.mjs 1
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
const cles = x => PAGE.endsWith('/essai/') ? x.replaceAll("'come-", "'essai-").replaceAll('/^come-', '/^essai-') : x;   // l'essai a ses propres clés
const pause = ms => new Promise(f => setTimeout(f, ms)), N = +process.argv[2] || 3, IMAGES = process.argv[3];
const racine = join(homedir(), 'Library/Caches/ms-playwright'), base = join(racine, readdirSync(racine).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)), sous = join(base, readdirSync(base).find(d => d.startsWith('chrome'))), exe = join(sous, readdirSync(sous).find(f => /^(chrome-)?headless[-_]shell$/.test(f)));
const PAGE = process.env.PAGE || 'http://localhost:8710/', SERVEUR = process.env.SERVEUR || 'ws://localhost:8787', MOT = 'essai' + Math.random().toString(36).slice(2, 10); let rates = 0;
const NOM = process.env.NOM || '', PORTS = +process.env.PORT || 9351;   // NOM=João : le deuxième joueur s'inscrit à son nom
const verifie = (nom, ok, info = '') => { console.log((ok ? 'OK    ' : 'RATÉ  ') + nom + (info ? '  · ' + info : '')); if (!ok) rates++; };
async function ouvrir(qui, port, taille = '844,390') {
  const profil = mkdtempSync(join(tmpdir(), 'duel-')), p = spawn(exe, ['--remote-debugging-port=' + port, '--user-data-dir=' + profil, '--window-size=' + taille, 'about:blank'], { stdio: 'ignore' });
  let cible; for (let i = 0; i < 40 && !cible; i++) { await pause(250); cible = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise(ok => { ws.onopen = ok; });
  let id = 0; const attente = new Map(), erreurs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) attente.get(m.id)(m.result); if (m.method === 'Runtime.exceptionThrown') erreurs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); };
  const env = (method, params = {}) => new Promise(f => { attente.set(++id, f); ws.send(JSON.stringify({ id, method, params })); }), js = async x => { const r = await env('Runtime.evaluate', { expression: cles(x), awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) erreurs.push(r.exceptionDetails.exception?.description); return r.result?.value; };
  await env('Runtime.enable'); await env('Page.enable'); await env('Network.enable'); await env('Page.navigate', { url: PAGE + '?installer=ordi&serveur=' + SERVEUR }); await pause(3000);
  await js(`$('installer').classList.remove('ouvert'); $('connexion-sans').click(); ouvrirNouveau(); ${qui === 'charlie' && NOM ? `$('nom').value = '${NOM}'; $('nouveau-ok').click(); scores = [{ id: 5, heros: 'come', joueur, nom: '${NOM}', score: 1234, niveau: '1-2', date: Date.now() }];` : `$('nom').value = '${qui}'; $('perso-${qui}').click(); $('nouveau-ok').click();`} $('mot').value='${MOT}'; $('mot-ok').click();
    { const normal = avancerSeance; avancerSeance = dt => { for (let i = 0; i < 3 && D; i++) normal(dt); }; }   // temps accéléré trois fois : l'essai tient en une minute
    // un joueur automatique qui passe par de vrais gestes ; le verrou évite deux gestes à la fois
    window.robot = false; let pris = false; const ev = (n, x, y) => document.dispatchEvent(new PointerEvent(n, { pointerId: 9, clientX: offX + x * ech, clientY: offY + y * ech, cancelable: true, bubbles: true }));
    const glisse = async (x, y, ms, b) => { pris = true; const v = V(), y0 = v.garde ? v.ligne - 100 : v.balle - 24, t0 = performance.now(); ev('pointerdown', v.cx, y0); let u = 0; while (u < 1) { await new Promise(f => setTimeout(f, 10)); u = Math.min(1, (performance.now() - t0) / ms); ev('pointermove', v.cx + (x - v.cx) * u + b * Math.sin(Math.PI * u), y0 + (y - y0) * u); } ev('pointerup', x, y); pris = false; };
    window.glisse = glisse; setInterval(() => { if (!robot || !D || pris || attendAutre()) return; const h = Math.random, v = V(); if (D.phase === 'vise' && tireur() === Moi() && D.t > 0.3) glisse(v.cx + (h() - 0.5) * 6.8 * v.px, v.ligne - (0.1 + h() * 2.1) * v.px, 160 + h() * 300, (h() - 0.5) * 160); if (D.phase === 'course' && tireur() !== Moi() && !D.plonge && D.t > 0.05) { const bon = h() < 0.6 ? 1 : -1; glisse(v.cx - bon * D.tir.X * v.px, v.ligne - Math.max(0.3, D.tir.Y) * v.px, 40, 0); } }, 40);`);
  const image = async nom => { if (IMAGES) writeFileSync(join(IMAGES, nom + '.png'), Buffer.from((await env('Page.captureScreenshot')).data, 'base64')); };
  return { qui, js, env, erreurs, image, fin: async () => { ws.close(); p.kill(); await pause(800); rmSync(profil, { recursive: true, force: true }); } };
}
const quand = async (b, x, s = 20) => { for (let i = 0; i < s * 10; i++) { if (await b.js(x)) return true; await pause(100); } return false; };
{ const { reseau: r } = await import('./serveur/reseau.mjs'); verifie('frein : même réseau IPv6 = même compteur', r('2001:db8:1:2::1') === r('2001:0db8:1:2:aaaa:bbbb:cccc:dddd') && r('2001:db8:1:2::1') !== r('2001:db8:1:3::1') && r('2001:db8::1') === '2001:db8:0:0::/64' && r('::1') === '0:0:0:0::/64' && r('::ffff:1.2.3.4') === '1.2.3.4' && r('1.2.3.4') !== r('1.2.3.5')); }
const A = await ouvrir('come', PORTS), B = await ouvrir('charlie', PORTS + 1, '390,844'); let C;
try {
  verifie('chacun voit l’autre dès que les deux ont ouvert le jeu', await quand(A, 'Ligne.la') && await quand(B, 'Ligne.la'));
  if (NOM) { verifie('Côme voit le nom et le score de l’autre', await quand(A, `$('ligne-etat').textContent.includes('${NOM} est là') && classement().some(q => nomScore(q) === '${NOM}' && q.score === 1234)`)); verifie('l’autre voit Côme', await B.js(`$('ligne-etat').textContent`) === '🟢 Côme est là !'); }
  await A.js(`Ligne.ws.send('{"t":"defi"}')`); verifie('une autre version du jeu est refusée avec une explication', await quand(B, `$('tirs').classList.contains('ouvert') && /même version/.test($('tirs').textContent) && !$('defi').classList.contains('ouvert')`)); await B.js(`$('tirs').classList.remove('ouvert')`);
  await A.js(`$('ouvrir-tirs').click()`); await A.image('panneau'); await A.js(`$('tirs-defi').click()`); verifie('le défi s’affiche chez l’autre', await quand(B, `$('defi').classList.contains('ouvert')`)); await B.image('defi');
  await B.js(`$('defi-non').click()`); verifie('« plus tard » revient au défieur', await quand(A, `!Ligne.attend`)); await A.js(`$('tirs-defi').click()`); await quand(B, `$('defi').classList.contains('ouvert')`); await B.js(`$('defi-oui').click()`);
  verifie('la séance s’ouvre des deux côtés', await quand(A, `etat === 'tirs' && D.enLigne`) && await quand(B, `etat === 'tirs' && D.enLigne`));
  for (const m of ['null', '5', '{"t":"ok","premier":"toString"}', '{"t":"tir","n":0,"tir":7}', '{"t":"etat","liste":[{}]}', '{"t":"presence","qui":3}']) await B.js(`Ligne.ws.send('${m}')`);
  await pause(300); verifie('messages tordus ignorés', await A.js(`etat === 'tirs' && ['come', 'charlie'].includes(D.premier) && !D.liste.length && D.phase !== 'fin'`) && await B.js(`D.phase !== 'fin'`)); await A.js('Ligne.connecter()'); await quand(A, 'Ligne.la');
  for (const b of [A, B]) await b.js('robot = true');
  const voir = () => Promise.all([A, B].map(b => b.js(`JSON.stringify({ liste: D.liste, premier: D.premier, g: D.gagnant, id: D.id, ...(D.phase === 'fin' ? {} : { phase: D.phase, t: D.t, la: Ligne.la, recu: D.recu, plonge: D.plonge }) })`)));
  for (let k = 0; k < N; k++) {
    if (!k) { await quand(B, `D.phase === 'course' && tireur() !== Moi() && D.plonge && D.t > D.plonge.t + 0.25`, 10); await Promise.all([A.image('tir'), B.image('garde')]); }
    if (k === 1) { // coupure de 4 secondes en pleine séance
      await quand(A, 'D.liste.length >= 2'); await B.env('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await B.js('Ligne.fermer(); Ligne.connecter()'); await pause(1500); verifie('coupure : l’autre voit qu’il attend', await A.js('attendAutre()')); await A.image('coupure'); await pause(2500);
      await B.env('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); verifie('coupure : la séance reprend', await quand(A, 'Ligne.la') && await quand(B, 'Ligne.la')); }
    const fini = await quand(A, `D.phase === 'fin' && D.t > 1.2`, 45) && await quand(B, `D.phase === 'fin' && D.t > 1.2`, 10), [a, b] = await voir();
    verifie(`séance ${k + 1} : même résultat des deux côtés`, fini && a === b && !!JSON.parse(a).g, (fini ? '' : 'PAS FINIE ' + b + ' ') + a.replace(/"(but|arret|poteau|dehors|passe)"/g, (_, x) => x[0])); if (!k) await A.image('fin');
    if (k < N - 1) { const id = JSON.parse(a).id; if (k % 2) await Promise.all([A.js('revanche()'), B.js('revanche()')]); else { await A.js('revanche()'); await quand(B, 'D.demande'); await B.js('revanche()'); } verifie('revanche', await quand(A, `D.id !== ${id} && D.phase !== 'fin'`) && await quand(B, `D.id !== ${id} && D.phase !== 'fin'`)); }
  }
  C = await ouvrir('charlie', PORTS + 2); verifie('un deuxième « Charlie » remplace le premier : jamais trois', await quand(B, 'Ligne.double') && await quand(C, 'Ligne.la') && !(await B.js('Ligne.ouvert')));
  await C.js(`$('mot').value='autremot99'; $('mot-ok').click()`); await pause(1500); verifie('avec un autre mot secret, on ne voit personne', !(await C.js('Ligne.la')) && !(await A.js('Ligne.la')));
  { let refus = 0; await Promise.all(Array.from({ length: 30 }, () => new Promise(f => { const w = new WebSocket(SERVEUR + '/salle/' + 'a'.repeat(64) + '/come', { headers: { origin: 'http://localhost:8710' } }); w.onopen = () => { w.close(); f(); }; w.onerror = () => { refus++; f(); }; }))); verifie('deviner à la chaîne est freiné', refus > 5, refus + ' refus sur 30'); }
  for (const b of [A, B, C]) verifie('aucune erreur chez ' + b.qui, !b.erreurs.length, b.erreurs.join(' | '));
} finally { for (const b of [A, B, C]) if (b) await b.fin(); }
console.log(rates ? rates + ' échec(s)' : 'Tout passe'); process.exit(rates ? 1 : 0);
