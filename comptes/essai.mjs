// node comptes/essai.mjs : la connexion de bout en bout contre un faux Google local (lancer avant : wrangler dev --port 8788 avec .dev.vars)
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
const S = 'http://localhost:8788', O = 'http://localhost:8710', sha = t => createHash('sha256').update(t).digest('hex'), alea = () => randomBytes(32).toString('hex'); let rates = 0, defaut = {}, recu = null;
const verifie = (n, ok, i = '') => { console.log((ok ? 'OK    ' : 'RATÉ  ') + n + (ok ? '' : ' · ' + i)); if (!ok) rates++; };
const codes = new Map(), g = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'); if (u.pathname === '/auth') { recu = u.searchParams; const c = alea(); codes.set(c, u.searchParams.get('nonce')); r.writeHead(302, { location: `${u.searchParams.get('redirect_uri')}?code=${c}&state=${encodeURIComponent(u.searchParams.get('state'))}` }); r.end(); return; }
  let b = ''; for await (const x of q) b += x; const p = new URLSearchParams(b), n = codes.get(p.get('code')); codes.delete(p.get('code')); if (!n || p.get('client_secret') !== 'faux-secret') { r.writeHead(400); r.end('{}'); return; }
  const j = { iss: 'https://accounts.google.com', aud: 'faux-id', sub: 'joueur-1', nonce: n, exp: Date.now() / 1000 + 3600, ...defaut }; r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ id_token: 'x.' + Buffer.from(JSON.stringify(j)).toString('base64url') + '.x' }));
}).listen(8789);
const va = (u, o = {}) => fetch(u, { redirect: 'manual', ...o }), lieu = r => r.headers.get('location') || '';
const jusque = async v => { const a = await va(`${S}/entrer?vers=essai&d=${sha(v)}`), b = await va(lieu(a)), c = await va(lieu(b)); return { url: lieu(b), fin: lieu(c) }; }, entree = f => f.split('#entree=')[1];
const echange = (e, v, origin = O) => va(S + '/echange', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ entree: e, v }) }), moi = j => va(S + '/moi', { headers: { origin: O, authorization: 'Bearer ' + j } });
try {
  const v = alea(), a = await jusque(v); verifie('retour sur la page d’essai avec un code', a.fin.startsWith(O + '/essai/#entree='), a.fin); verifie('Google ne reçoit que la demande d’identité', recu.get('scope') === 'openid');
  verifie('un autre appareil ne peut pas utiliser le code', (await echange(entree(a.fin), alea())).status === 403); verifie('et le code est brûlé ensuite', (await echange(entree(a.fin), v)).status === 403);
  const b = await jusque(v), r = await echange(entree(b.fin), v), { jeton } = await r.json(); verifie('le bon appareil entre', r.ok && /^[0-9a-f]{128}$/.test(jeton)); verifie('un code ne sert qu’une fois', (await echange(entree(b.fin), v)).status === 403);
  const m = await moi(jeton), n1 = (await m.json()).compte; verifie('le jeton est reconnu', m.ok); verifie('un faux jeton est refusé', (await moi(jeton.slice(0, 64) + alea())).status === 401 && (await moi('abc')).status === 401);
  const w = alea(), c = await jusque(w), j2 = (await (await echange(entree(c.fin), w)).json()).jeton; verifie('même personne, deuxième appareil : même compte, premier toujours connecté', (await (await moi(j2)).json()).compte === n1 && (await moi(jeton)).ok);
  defaut = { sub: 'joueur-2' }; const x = alea(), d = await jusque(x), j3 = (await (await echange(entree(d.fin), x)).json()).jeton; verifie('une autre personne : un autre compte', j3.slice(0, 64) !== jeton.slice(0, 64));
  for (const [nom, q] of [['destinée à une autre appli', { aud: 'autre' }], ['d’un autre émetteur', { iss: 'https://pirate.test' }], ['périmée', { exp: 1 }], ['rejouée', { nonce: 'vieux' }]]) { defaut = q; verifie('réponse ' + nom + ' : refusée', (await jusque(alea())).fin.endsWith('#refus=google')); } defaut = {};
  verifie('état falsifié refusé', (await va(`${S}/retour?code=x&state=${b64({ d: sha('a'), page: 'essai', nonce: 'n', fin: 9e15 })}.${sha('faux')}`)).status === 400);
  const e = await va(`${S}/entrer?vers=essai&d=${sha('z')}`), st = new URL(lieu(e)).searchParams.get('state'); verifie('annuler chez Google ramène au jeu', lieu(await va(`${S}/retour?error=access_denied&state=${encodeURIComponent(st)}`)).endsWith('#refus=annule'));
  verifie('on ne renvoie jamais vers une autre page', (await va(`${S}/entrer?vers=https://pirate.test&d=${sha('z')}`)).status === 400 && (await va(`${S}/entrer?vers=constructor&d=${sha('z')}`)).status === 400);
  verifie('un autre site est refusé', (await echange('a', 'b', 'https://pirate.test')).status === 403);
  // joueurs, avancement et tableau commun
  const poster = (c, jt, o, origin = O) => va(S + c, { method: 'POST', headers: { origin, authorization: 'Bearer ' + jt, 'content-type': 'application/json' }, body: typeof o === 'string' ? o : JSON.stringify(o) }), lire = async jt => (await (await va(S + '/joueurs', { headers: { origin: O, authorization: 'Bearer ' + jt } })).json()).joueurs;
  const jr = (id, nom, base, score, plus = {}) => ({ id, nom, perso: 'come', base, etat: { progres: { ouvert: 3 }, suite: null, scores: score ? [{ id: 5, score, niveau: '1-2', date: 9 }] : [], date: 7 }, ...plus });
  verifie('compte neuf : aucun joueur', (await lire(jeton)).length === 0); verifie('sans jeton valable, on ne lit ni n’écrit', (await poster('/joueur', jeton.slice(0, 64) + alea(), jr('come', 'Côme', 0, 9))).status === 401 && (await va(S + '/joueurs', { headers: { origin: O, authorization: 'Bearer ' + jeton.slice(0, 64) + alea() } })).status === 401);
  const g1 = await poster('/joueur', jeton, jr('come', ' Côme <b>', 0, 900)); verifie('un joueur est gardé, nom nettoyé', g1.ok && (await g1.json()).rev === 1 && (await lire(j2))[0].nom === 'Côme b');
  verifie('l’autre appareil retrouve son avancement', (await lire(j2))[0].etat.progres.ouvert === 3); verifie('l’autre compte ne voit rien', (await lire(j3)).length === 0);
  const g2 = await poster('/joueur', j2, jr('come', 'Côme', 0, 1)); verifie('un appareil en retard n’écrase rien et reçoit la bonne version', g2.status === 409 && (await g2.json()).joueur.rev === 1 && (await lire(jeton))[0].etat.scores[0].score === 900);
  verifie('puis il peut écrire par-dessus', (await poster('/joueur', j2, jr('come', 'Côme', 1, 950))).ok && (await lire(jeton))[0].rev === 2);
  verifie('demandes tordues refusées', (await Promise.all(['null', '[]', 'x', jr('__proto__', 'A', 0), jr('come', '<>', 0), jr('jx', 'A', -1), { ...jr('jx', 'A', 0), etat: null }].map(o => poster('/joueur', jeton, o)))).every(r => r.status === 400) && (await poster('/joueur', jeton, 'x'.repeat(50000))).status === 413);
  await poster('/joueur', jeton, { ...jr('jz', 'Triche', 0), etat: { progres: {}, scores: [{ id: 1, score: 1e12, niveau: '1-1', date: 1 }, { id: 1, score: 5, niveau: '<b>', date: 1 }] } }); verifie('scores impossibles écartés', (await lire(jeton)).find(q => q.id === 'jz').etat.scores.length === 0);
  const T = sha('mot'), tab = async (jt, t = T) => (await (await poster('/tableau', jt, { table: t })).json()).lignes; await tab(jeton); await poster('/joueur', j3, jr('jx', 'Charlie', 0, 1200)); const l = await tab(j3);
  verifie('tableau : chacun voit le nom et le score de l’autre', JSON.stringify(l.map(q => [q.nom, q.score, q.moi])) === '[["Charlie",1200,true],["Côme",950,false]]', JSON.stringify(l)); verifie('rien d’autre ne sort du compte', Object.keys(l[0]).sort().join() === 'date,moi,niveau,nom,score');
  verifie('avec un autre mot secret, on ne voit personne', (await tab(j3, sha('autre'))).every(q => q.moi)); verifie('un autre site ne lit pas le tableau', (await poster('/tableau', j3, { table: T }, 'https://pirate.test')).status === 403);
  await poster('/retirer', jeton, { id: 'jz' }); for (let i = 0; i < 9; i++) await poster('/joueur', j3, jr('jp' + i, 'P' + i, 0)); verifie('huit joueurs au plus par compte', (await lire(j3)).length === 8);
  await poster('/retirer', j3, { id: 'jx' }); verifie('effacer un joueur retire sa ligne du tableau', !(await tab(jeton)).some(q => q.nom === 'Charlie') && !(await lire(j3)).some(q => q.id === 'jx')); await poster('/joueur', j3, jr('jx', 'Charlie', 0, 1300)).then(() => tab(j3));
  { const y = alea(), h = await jusque(y), j4 = (await (await echange(entree(h.fin), y)).json()).jeton; await poster('/sortir', j4, {}); verifie('se déconnecter ne touche que cet appareil', (await moi(j4)).status === 401 && (await moi(jeton)).ok); }
  verifie('effacer déconnecte tous les appareils', (await va(S + '/effacer', { method: 'POST', headers: { origin: O, authorization: 'Bearer ' + jeton } })).ok && (await moi(j2)).status === 401 && (await moi(j3)).ok);
  verifie('et le compte effacé quitte le tableau', !(await tab(j3)).some(q => q.nom === 'Côme'));
  let bloque = 0; for (let i = 0; i < 130; i++) if ((await moi('abc')).status === 429) bloque++; verifie('les essais à la chaîne sont freinés', bloque > 0);
} finally { g.close(); g.closeAllConnections(); }
function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
console.log(rates ? rates + ' échec(s)' : 'Tout passe'); process.exit(rates ? 1 : 0);
