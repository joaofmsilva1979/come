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
  verifie('effacer déconnecte tous les appareils', (await va(S + '/effacer', { method: 'POST', headers: { origin: O, authorization: 'Bearer ' + jeton } })).ok && (await moi(j2)).status === 401 && (await moi(j3)).ok);
  let bloque = 0; for (let i = 0; i < 70; i++) if ((await moi('abc')).status === 429) bloque++; verifie('les essais à la chaîne sont freinés', bloque > 0);
} finally { g.close(); g.closeAllConnections(); }
function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
console.log(rates ? rates + ' échec(s)' : 'Tout passe'); process.exit(rates ? 1 : 0);
