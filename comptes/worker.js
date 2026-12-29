// Connexion avec Google. Garde un identifiant brouillé du compte, jamais l'adresse mail, le nom ni la photo.
// Chaque compte contient jusqu'à 8 joueurs : nom, personnage, avancement, cinq scores. Le tableau commun est rangé par mot secret.
// GET /entrer?d=<empreinte>&vers=<page>  ->  Google  ->  GET /retour  ->  page du jeu #entree=<code>  ->  POST /echange  ->  jeton
import { DurableObject } from 'cloudflare:workers';
import { reseau } from '../serveur/reseau.mjs';
const SITE = 'https://joaofmsilva1979.github.io', HEX = /^[0-9a-f]{64}$/, enc = new TextEncoder();
const PAGES = { jeu: '/come/', essai: '/come/essai/' };   // liste fermée : on ne renvoie jamais ailleurs
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), hasard = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const empreinte = async t => hex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const sceau = async (sel, t) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(sel), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(t)));
const b64 = t => btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), deb64 = t => atob(t.replace(/-/g, '+').replace(/_/g, '/'));
const pareil = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

const TAILLE = 40000, entier = (n, max) => Number.isInteger(n) && n > 0 && n <= max, objet = o => !!o && typeof o === 'object' && !Array.isArray(o);
const netNom = s => typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18).trim() : '';
const ID = /^(come|charlie|j[a-z0-9]{1,20})$/, netScore = q => objet(q) && entier(q.score, 9999999) && entier(q.id, 9e15) && /^\d{1,2}-\d{1,2}$/.test(q.niveau) && entier(q.date, 8e15) ? { id: q.id, score: q.score, niveau: q.niveau, date: q.date } : null;
// ce qu'un appareil envoie pour un joueur ; null si quelque chose est tordu
function netJoueur(q) {
  if (!objet(q) || !ID.test(q.id) || !/[\p{L}\p{N}]/u.test(netNom(q.nom)) || !Number.isInteger(q.base) || q.base < 0 || !objet(q.etat) || !objet(q.etat.progres) || !Array.isArray(q.etat.scores)) return null;
  const e = q.etat; return { id: q.id, nom: netNom(q.nom), perso: q.perso === 'charlie' ? 'charlie' : 'come', base: q.base, etat: { progres: e.progres, suite: objet(e.suite) ? e.suite : null, scores: e.scores.slice(0, 5).map(netScore).filter(Boolean), date: entier(e.date, 8e15) ? e.date : 0 } };
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), local = env.LOCAL === 'oui', site = local ? 'http://localhost:8710' : SITE, origine = req.headers.get('origin');
    const cors = { 'access-control-allow-origin': site, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400', vary: 'origin', 'cache-control': 'no-store' };
    const json = (o, status = 200) => Response.json(o, { status, headers: cors });
    const vers = (page, h) => new Response(null, { status: 302, headers: { location: site + (local ? page.replace('/come', '') : page) + '#' + h, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
    if (!env.GOOGLE_ID || !env.GOOGLE_SECRET || !env.SEL) return new Response('Connexion pas encore ouverte', { status: 503 });
    if (req.method === 'OPTIONS') return origine === site ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
    if (!await env.FREIN.get(env.FREIN.idFromName(reseau(req.headers.get('cf-connecting-ip')))).passe()) return json({ erreur: 'trop d’essais' }, 429);

    if (u.pathname === '/entrer' && req.method === 'GET') {
      const d = u.searchParams.get('d') || '', page = u.searchParams.get('vers') || 'jeu'; if (!HEX.test(d) || !Object.hasOwn(PAGES, page)) return new Response('demande refusée', { status: 400 });
      const nonce = hasard(), corps = b64(JSON.stringify({ d, page, nonce, fin: Date.now() + 600000 })), state = corps + '.' + await sceau(env.SEL, 'etat:' + corps);
      const g = new URL(local ? env.FAUX_GOOGLE + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth');
      for (const [k, v] of Object.entries({ client_id: env.GOOGLE_ID, redirect_uri: u.origin + '/retour', response_type: 'code', scope: 'openid', state, nonce, prompt: 'select_account' })) g.searchParams.set(k, v);
      return new Response(null, { status: 302, headers: { location: g.href, 'cache-control': 'no-store' } });
    }

    if (u.pathname === '/retour' && req.method === 'GET') {
      const [corps, s] = (u.searchParams.get('state') || '').split('.'); if (!corps || !s || !pareil(s, await sceau(env.SEL, 'etat:' + corps))) return new Response('demande refusée', { status: 400 });
      const e = JSON.parse(deb64(corps)), page = PAGES[e.page]; if (e.fin < Date.now()) return vers(page, 'refus=delai');
      const code = u.searchParams.get('code'); if (!code) return vers(page, 'refus=annule');
      const r = await fetch(local ? env.FAUX_GOOGLE + '/token' : 'https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: env.GOOGLE_ID, client_secret: env.GOOGLE_SECRET, redirect_uri: u.origin + '/retour', grant_type: 'authorization_code' }) });
      if (!r.ok) return vers(page, 'refus=google');
      // reçu directement de Google en TLS : la signature n'est pas à revérifier (OpenID Connect Core 3.1.3.7), le contenu si
      let q; try { q = JSON.parse(deb64((await r.json()).id_token.split('.')[1])); } catch { return vers(page, 'refus=google'); }
      if (!['https://accounts.google.com', 'accounts.google.com'].includes(q.iss) || q.aud !== env.GOOGLE_ID || q.nonce !== e.nonce || !(q.exp * 1000 > Date.now()) || !q.sub) return vers(page, 'refus=google');
      const id = await sceau(env.SEL, 'compte:google:' + q.sub), ticket = hasard();
      await env.COMPTE.get(env.COMPTE.idFromName(id)).preparer(await empreinte(ticket), e.d); return vers(page, 'entree=' + id + ticket);
    }

    if (origine !== site) return json({ erreur: 'origine refusée' }, 403);
    if (u.pathname === '/echange' && req.method === 'POST') {
      let q; try { q = await req.json(); } catch { q = null; } const m = String(q?.entree || '').match(/^([0-9a-f]{64})([0-9a-f]{64})$/); if (!m || !HEX.test(q.v || '')) return json({ erreur: 'refusé' }, 400);
      const jeton = hasard(), ok = await env.COMPTE.get(env.COMPTE.idFromName(m[1])).entrer(await empreinte(m[2]), await empreinte(q.v), await empreinte(jeton));
      return ok ? json({ jeton: m[1] + jeton }) : json({ erreur: 'refusé' }, 403);
    }
    const j = (req.headers.get('authorization') || '').match(/^Bearer ([0-9a-f]{64})([0-9a-f]{64})$/); if (!j) return json({ erreur: 'refusé' }, 401);
    const compte = env.COMPTE.get(env.COMPTE.idFromName(j[1])), cle = await empreinte(j[2]);
    if (u.pathname === '/moi' && req.method === 'GET') return await compte.connait(cle) ? json({ ok: true, compte: j[1].slice(0, 6) }) : json({ erreur: 'refusé' }, 401);
    if (u.pathname === '/effacer' && req.method === 'POST') { const l = await compte.tables(cle); if (!l) return json({ erreur: 'refusé' }, 401); for (const t of l) await env.TABLEAU.get(env.TABLEAU.idFromName(t)).publier(j[1], []); await compte.effacer(cle); return json({ ok: true }); }
    if (u.pathname === '/joueurs' && req.method === 'GET') { const l = await compte.lire(cle); return l ? json({ joueurs: l }) : json({ erreur: 'refusé' }, 401); }
    if (req.method !== 'POST' || !['/joueur', '/retirer', '/tableau', '/sortir'].includes(u.pathname)) return json({ erreur: 'introuvable' }, 404);
    if (!await compte.connait(cle)) return json({ erreur: 'refusé' }, 401);
    if (Number(req.headers.get('content-length')) > TAILLE) return json({ erreur: 'trop long' }, 413);
    let q; try { const s = await req.text(); if (s.length > TAILLE) return json({ erreur: 'trop long' }, 413); q = JSON.parse(s); } catch { q = null; } if (!objet(q)) return json({ erreur: 'demande refusée' }, 400);
    const publier = async (t, l) => env.TABLEAU.get(env.TABLEAU.idFromName(t)).publier(j[1], l);
    if (u.pathname === '/sortir') { await compte.sortir(cle); return json({ ok: true }); }
    if (u.pathname === '/joueur') { const n = netJoueur(q); if (!n) return json({ erreur: 'demande refusée' }, 400); const r = await compte.garder(n); return json(r, r.rev ? 200 : 409); }
    if (u.pathname === '/retirer') { if (!ID.test(q.id)) return json({ erreur: 'demande refusée' }, 400); const { tables, lignes } = await compte.retirer(q.id); for (const t of tables) await publier(t, lignes); return json({ ok: true }); }
    // le nom et les points viennent du compte lui-même : personne n'écrit la ligne d'un autre
    if (!HEX.test(q.table || '')) return json({ erreur: 'demande refusée' }, 400);
    const t = await sceau(env.SEL, 'tableau:' + q.table), { lignes, quitte } = await compte.rejoindre(t); for (const v of quitte) await publier(v, []); return json({ lignes: await publier(t, lignes) });
  },
};

// Un compte. Les codes ne sont gardés que sous forme d'empreintes : lire le stockage ne permet pas d'entrer.
export class Compte extends DurableObject {
  async preparer(ticket, d) { await this.ctx.storage.put('ticket', { ticket, d, fin: Date.now() + 120000 }); await this.ctx.storage.setAlarm(Date.now() + 125000); }
  async entrer(ticket, d, cle) {
    const t = await this.ctx.storage.get('ticket'); if (!t || t.ticket !== ticket) return false;
    await this.ctx.storage.delete('ticket'); if (t.fin < Date.now() || t.d !== d) return false;   // une seule fois, et seulement pour l'appareil qui l'a demandé
    await this.ctx.storage.put('cles', [...(await this.ctx.storage.get('cles') || []), cle].slice(-10)); return true;
  }
  async connait(cle) { return (await this.ctx.storage.get('cles') || []).includes(cle); }
  async sortir(cle) { await this.ctx.storage.put('cles', (await this.ctx.storage.get('cles') || []).filter(k => k !== cle)); }
  async joueurs() { return [...(await this.ctx.storage.list({ prefix: 'j:' })).values()]; }
  async lire(cle) { return await this.connait(cle) ? this.joueurs() : null; }
  // un appareil n'écrase que la version qu'il a vue ; sinon il reçoit l'autre et décide
  async garder(q) {
    const l = await this.joueurs(), la = l.find(x => x.id === q.id); if ((la ? la.rev : 0) !== q.base) return { joueur: la || null };
    if (!la && l.length >= 8) return { plein: true }; const { base, ...n } = q; await this.ctx.storage.put('j:' + q.id, { ...n, rev: base + 1 }); return { rev: base + 1 };
  }
  async lignes() { return (await this.joueurs()).map(q => { const m = [...q.etat.scores].sort((a, b) => b.score - a.score)[0]; return m && { nom: q.nom, score: m.score, niveau: m.niveau, date: m.date }; }).filter(Boolean); }
  async retirer(id) { await this.ctx.storage.delete('j:' + id); return { tables: await this.ctx.storage.get('tables') || [], lignes: await this.lignes() }; }
  async rejoindre(t) { const l = [t, ...(await this.ctx.storage.get('tables') || []).filter(x => x !== t)]; await this.ctx.storage.put('tables', l.slice(0, 3)); return { lignes: await this.lignes(), quitte: l.slice(3) }; }
  async tables(cle) { return await this.connait(cle) ? await this.ctx.storage.get('tables') || [] : null; }
  async effacer(cle) { if (!await this.connait(cle)) return false; await this.ctx.storage.deleteAll(); return true; }
  async alarm() { await this.ctx.storage.delete('ticket'); }
}

// Un tableau par mot secret : les meilleurs scores de chaque compte qui connaît le mot
export class Tableau extends DurableObject {
  async publier(compte, lignes) {
    const l = await this.ctx.storage.list({ prefix: 'c:' }), k = 'c:' + compte;
    if (!lignes.length) { if (l.delete(k)) await this.ctx.storage.delete(k); } else if (l.has(k) || l.size < 100) { l.set(k, lignes); await this.ctx.storage.put(k, lignes); }
    return [...l].flatMap(([c, x]) => x.map(q => ({ ...q, moi: c === k }))).sort((a, b) => b.score - a.score).slice(0, 50);
  }
}

// 120 demandes par minute et par réseau : une famille entière sur le même wifi
export class Frein extends DurableObject {
  async passe() {
    const n = ((await this.ctx.storage.get('n')) || 0) + 1; if (n > 120) return false;
    if (n === 1) await this.ctx.storage.setAlarm(Date.now() + 60000);
    await this.ctx.storage.put('n', n); return true;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
