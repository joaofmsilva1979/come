// node joue.mjs [dossier] : joue avec de vrais touchers dans un navigateur sans fenêtre, du gâteau à l'album, et range une image par écran dans le dossier.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
const pause = ms => new Promise(f => setTimeout(f, ms)), PORT = process.env.PORT || 9351, PAGE = process.env.PAGE || 'http://localhost:8710/', dossier = process.argv[2] || mkdtempSync(join(tmpdir(), 'vues-')); mkdirSync(dossier, { recursive: true });
const racine = join(homedir(), 'Library/Caches/ms-playwright'), base = join(racine, readdirSync(racine).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1)), sous = join(base, readdirSync(base).find(d => d.startsWith('chrome')));
const exe = join(sous, readdirSync(sous).find(f => /^(chrome-)?headless[-_]shell$/.test(f))), profil = mkdtempSync(join(tmpdir(), 'come-')), [L, Ha] = (process.env.TAILLE || '844x390').split('x').map(Number);
const p = spawn(exe, ['--remote-debugging-port=' + PORT, '--user-data-dir=' + profil, `--window-size=${L},${Ha}`, 'about:blank'], { stdio: 'ignore' }); let rates = 0;
const verifie = (nom, ok, info = '') => { console.log((ok ? 'OK    ' : 'RATÉ  ') + nom + (info ? ' · ' + info : '')); if (!ok) rates++; };
try {
  let cible; for (let i = 0; i < 40 && !cible; i++) { await pause(250); cible = await fetch(`http://127.0.0.1:${PORT}/json`).then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let id = 0; const attente = new Map(), erreurs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) attente.get(m.id)(m.result); if (m.method === 'Runtime.exceptionThrown') erreurs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); };
  const env = (method, params = {}) => new Promise((f, ko) => { attente.set(++id, f); setTimeout(() => ko(Error('sans réponse : ' + method)), 12000).unref(); ws.send(JSON.stringify({ id, method, params })); });
  const js = async t => { const r = await env('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: t }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || 'js'); return r.result.value; };
  const image = async nom => writeFileSync(join(dossier, nom + '.png'), Buffer.from((await env('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const doigt = async (type, pts) => env('Input.dispatchTouchEvent', { type, touchPoints: pts });
  // coordonnées du jeu (720 de haut) vers l'écran
  const toucher = async (x, y, ms = 40) => { const q = await js(`({x:${x}*ech+offX,y:${y}*ech+offY})`); await doigt('touchStart', [q]); await pause(ms); await doigt('touchEnd', []); };
  const zone = async (n, ms) => { const q = await js(`zones[${n}]&&[zones[${n}].x+zones[${n}].w/2,zones[${n}].y+zones[${n}].h/2]`); await toucher(...q, ms); };
  await env('Runtime.enable'); await env('Page.enable'); await env('Emulation.setDeviceMetricsOverride', { width: L, height: Ha, deviceScaleFactor: L > 1000 ? 1 : 2, mobile: true, screenWidth: L, screenHeight: Ha }); await env('Emulation.setTouchEmulationEnabled', { enabled: true });
  // en définition double, la capture d'écran du navigateur d'essai ne répond plus aux tailles d'iPad ; le jeu, lui, continue
  // on se place le 29 décembre 2026
  await env('Page.addScriptToEvaluateOnNewDocument', { source: `{ const D = Date, saut = new D(2026, 11, 29, 9).getTime() - D.now(); Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + saut); } static now() { return D.now() + saut; } }; }` });
  await env('Page.navigate', { url: PAGE }); await pause(3500);
  await js(`document.querySelectorAll('.panneau.ouvert').forEach(q => q.classList.remove('ouvert')), 1`); await pause(600);
  verifie('le 29, l’anniversaire s’ouvre tout seul', await js('etat') === 'anniv'); await image('01-bougies');
  for (let i = 0; i < 10; i++) { const x = await js(`bougie(${i})`); await toucher(x, 330); await pause(60); } verifie('dix touchers soufflent dix bougies', await js('!!fete.fin')); await pause(2600); await image('02-joyeux');
  await pause(3000); await toucher(await js('W/2'), 600); await pause(500); verifie('le cadeau : pochettes et album', await js('etat') === 'album' && await js('progres.poch') === 4, String(await js('progres.poch'))); await image('03-album-vide');
  await js(`zones.findIndex(z => z.defaut)`).then(n => zone(n)); await pause(600); verifie('une pochette s’ouvre', await js('etat') === 'pochette'); await image('04-pochette');
  await zone(0); await pause(500); await zone(0); await pause(700); verifie('les deux cartes se retournent', await js('pochette.vues') === 2); await image('05-cartes');
  await js(`aller('titre'), 1`); await pause(400); verifie('l’anniversaire ne revient pas dans la foulée', await js('etat') === 'titre'); await js(`localStorage.setItem('come-regles', '1')`); await toucher(await js('W/2-130'), 450); await pause(500); verifie('le joueur mène au choix du niveau', await js('etat') === 'niveaux'); await image('06-niveaux');
  await zone(1); await pause(200); verifie('la difficulté se choisit au doigt', await js('progres.diff') === 0); await zone(3); await pause(200); await image('07-difficile'); await zone(2); await pause(150);
  const n = await js(`zones.findIndex(z => z.defaut)`); await zone(n); await pause(1300); verifie('première partie : l’histoire', await js('etat') === 'recit'); await image('08-histoire');
  for (let i = 0; i < 3; i++) { await toucher(await js('W/2'), 400); await pause(1100); } verifie('puis le niveau 1-1', await js(`etat === 'carte' || etat === 'jeu'`)); await pause(2600);
  // gestes au vrai doigt
  const B = await js('BTN()'), g = [B.g.x, B.g.y], d = [B.d.x, B.d.y], tir = [B.tir.x, B.tir.y], saut = [B.saut.x, B.saut.y];
  const suite = async l => { for (const q of l) { await toucher(...q, 25); await pause(45); } }, pret = () => js(`S.c.dribT = 0, S.c.orage = 0, S.c.tenus = 3, S.mechants = [], S.c.x = 1300, S.c.y = SOL * TILE, touches = [], 1`);
  await pret(); await suite([d, d]); await pause(60); verifie('▶ ▶ : dribble', await js(`S.c.dribT > 0 && !S.c.roule`)); await pause(700);
  await pret(); await suite([d, g, d]); await pause(60); verifie('▶ ◀ ▶ : roulette découverte', (await js('progres.gestes')).includes('roulette')); await image('09-roulette'); await pause(900);
  await pret(); await suite([g, d, tir]); await pause(60); verifie('◀ ▶ TIR : tonnerre', (await js('progres.gestes')).includes('tonnerre')); await image('10-tonnerre'); await pause(900);
  await pret(); await suite([g, d, saut]); await pause(200); verifie('◀ ▶ SAUT : saut périlleux', (await js('progres.gestes')).includes('perilleux')); await image('11-perilleux'); await pause(1200);
  await js(`S = G.nouvelle(2, { diff: 1 }), S.pieces0 = 0, S.mechants = [S.mechants[0]], S.c.x = S.mechants[0].x - 90, S.c.dribT = 0, 1`); await toucher(...saut, 220); await pause(60); await js(`S.mechants[0].x = S.c.x + 40, 1`); await toucher(...saut, 60); await pause(120); verifie('SAUT SAUT au-dessus d’un adversaire : sombrero', (await js('progres.gestes')).includes('sombrero')); await image('12-sombrero');
  // chaque adversaire pendant son geste
  for (const [q, n, i] of [['ronaldo', 2, 5], ['chino', 1, 3], ['lamine', 2, 1], ['simon', 1, 0]]) { await js(`lancer(${n}, { diff: 2 }), etat = 'jeu', S.mechants = [S.mechants[${i}] || S.mechants[0]], S.mechants[0].repos = 0, S.c.invuln = 99, S.c.x = S.mechants[0].x - 150, S.c.y = S.mechants[0].y, 1`); await pause(q === 'ronaldo' ? 720 : 620); await image('13-' + q); }
  await js(`lancer(2, {}), etat = 'jeu', S.mechants = [], 1`); for (let i = 0; i < 3; i++) { await js(`S.c.y = 20 * TILE, S.c.x = S.reprise, 1`); await pause(120); } await pause(900); verifie('après trois chutes, mamie est là', await js('!!S.aide && S.c.brassard')); await image('14-mamie');
  await js(`lancer(0, {}), etat = 'jeu', S.secrets = new Set(['a', 'b', 'c', 'd']), S.pieces = 47, S.fini = true, S.finT = 2, 1`); await toucher(await js('W/2'), 300); await pause(2600); verifie('fin de niveau : étoiles et pochettes', await js('etat') === 'gain'); await image('15-etoiles'); verifie('la partie est gardée dès les étoiles', await js(`suite && suite.id === '1-2' && JSON.parse(localStorage.getItem('come-suite')).id === '1-2'`));
  await js(`zones.findIndex(z => z.defaut)`).then(n => zone(n)); await pause(500); verifie('Continuer mène au niveau suivant', await js(`S.N.id + etat`) === '1-2carte');
  await js(`lancer(8, {}), etat = 'jeu', S.fini = true, S.finT = 2, 1`); await toucher(await js('W/2'), 300); await pause(700); await js(`zones.findIndex(z => z.defaut)`).then(n => zone(n)); await pause(1300); verifie('la finale rend le Ballon d’Or', await js('etat') === 'recit'); await image('16-fin'); await toucher(await js('W/2'), 400); await pause(1000); verifie('puis la fête', await js('etat') === 'fete'); await image('17-fete');
  await js(`arreter(), lancer(3, {}), etat = 'pause', 1`); await pause(300); await image('18-pause'); await js(`document.getElementById('pause-niveaux').click()`); await pause(400); verifie('pause : changer de niveau', await js('etat') === 'niveaux');
  verifie('Reprendre suit la difficulté choisie', await js(`(() => { const g = progres.diff, q = suite; progres.diff = 2; suite = { n: 1, id: '1-2', garde: { diff: 1 }, heros: 'come', partie: 0, bilan: { secrets: 0, buts: 0 } }; reprendre(); const ok = S.diff === 2; progres.diff = g; suite = q; return ok; })()`));
  await js(`progres.vig[Album.VIGNETTES[0].id] = 7, aller('album'), 1`); await pause(400); verifie('« Échanger » reste au-dessus de la barre d’accueil', await js(`Math.max(...zones.map(z => z.y + z.h)) <= 690`)); await image('19-album'); await js(`aller('gestes'), 1`); await pause(400); await image('20-gestes');
  await js(`progres.tirs = '', ouvrirSeance('come', false), D.liste = ['but','arret','but','arret','but','arret'], suivant(), 1`); await pause(1500); verifie('première victoire du jour aux tirs au but : une pochette', await js('D.phase + D.pochette') === 'fintrue'); await image('21-tirs'); await js('quitterSeance(), 1');
  await js(`document.querySelectorAll('.panneau.ouvert').forEach(q => q.classList.remove('ouvert')), aller('titre'), 1`); await pause(400);
  const toucherBouton = async id => { const q = await js(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); await doigt('touchStart', [q]); await pause(50); await doigt('touchEnd', []); await pause(600); };
  for (const q of ['come', 'charlie']) { await js(`document.getElementById('ouvrir-tirs').click(), document.getElementById('moi-${q}').click(), 1`); await pause(400); await image('23-tirs-' + q);
    verifie(`${q} : « Jouer contre l’ordi » visible sans défiler`, await js(`(() => { const b = document.getElementById('tirs-ordi'), r = b.getBoundingClientRect(); return b.textContent === '▶ Jouer contre l’ordi' && r.top >= 0 && r.bottom <= innerHeight && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; })()`));
    await js(`D && (D.id = -1), 1`); await toucherBouton('tirs-ordi'); verifie(`${q} : un toucher lance la séance`, await js(`!!D && D.id !== -1 && !document.getElementById('tirs').classList.contains('ouvert')`)); await js('quitterSeance(), 1'); await pause(400); }
  await env('Page.reload'); await pause(3000); verifie('après fermeture, tout est gardé', await js(`progres.gestes.length === 4 || progres.gestes.length === 5`) && await js('Album.possedees(progres) > 0 && progres.ouvert === 8'));
  await js(`document.querySelectorAll('.panneau.ouvert').forEach(q => q.classList.remove('ouvert')), aller('titre'), 1`); await js(`document.getElementById('ouvrir-regles').click(), document.getElementById('effacer').scrollIntoView(), 1`); await pause(400); const eff = async () => { const q = await js(`(() => { const r = document.getElementById('effacer').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`); await doigt('touchStart', [q]); await pause(50); await doigt('touchEnd', []); await pause(500); };
  await eff(); verifie('« Tout effacer » demande d’abord confirmation', await js('Album.possedees(progres) > 0') && (await js(`document.getElementById('effacer').textContent`)).startsWith('Sûr')); await image('22-effacer');
  await eff(); await pause(2500); verifie('puis tout repart de zéro, sans rouvrir la remise', await js(`Album.possedees(progres) === 0 && progres.ouvert === 0 && !scores.length && !suite && localStorage.getItem('come-remise') === '16'`));
  verifie('aucune erreur dans la page', !erreurs.length, erreurs.join(' | ')); ws.close();
} finally { p.kill(); await pause(800); rmSync(profil, { recursive: true, force: true }); }
console.log(rates ? rates + ' échec(s)' : 'Tout passe', dossier); process.exit(rates ? 1 : 0);
