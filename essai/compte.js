'use strict';
// Connexion Google. Tout est d'abord gardé sur l'appareil ; le serveur suit dès qu'il y a du réseau, et le jeu marche sans lui.
const Compte = (() => {
  const SERVEUR = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://localhost:8788' : 'https://come-comptes.joaofmsilva1979.workers.dev';
  const lis = (k, d) => { try { return JSON.parse(lireCle(k)) ?? d; } catch (e) { return d; } }, hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = b => crypto.subtle.digest('SHA-256', b);
  let jeton = lireCle('essai-compte'), synchro = lis('essai-synchro', {}), retires = lis('essai-retires', []);   // synchro[joueur] = { rev : version vue sur le serveur, sale : à envoyer, date }
  let sans = false, occupe = false, enCours = false, prochain = 0, voulu = false, note = '';
  const noter = () => { ecrireCle('essai-synchro', JSON.stringify(synchro)); ecrireCle('essai-retires', JSON.stringify(retires)); }, libre = () => etat === 'titre' || etat === 'scores';
  async function demander(chemin, corps) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 10000), h = jeton ? { authorization: 'Bearer ' + jeton } : {};
    try { return await fetch(SERVEUR + chemin, corps === undefined ? { headers: h, signal: c.signal } : { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify(corps), signal: c.signal }); } finally { clearTimeout(t); }
  }

  // ---------- Avancement ----------
  const scoresDe = id => scores.filter(q => deQui(q) === id).sort((a, b) => b.score - a.score).slice(0, 5);
  const etatDe = id => ({ progres: lireProgres(cleDe(CLE_PROGRES, id)), suite: lis(cleDe('essai-suite', id), null), scores: scoresDe(id).map(({ id, score, niveau, date }) => ({ id, score, niveau, date })), date: synchro[id]?.date || 0 });
  const poids = e => { const p = Album.propre(e.progres); return [Album.total(p, NIVEAUX), Album.possedees(p), p.gestes.length, p.ouvert, p.poch, e.date || 0]; };
  const plusLoin = (a, b) => { const x = poids(a), y = poids(b), i = x.findIndex((v, k) => v !== y[k]); return i >= 0 && x[i] > y[i]; };
  function marquer(id = joueur) { if (!id) return; synchro[id] = { rev: 0, ...synchro[id], sale: true, date: Date.now() }; noter(); prochain = Math.max(prochain, Date.now() + 4000); }
  function poserScores(id, liste) {
    const vus = new Map(); for (const q of liste) if (q && q.score > 0 && NIVEAUX.some(N => N.id === q.niveau) && !(vus.get(q.id)?.score >= q.score)) vus.set(q.id, { id: q.id, heros: persoDe(id), joueur: id, nom: JOUEURS[id], score: q.score, niveau: q.niveau, date: q.date });
    scores = [...scores.filter(q => deQui(q) !== id), ...[...vus.values()].sort((a, b) => b.score - a.score).slice(0, 5)].sort((a, b) => b.score - a.score); ecrireCle(CLE, JSON.stringify(scores));
  }
  function adopter(q) {
    const id = q.id; JOUEURS[id] = netNom(q.nom); PERSOS[id] = q.perso === 'charlie' ? 'charlie' : 'come'; garderJoueurs();
    ecrireCle(cleDe(CLE_PROGRES, id), JSON.stringify(Album.propre(q.etat.progres))); ecrireCle(cleDe('essai-suite', id), q.etat.suite ? JSON.stringify(q.etat.suite) : null); poserScores(id, q.etat.scores);
    synchro[id] = { rev: q.rev, sale: false, date: q.etat.date }; noter(); if (id === joueur) rechargerJoueur();
  }
  // joué des deux côtés : on garde l'avancement qui va le plus loin, et les scores des deux
  function fusionner(q) {
    const moi = etatDe(q.id), garde = plusLoin(moi, q.etat) ? moi : q.etat;
    adopter({ ...q, etat: { ...garde, scores: [...q.etat.scores, ...moi.scores] } }); synchro[q.id].sale = true; noter();
  }
  function renommer(a, b) {
    for (const k of [CLE_PROGRES, 'essai-suite']) { ecrireCle(cleDe(k, b), lireCle(cleDe(k, a))); ecrireCle(cleDe(k, a), null); } for (const q of scores) if (deQui(q) === a) q.joueur = b; ecrireCle(CLE, JSON.stringify(scores));
    JOUEURS[b] = JOUEURS[a]; PERSOS[b] = PERSOS[a]; delete JOUEURS[a]; delete PERSOS[a]; garderJoueurs(); synchro[b] = { rev: 0, sale: true, date: synchro[a]?.date || 0 }; delete synchro[a]; noter(); if (joueur === a) { joueur = b; ecrireCle('essai-joueur', b); }
  }
  async function envoyer(id) {
    const s = synchro[id] = { rev: 0, date: 0, ...synchro[id], sale: false }; let r;
    try { r = await demander('/joueur', { id, nom: JOUEURS[id], perso: PERSOS[id], base: s.rev, etat: etatDe(id) }); } catch (e) { s.sale = true; noter(); throw e; }
    if (synchro[id] !== s && !synchro[id]) return true;   // effacé pendant l'envoi
    if (r.ok) { synchro[id].rev = (await r.json()).rev; noter(); return true; }
    synchro[id].sale = true; noter(); if (r.status === 401) return perdu(); return false;
  }
  function perdu() { jeton = null; ecrireCle('essai-compte', null); note = 'Ta connexion a expiré. Reconnecte-toi, rien n’est perdu.'; return false; }

  // une passe complète sur l'écran titre ; en pleine partie on envoie seulement, on ne change rien sous les pieds du joueur
  async function passe() {
    for (const id of [...retires]) { const r = await demander('/retirer', { id }); if (r.status === 401) return perdu(); if (!r.ok) return false; retires = retires.filter(x => x !== id); noter(); }
    if (libre()) {
      const r = await demander('/joueurs'); if (r.status === 401) return perdu(); if (!r.ok) return false; const la = (await r.json()).joueurs;
      if (libre()) {
        for (const q of la) {
          if (retires.includes(q.id)) continue;
          if (!PERSOS[q.id]) { const meme = Object.keys(PERSOS).find(k => !synchro[k]?.rev && memeNom(JOUEURS[k], q.nom)); if (meme) renommer(meme, q.id); }
          if (!PERSOS[q.id]) adopter(q); else if (q.rev > (synchro[q.id]?.rev || 0)) { if (synchro[q.id]?.rev && !synchro[q.id].sale) adopter(q); else fusionner(q); }
        }
        for (const id of Object.keys(PERSOS)) if (synchro[id]?.rev && !la.some(q => q.id === id)) { delete synchro[id]; noter(); oublierJoueur(id); }   // effacé depuis un autre appareil
      }
    }
    let bien = true; for (const id of Object.keys(PERSOS)) if (!synchro[id]?.rev || synchro[id].sale) { bien = await envoyer(id) && bien; if (!jeton) return false; }
    await lireTableau(); return bien;
  }
  async function lireTableau() {
    if (Ligne.code.length < 8) { poserTableau([]); if (lireCle('essai-au-tableau') && (await demander('/tableau', { table: null })).ok) ecrireCle('essai-au-tableau', null); return; }   // mot retiré : on quitte aussi le tableau
    // l'empreinte lente du mot, brouillée une fois de plus : ce serveur ne connaît ni le mot ni la salle de défi
    ecrireCle('essai-au-tableau', '1'); const code = Ligne.code, r = await demander('/tableau', { table: hex(await sha(new Uint8Array([...new Uint8Array(await empreinte(code)), 116]))) }); if (r.ok && code === Ligne.code) poserTableau((await r.json()).lignes.filter(q => !q.moi));
  }
  async function synchroniser() {
    if (!jeton || enCours) return; enCours = true; voulu = false; let bien = false;
    try { bien = await passe(); if (!bien && jeton && libre()) bien = await passe(); } catch (e) { /* pas de réseau : on réessaie plus tard */ }
    prochain = Date.now() + (bien ? 0 : 30000); enCours = occupe = false;
  }
  setInterval(() => { if (jeton && !document.hidden && Date.now() > prochain && (voulu || retires.length || Object.values(synchro).some(q => q.sale))) synchroniser(); }, 1000);
  const relancer = () => { voulu = true; prochain = 0; }; addEventListener('online', relancer); document.addEventListener('visibilitychange', () => { if (!document.hidden) relancer(); });

  // ---------- Connexion ----------
  function ouvrir() { montrer(); $('joueurs').classList.remove('ouvert'); $('connexion').classList.add('ouvert'); }
  function montrer() { $('connexion-note').textContent = note || 'Avec Google, ton nom, tes étoiles et ton album te suivent sur tous tes appareils. Ce n’est pas obligatoire.'; $('connexion-google').disabled = false; }
  function echec(t) { note = t; montrer(); }
  // Google arrête chez lui une personne non inscrite, sans la renvoyer ici : au retour, on explique qu'une connexion commencée n'est pas finie
  const PASFINI = 'La connexion n’est pas allée au bout. Réessaie, ou joue sans te connecter.';
  async function entrer() {
    $('connexion-google').disabled = true; $('connexion-note').textContent = 'Un instant…';
    // on vérifie d'abord que le serveur répond : dans l'appli installée, une page d'erreur n'a pas de bouton retour
    try { const r = await demander('/moi'); if (r.status !== 401) { echec(r.status === 429 ? 'Trop d’essais. Attends une minute.' : 'La connexion ne répond pas. Réessaie plus tard.'); return; } } catch (e) { echec('Pas de réseau. Vérifie ton wifi, puis réessaie.'); return; }
    const v = hex(crypto.getRandomValues(new Uint8Array(32))); ecrireCle('essai-entree', v); if (lireCle('essai-entree') !== v) { echec('Ce navigateur refuse de garder ta connexion. Sors de la navigation privée.'); return; }
    location.href = SERVEUR + '/entrer?vers=' + (location.pathname.endsWith('/essai/') ? 'essai' : 'jeu') + '&d=' + hex(await sha(new TextEncoder().encode(v)));
    setTimeout(() => { if (!jeton && lireCle('essai-entree') === v) echec(PASFINI); }, 5000);   // la page de Google s'est refermée sans nous recharger
  }
  async function revenir(h) {
    const v = lireCle('essai-entree'), entree = h.get('entree'); ecrireCle('essai-entree', null);
    if (h.get('refus')) { echec(h.get('refus') === 'annule' ? 'Connexion annulée.' : 'Google n’a pas répondu comme prévu. Réessaie.'); return; } if (!v) { echec('Rouvre le jeu avec son icône, puis reconnecte-toi.'); return; }
    let r; try { r = await demander('/echange', { entree, v }); } catch (e) { echec('Le réseau a coupé. Réessaie.'); return; } if (!r.ok) { echec('Connexion refusée. Réessaie.'); return; }
    const neuf = (await r.json()).jeton, id = neuf.slice(0, 64); if (lireCle('essai-compte-id') && lireCle('essai-compte-id') !== id) { vider(); for (const j of Object.keys(PERSOS)) oublierJoueur(j); synchro = {}; retires = []; }   // un autre compte : ses joueurs remplacent ceux d'avant
    jeton = neuf; note = ''; ecrireCle('essai-sans', null); ecrireCle('essai-compte', jeton); ecrireCle('essai-compte-id', id);
  }
  function vider() { try { for (const k of Object.keys(localStorage)) if (/^essai-(scores|amis|joueurs?|range|suite|progres|synchro|retires|tableau|au-tableau|compte|compte-id|entree)(:|$)/.test(k)) localStorage.removeItem(k); } catch (e) { /* stockage refusé */ } }
  async function sortir(sur) {
    if (!jeton) { sans = false; ouvrir(); return ''; } if (Object.values(synchro).some(q => q.sale) || retires.length) { await synchroniser(); if (!sur && (Object.values(synchro).some(q => q.sale) || retires.length)) return 'Pas encore sauvegardé : touche encore pour changer quand même'; }
    try { await demander('/sortir', {}); } catch (e) { /* l'appareil oublie sa clé de toute façon */ } vider(); location.reload(); return '';
  }
  async function effacer() {
    while (enCours) await new Promise(f => setTimeout(f, 100)); enCours = true;   // aucune synchronisation pendant l'effacement
    try { const r = await demander('/effacer', {}); if (r.ok) { vider(); location.reload(); return ''; } enCours = false; if (r.status === 401) { perdu(); note = 'Rien n’est effacé : reconnecte-toi, puis recommence.'; ouvrir(); return ''; } } catch (e) { /* pas de réseau */ }
    enCours = false; return 'Pas effacé : il faut du réseau';
  }
  async function demarrer() {
    const h = new URLSearchParams(location.hash.slice(1)); occupe = !!jeton; if (h.get('entree') || h.get('refus')) { history.replaceState(null, '', location.pathname + location.search); occupe = true; await revenir(h); }
    const bouton = (id, f) => { let sur = 0; const texte0 = $(id).textContent; $(id).addEventListener('click', async () => { $(id).blur(); const t = await f(sur); if (t) { $(id).textContent = t; clearTimeout(sur); sur = setTimeout(() => { sur = 0; $(id).textContent = texte0; }, 6000); } }); };
    $('connexion-google').addEventListener('click', () => { audio(); entrer(); }); $('connexion-sans').addEventListener('click', () => { audio(); sans = true; note = ''; ecrireCle('essai-sans', '1'); ecrireCle('essai-entree', null); $('connexion').classList.remove('ouvert'); });
    bouton('compte-changer', sortir); bouton('compte-effacer', sur => sur ? effacer() : 'Sûr ? Touche encore : tous les joueurs du compte sont effacés');
    addEventListener('pageshow', e => { if (e.persisted) { if (!jeton && lireCle('essai-entree')) echec(PASFINI); else montrer(); } });   // retour arrière depuis la page de Google
    if (!jeton) { if (!note && lireCle('essai-entree')) echec(PASFINI); sans = !note && lireCle('essai-sans') === '1'; occupe = false; return; }   // choix gardé : on ne redemande pas à chaque ouverture
    setTimeout(() => { occupe = false; }, 3500); synchroniser();
  }
  return { demarrer, marquer, ouvrir, relancer, pret: () => !!jeton || sans, attend: () => occupe, connecte: () => !!jeton, retirer(id) { if (synchro[id]?.rev) retires.push(id); delete synchro[id]; noter(); } };
})();
