'use strict';
// Ce qui donne envie de revenir : étoiles, pochettes, album, ballons. Rien ne s'achète, rien ne se perd.
const Album = (() => {
  const NOMS_DIFF = ['Facile', 'Moyen', 'Difficile'], MEDAILLES = 100, ECHANGE = 5;
  // [identifiant, nom, phrase, atlas ou décor, pose] ; brillante = jamais dans une pochette, elle se mérite
  const VIGNETTES = [
    ['come', 'Côme', 'Le roi du jongle', 'come', 'jongleTete'], ['charlie', 'Charlie', 'Toujours là pour une passe', 'charlie', 'frappe'], ['papa', 'Papa', 'Né prêt, dit-il', 'autres', 'papa_pret'], ['maman', 'Maman', 'Arrête tout, même les bêtises', 'autres', 'maman_pret'], ['mamie', 'Mamie', 'Toujours une bouteille d’eau', 'autres', 'mamie_eau'],
    ['jim', 'Jim', 'Spécialiste du tacle', 'autres', 'jim_face'], ['michael', 'Michael', 'Court d’abord, réfléchit après', 'autres', 'michael_face'], ['simon', 'Simon', 'Glisse mieux qu’il ne court', 'autres', 'simon_face'], ['chino', 'Chino', 'Un taureau en crampons', 'autres', 'chino_face'], ['wick', 'John Wick', 'Recule… pour mieux foncer', 'autres', 'wick_face'],
    ['dwight', 'Dwight', 'Carton d’abord, sifflet ensuite', 'autres', 'dwight_face'], ['joao', 'Grand arbitre', 'Il a tout vu. Vraiment tout.', 'autres', 'joao_face'], ['mbappe', 'Mbappé', 'Déjà passé', 'autres', 'mbappe_course1'], ['lamine', 'Lamine', 'Saute par-dessus les tirs', 'autres', 'lamine_debout'], ['ronaldo', 'Ronaldo', 'Atterrit toujours bruyamment', 'autres', 'ronaldo_debout'],
    ['route', 'Le bus', 'Terminus : la finale', 'route'], ['parvis', 'Le parvis', 'Des nacelles et des toits', 'parvis'], ['stade', 'Le stade de Paris', 'Le premier grand match', 'stade'], ['barcelone', 'Barcelone', 'Ne reste pas sur place !', 'barcelone'], ['carnaval', 'Le carnaval', 'Entre dans le canon', 'carnaval'],
    ['madrid', 'Madrid', 'Attention aux gants géants', 'madrid'], ['hante', 'Le stade hanté', 'Ne leur tourne pas le dos', 'hante'], ['ciel', 'Les nuages', 'Tout en haut', 'ciel'], ['lisbonne', 'Lisbonne', 'Là où tout se joue', 'lisbonne'],
    ['b-come', 'Le retourné', 'Il l’a vraiment fait', 'come', 'retourne1'], ['b-charlie', 'La victoire', 'Et la danse qui va avec', 'charlie', 'victoire'], ['b-papa', 'Papa s’envole', 'La photo qu’il montre à tout le monde', 'autres', 'papa_plongeG'], ['b-maman', 'Maman décolle', 'Aucune balle ne passe', 'autres', 'maman_saut'], ['b-mamie', 'Le bisou', 'Devant tout le stade', 'autres', 'mamie_bisou'], ['b-or', 'Le Ballon d’Or', 'Enfin à la maison', 'or'],
  ].map(([id, nom, mot, src, pose]) => ({ id, nom, mot, src, pose, brillante: id.startsWith('b-') }));
  const BALLONS = [[0, 'Classique', '#fff'], [8, 'De feu', '#ff8a3d'], [16, 'De glace', '#8fe3ff'], [24, 'Arc-en-ciel', 'arc'], [30, 'En or', '#ffc61a']];
  // gestes à découvrir : [nom, touches, indice donné tant qu'il est inconnu]
  const GESTES = { pont: ['Petit pont', '▶ ▶', 'Dans les règles du jeu'], roulette: ['La roulette', '▶ ◀ ▶', 'Zidane en était le roi : il tournait…'], tonnerre: ['Le tonnerre', '◀ ▶ TIR', 'Prends de l’élan en arrière, puis frappe'], perilleux: ['Le saut périlleux', '◀ ▶ SAUT', 'Même élan, mais vers le ciel'], sombrero: ['Le sombrero', 'SAUT SAUT', 'Encore un saut, juste au-dessus de lui'] };
  const entier = (v, max = 1e6) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0;
  // relit une sauvegarde, même abîmée ou d'une vieille version
  function propre(q) {
    q = q && typeof q === 'object' ? q : {}; const niv = {}, vig = {}; if (q.niv && typeof q.niv === 'object') for (const [k, v] of Object.entries(q.niv)) if (v && typeof v === 'object') niv[k] = { fini: !!v.fini, propre: !!v.propre, dur: !!v.dur, sec: Array.isArray(v.sec) ? v.sec.filter(s => typeof s === 'string') : [] };
    if (q.vig && typeof q.vig === 'object') for (const v of VIGNETTES) if (entier(q.vig[v.id])) vig[v.id] = entier(q.vig[v.id]);
    return { ouvert: entier(q.ouvert, 99), niv, vig, poch: entier(q.poch), med: entier(q.med), jour: q.jour || '', tirs: q.tirs || '', vic: entier(q.vic, 999), diff: [0, 1, 2].includes(q.diff) ? q.diff : 1, ballon: entier(q.ballon, BALLONS.length - 1), recit: !!q.recit, anniv: q.anniv || '', gestes: Array.isArray(q.gestes) ? Object.keys(GESTES).filter(g => q.gestes.includes(g)) : [], cadeau: entier(q.cadeau, 9999) };
  }
  const possedees = p => Object.keys(p.vig).length, doubles = p => Object.values(p.vig).reduce((s, n) => s + n - 1, 0);
  const etoiles = (p, N) => { const q = p.niv[N.id]; return q ? [q.fini, q.sec.length >= N.secrets, q.propre, q.dur] : [false, false, false, false]; };
  const total = (p, L) => L.reduce((s, N) => s + etoiles(p, N).filter(Boolean).length, 0);
  // fin d'un niveau : ce qui est nouveau rapporte une pochette, les médailles remplissent la jauge
  function finNiveau(p, L, n, { secrets, morts, diff, medailles }) {
    const N = L[n], avant = etoiles(p, N), q = p.niv[N.id] || (p.niv[N.id] = { fini: false, propre: false, dur: false, sec: [] });
    q.fini = true; q.propre = q.propre || morts === 0; q.dur = q.dur || diff === 2; q.sec = [...new Set([...q.sec, ...secrets])];
    p.ouvert = Math.max(p.ouvert, Math.min(L.length - 1, n + 1));
    const apres = etoiles(p, N), neuves = apres.map((v, i) => v && !avant[i]), m = p.med + medailles, jauge = Math.floor(m / MEDAILLES), gain = neuves.filter(Boolean).length + jauge;
    p.med = m % MEDAILLES; p.poch += gain; return { apres, neuves, gain, jauge };
  }
  function tirage(p, hasard, neuve) {
    const l = VIGNETTES.filter(v => !v.brillante && (!neuve || !p.vig[v.id])); return l[Math.min(l.length - 1, Math.floor(hasard() * l.length))];
  }
  const manque = p => VIGNETTES.some(v => !v.brillante && !p.vig[v.id]);
  // ce qu'il faut faire pour chaque brillante : [objectif, fait, à faire]
  function exploit(p, L, id) {
    const n = i => L.filter(N => etoiles(p, N)[i]).length, t = L.length;
    return { 'b-charlie': [`Finis les ${t} niveaux`, n(0), t], 'b-come': ['Découvre tous les gestes secrets', p.gestes.length, Object.keys(GESTES).length], 'b-papa': ['Gagne aux tirs au but, trois jours différents', Math.min(3, p.vic), 3], 'b-maman': ['Finis chaque niveau sans retour au drapeau', n(2), t], 'b-mamie': ['Trouve tous les secrets de chaque niveau', n(1), t], 'b-or': ['Finis chaque niveau en difficile', n(3), t] }[id];
  }
  const meritees = (p, L) => VIGNETTES.filter(v => { if (!v.brillante || p.vig[v.id]) return false; const [, a, b] = exploit(p, L, v.id); return a >= b; });
  // une vignette par pochette : les six premières sont toutes nouvelles ; ensuite c'est la chance, ou l'échange
  function ouvrir(p, hasard = Math.random) {
    if (!p.poch) return null; p.poch--;
    const v = tirage(p, hasard, manque(p) && possedees(p) < 6), neuve = !p.vig[v.id]; p.vig[v.id] = (p.vig[v.id] || 0) + 1; return [{ v, neuve }];
  }
  function echanger(p, hasard = Math.random) {
    if (doubles(p) < ECHANGE || !manque(p)) return null;
    for (let i = 0; i < ECHANGE; i++) { const k = Object.keys(p.vig).sort((a, b) => p.vig[b] - p.vig[a])[0]; p.vig[k]--; }
    const v = tirage(p, hasard, true); p.vig[v.id] = 1; return [{ v, neuve: true }];
  }
  const jour = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  function cadeauDuJour(p, d) { if (p.jour === jour(d)) return false; p.jour = jour(d); p.poch++; return true; }
  // le 29 décembre à chaque nouvelle ouverture ce jour-là ; jusqu'au 5 janvier pour qui n'a pas encore soufflé
  function anniversaire(p, d) {
    const j = d.getDate(), m = d.getMonth(), an = m === 0 ? d.getFullYear() - 1 : d.getFullYear(); if (!((m === 11 && j >= 29) || (m === 0 && j <= 5))) return 0;
    if (m === 11 && j === 29 ? p.anniv === jour(d) : p.cadeau === an) return 0; return an;
  }
  return { GESTES, NOMS_DIFF, VIGNETTES, BALLONS, MEDAILLES, ECHANGE, propre, possedees, doubles, etoiles, total, finNiveau, ouvrir, echanger, manque, exploit, meritees, cadeauDuJour, anniversaire, jour };
})();
if (typeof module !== 'undefined') module.exports = Album;

// ---------- Écrans (navigateur seulement ; jeu.js fournit le dessin) ----------
const CLE_PROGRES = 'essai-progres';
const JOUEURS = {}, PERSOS = {}, CLE_JOUEURS = 'essai-joueurs', JOUEURS_MAX = 8, lireCle = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, ecrireCle = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* stockage refusé */ } };
// v16, v18, v20, v22, puis v25 : tout le monde repart de zéro, une seule fois par numéro, compte compris (le serveur fait pareil, voir REMISE) ; son et mot secret restent
if (typeof localStorage !== 'undefined' && lireCle('essai-remise') !== '28') { try { for (const k of Object.keys(localStorage)) if (/^essai-(scores|amis|joueurs?|range|regles|suite|progres|synchro|retires|tableau|au-tableau|compte|compte-id|entree|sans)(:|$)/.test(k)) localStorage.removeItem(k); } catch (e) { /* stockage refusé */ } ecrireCle('essai-remise', '28'); }
// joueurs du compte : un nom et un personnage ; « come » et « charlie » gardent leur place aux tirs au but
const netNom = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18).trim(), memeNom = (a, b) => [a, b].map(s => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()).reduce((x, y) => x === y);
const persoDe = j => PERSOS[j] || (j === 'charlie' ? 'charlie' : 'come'), idDe = nom => memeNom(nom, 'Côme') ? 'come' : memeNom(nom, 'Charlie') ? 'charlie' : 'j' + Date.now().toString(36);
function garderJoueurs() { ecrireCle(CLE_JOUEURS, JSON.stringify(Object.keys(PERSOS).map(id => ({ id, nom: JOUEURS[id], perso: PERSOS[id] })))); }
if (typeof localStorage !== 'undefined') try { for (const q of JSON.parse(lireCle(CLE_JOUEURS)) || []) if (/^(come|charlie|j[a-z0-9]{1,20})$/.test(q.id) && netNom(q.nom)) { JOUEURS[q.id] = netNom(q.nom); PERSOS[q.id] = q.perso === 'charlie' ? 'charlie' : 'come'; } } catch (e) { /* illisible */ }
// jusqu'à la v22, Côme et Charlie étaient là d'office : on garde ceux qui ont joué
if (typeof localStorage !== 'undefined') for (const [j, nom] of [['come', 'Côme'], ['charlie', 'Charlie']]) if (!PERSOS[j] && (lireCle('essai-joueur') === j || lireCle(CLE_PROGRES + ':' + j))) { JOUEURS[j] = nom; PERSOS[j] = j; garderJoueurs(); }
// chacun a son album et sa partie en cours ; null = on ne sait pas encore qui joue
let joueur = typeof localStorage !== 'undefined' && JOUEURS[lireCle('essai-joueur')] ? lireCle('essai-joueur') : null;
const cleDe = (k, j = joueur) => k + ':' + j;
function lireProgres(k) { try { return Album.propre(JSON.parse(lireCle(k))); } catch (e) { return Album.propre(null); } }   // illisible : on repart de zéro
let progres = typeof localStorage !== 'undefined' && joueur ? lireProgres(cleDe(CLE_PROGRES)) : Album.propre(null);
function garderProgres() { if (joueur) { ecrireCle(cleDe(CLE_PROGRES), JSON.stringify(progres)); Compte.marquer(); } montrerAlbum(); }
let zones = [], ecranT = 0, gain = null, pochette = null, zoom = null, fete = null, etoileVue = null;
function aller(e) { etat = e; ecranT = 0; zones = []; zoom = null; }
function toucherEcran(p) {
  if (ecranT < 0.3) return; if (!p) { const z = zones.find(q => q.defaut); if (z) z.f(); return; }
  for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; if (p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y < z.y + z.h) { z.f(); return; } }
}
const zoneTactile = (x, y, w, h, f, defaut = false) => zones.push({ x, y, w, h, f, defaut });
function plaque(x, y, w, h, coul, bord = '#fff', r = 22) { ctx.fillStyle = coul; ctx.strokeStyle = bord; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke(); }
function bouton(x, y, w, h, t, f, { coul = '#12263f', encre = IVOIRE, s = 26, defaut = false } = {}) { plaque(x, y, w, h, coul, '#fff', h / 2); ctx.font = `900 ${s}px system-ui,-apple-system,sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = encre; ctx.fillText(t, x + w / 2, y + h / 2 + s * 0.35); zoneTactile(x, y, w, h, f, defaut); }
const ROUGE = '#e8352f', OR = { coul: '#ffc61a', encre: '#1d1026' };
const retourMenu = () => bouton(SL + 24, 24, 150, 58, '◀ Menu', () => { SONS.toc(); aller('titre'); }, { s: 24 });
const s = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
function peau() { const c = Album.BALLONS[progres.ballon][2]; return c === 'arc' ? `hsl(${performance.now() / 8 % 360} 95% 66%)` : c; }

// parties d'avant l'album : les niveaux déjà atteints restent ouverts
function reprendreAcquis() { const v = [suite ? suite.n : 0, ...scores.filter(q => (q.joueur || q.heros) === joueur).map(q => Math.min(NIVEAUX.length - 1, NIVEAUX.findIndex(N => N.id === q.niveau) + 1))]; progres.ouvert = Math.min(NIVEAUX.length - 1, Math.max(progres.ouvert, ...v)); }
const aOuvrir = () => progres.poch + Album.meritees(progres, NIVEAUX).length;
// les brillantes gagnées passent avant les pochettes
function decouvrir(puis) { const v = Album.meritees(progres, NIVEAUX)[0]; if (v) { progres.vig[v.id] = 1; dechirer(puis, [{ v, neuve: true }]); } else dechirer(puis); }
function montrerAlbum() { const b = document.getElementById('ouvrir-album'); if (!b) return; b.firstChild.data = `Album ${Album.possedees(progres)}/${Album.VIGNETTES.length}`; b.lastChild.textContent = Album.meritees(progres, NIVEAUX).length ? 'Une brillante t’attend !' : progres.poch ? `${s(progres.poch, 'pochette')} à ouvrir !` : 'vignettes et ballons'; b.classList.toggle('cadeau', aOuvrir() > 0); }

function choisirNiveau(n) {
  heros = heros === 'charlie' ? 'charlie' : 'come'; partie = Date.now(); bilan = { secrets: 0, buts: 0 }; const f = () => lancer(n, { diff: progres.diff });
  if (n === 0 && !progres.recit) { progres.recit = true; garderProgres(); raconter('debut', f); } else f();
}
function ecranNiveaux(now) {
  zones = []; fond('stade', 540); voile(0.5); texte('Choisis ton niveau', W / 2, 66, 46, JAUNE); retourMenu();
  for (const [i, t] of Album.NOMS_DIFF.entries()) { const l = 190, x = W / 2 + (i - 1) * (l + 14) - l / 2; bouton(x, 92, l, 56, t, () => { SONS.toc(); progres.diff = i; garderProgres(); }, progres.diff === i ? OR : {}); }
  texte(['Adversaires calmes, un brassard à chaque niveau.', 'Chaque adversaire a son geste. À toi de le lire.', 'Plus vif, plus rusé : une quatrième étoile à gagner.'][progres.diff], W / 2, 184, 24);
  const l = Math.min(390, (W - SL - SR - 100) / 3), h = 142, X = W / 2 - (l * 3 + 32) / 2;
  NIVEAUX.forEach((N, n) => {
    const x = X + (n % 3) * (l + 16), y = 202 + Math.floor(n / 3) * (h + 14), ouvert = n <= progres.ouvert, e = Album.etoiles(progres, N), prochain = n === progres.ouvert && !e[0], q = progres.niv[N.id];
    ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, l, h, 22); ctx.clip(); const F = IMG[N.decor] || peindre(N.decor); if (F.naturalWidth || F.width) ctx.drawImage(F, 420, 90, 900, 900 * h / l, x, y, l, h); ctx.fillStyle = ouvert ? 'rgba(18,20,50,.42)' : 'rgba(18,20,50,.86)'; ctx.fillRect(x, y, l, h); ctx.restore();
    ctx.lineWidth = prochain ? 8 + Math.sin(now / 200) * 3 : 4; ctx.strokeStyle = prochain ? JAUNE : '#fff'; ctx.beginPath(); ctx.roundRect(x, y, l, h, 22); ctx.stroke();
    if (!ouvert) { texte(N.id, x + l / 2, y + 66, 40, '#9fb0c8'); texte('Finis le niveau d’avant', x + l / 2, y + 104, 20, '#9fb0c8'); return; }
    texte(N.id, x + 20, y + 44, 34, JAUNE, 'left'); let c = 25; ctx.font = `900 ${c}px system-ui`; c = Math.min(c, c * (l - 40) / ctx.measureText(N.nom).width); texte(N.nom, x + 20, y + 80, c, IVOIRE, 'left');
    for (let i = 0; i < 4; i++) { etoile(x + 36 + i * 42, y + 113, 19, ENCRE); etoile(x + 36 + i * 42, y + 113, 14, e[i] ? i === 3 ? '#ff7a4d' : JAUNE : 'rgba(255,255,255,.28)'); }
    texte(prochain ? 'JOUER ▶' : `secrets ${Math.min(N.secrets, q ? q.sec.length : 0)}/${N.secrets}`, x + l - 20, y + 42, prochain ? 28 : 20, prochain ? JAUNE : IVOIRE, 'right');
    zoneTactile(x, y, l, h, () => { SONS.drapeau(); choisirNiveau(n); }, n === progres.ouvert);
  });
  texte(`★ ${Album.total(progres, NIVEAUX)}/${NIVEAUX.length * 4}`, W - SR - 30, 64, 34, JAUNE, 'right');
}

function gagnerNiveau(suivant) {
  const r = Album.finNiveau(progres, NIVEAUX, S.n, { secrets: [...S.secrets], morts: S.morts, diff: S.diff, medailles: Math.max(0, S.pieces - (S.pieces0 || 0)) }); garderProgres(); gain = { ...r, N: S.N, n: S.n, diff: S.diff, suivant }; dialogue = []; bulle = null; aller('gain'); SONS.or();
}
function ecranGain(now) {
  zones = []; fond(gain.N.decor, 540); voile(0.6); const q = progres.niv[gain.N.id]; texte(`${gain.N.id} · ${gain.N.nom}`, W / 2, 84, 44, JAUNE);
  const L = ['Niveau fini', `Secrets ${Math.min(gain.N.secrets, q.sec.length)}/${gain.N.secrets}`, 'Sans retour au drapeau', 'En difficile'], pas = Math.min(270, (W - 80) / 4);
  L.forEach((t, i) => { const x = W / 2 + (i - 1.5) * pas, vu = ecranT > 0.35 + i * 0.3, plein = gain.apres[i] && vu, k = plein && gain.neuves[i] ? 1 + Math.max(0, 0.6 - (ecranT - 0.35 - i * 0.3)) : 1; etoile(x, 214, 72 * k, ENCRE); etoile(x, 214, 58 * k, plein ? i === 3 ? '#ff7a4d' : JAUNE : 'rgba(255,255,255,.22)'); let c = 24; ctx.font = `900 ${c}px system-ui`; c = Math.min(c, c * (pas - 20) / ctx.measureText(t).width); texte(t, x, 322, c); if (plein && gain.neuves[i]) texte('NOUVELLE !', x, 354, 22, JAUNE); });
  const l = 520, x = W / 2 - l / 2, f = progres.med / Album.MEDAILLES; plaque(x, 392, l, 34, '#12263f', '#fff', 17); ctx.fillStyle = JAUNE; ctx.beginPath(); ctx.roundRect(x + 5, 397, Math.max(24, (l - 10) * f), 24, 12); ctx.fill(); texte(`Encore ${s(Album.MEDAILLES - progres.med, 'médaille')} pour une pochette`, W / 2, 460, 24);
  const br = Album.meritees(progres, NIVEAUX).length > 0; texte(br ? 'VIGNETTE BRILLANTE GAGNÉE !' : gain.gain ? `+ ${s(gain.gain, 'pochette')} de vignettes !` : 'Rejoue-le pour décrocher les étoiles qui manquent.', W / 2, 516, br || gain.gain ? 38 : 26, br || gain.gain ? JAUNE : IVOIRE);
  const suite2 = () => { const g = gain; g.suivant(); };
  if (aOuvrir()) { bouton(W / 2 - 340, 560, 390, 82, `Ouvrir (${aOuvrir()})`, () => decouvrir(() => aller('gain')), { coul: ROUGE, s: 32 }); bouton(W / 2 + 70, 560, 270, 82, 'Continuer ▶', suite2, { s: 28, defaut: true }); } else bouton(W / 2 - 160, 560, 320, 82, 'Continuer ▶', suite2, { ...OR, s: 30, defaut: true });
}

function dechirer(puis, cartes = null) { const avant = Album.possedees(progres), r = cartes || Album.ouvrir(progres); if (!r) return; garderProgres(); const cap = Album.BALLONS.findIndex(([n]) => n > avant - (cartes ? 1 : 0) && n <= Album.possedees(progres)); pochette = { r, puis, cap, vues: 0 }; aller('pochette'); SONS.caisse(); }
function carte(v, x, y, w, h, n) {
  const F = v.src && !v.pose && v.src !== 'or' ? IMG[v.src] || peindre(v.src) : null; ctx.save(); ctx.fillStyle = v.brillante ? `hsl(${(performance.now() / 14 + x) % 360} 90% 78%)` : '#fff'; ctx.beginPath(); ctx.roundRect(x, y, w, h, w * 0.09); ctx.fill(); ctx.lineWidth = Math.max(3, w * 0.03); ctx.strokeStyle = v.brillante ? JAUNE : ENCRE; ctx.stroke();
  const m = w * 0.07, bas = h * 0.2, iw = w - 2 * m, ih = h - m - bas; ctx.beginPath(); ctx.roundRect(x + m, y + m, iw, ih, w * 0.05); ctx.clip();
  if (F) { if (F.width) { const hh = F.height, ww = hh * iw / ih; ctx.drawImage(F, Math.min(360, F.width - ww), 0, ww, hh, x + m, y + m, iw, ih); } }
  else { const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, v.brillante ? '#ffe27a' : '#2f8fe0'); g.addColorStop(1, v.brillante ? '#ff9d3c' : '#0b57b4'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); etoile(x + w / 2, y + m + ih / 2, w * 0.46, 'rgba(255,255,255,.25)');
    if (v.src === 'or') ballon(x + w / 2, y + m + ih / 2, w * 0.27, performance.now() / 1200, JAUNE); else if (POSES) { const [sx, sy, pw, ph] = POSES[v.src][v.pose], k = Math.min(iw * 0.94 / pw, ih * 0.95 / ph); ctx.drawImage(IMG[v.src], sx, sy, pw, ph, x + w / 2 - pw * k / 2, y + m + ih - ph * k, pw * k, ph * k); } }
  ctx.restore(); let c = w * 0.15; ctx.font = `900 ${c}px system-ui,-apple-system,sans-serif`; c = Math.min(c, c * (w - 10) / ctx.measureText(v.nom).width); ctx.font = `900 ${c}px system-ui,-apple-system,sans-serif`; ctx.fillStyle = ENCRE; ctx.textAlign = 'center'; ctx.fillText(v.nom, x + w / 2, y + h - bas / 2 + c * 0.35);
  if (n > 1) { ctx.fillStyle = ROUGE; ctx.beginPath(); ctx.arc(x + w - 8, y + 8, w * 0.17, 0, 7); ctx.fill(); texte('×' + n, x + w - 8, y + 8 + w * 0.07, w * 0.19); }
}
function ecranPochette(now) {
  zones = []; fond('stade', 540); voile(0.66); const q = pochette, w = 250, h = 350, fini = q.vues >= q.r.length;
  texte(fini ? q.cap > 0 ? `BALLON GAGNÉ : ${Album.BALLONS[q.cap][1].toUpperCase()} !` : 'Dans l’album !' : 'Touche la carte pour la retourner', W / 2, 84, fini ? 46 : 38, JAUNE);
  q.r.forEach((r, i) => { const x = W / 2 + (i - (q.r.length - 1) / 2) * 310 - w / 2, y = 128 + Math.sin(now / 400 + i) * 5; if (r.vue === undefined) { plaque(x, y, w, h, ROUGE, JAUNE, 24); ballon(x + w / 2, y + h / 2, 66, now / 1500, '#fff'); texte('CÔME', x + w / 2, y + 62, 40, JAUNE); zoneTactile(x, y, w, h, () => { r.vue = ecranT; q.vues++; (r.v.brillante ? SONS.mat : r.neuve ? SONS.secret : SONS.ballon)(); if (r.v.brillante) reaction('clameur', 0.6); }, true); return; }
    const k = Math.min(1, (ecranT - r.vue) / 0.25); ctx.save(); ctx.translate(x + w / 2, 0); ctx.scale(Math.max(0.05, k), 1); carte(r.v, -w / 2, y, w, h, 0); ctx.restore(); if (k === 1) { texte(r.v.brillante && r.neuve ? 'BRILLANTE !' : r.neuve ? 'NOUVELLE !' : 'En double', x + w / 2, y + h + 44, 32, r.neuve ? JAUNE : IVOIRE); texte(r.v.mot, x + w / 2, y + h + 76, 20); } });
  if (!fini) return; if (aOuvrir()) bouton(W / 2 - 330, 604, 330, 76, `Encore une (${aOuvrir()})`, () => decouvrir(q.puis), { coul: ROUGE, s: 28 }); bouton(aOuvrir() ? W / 2 + 20 : W / 2 - 140, 604, 280, 76, 'Continuer ▶', q.puis, { ...OR, s: 28, defaut: true });
}
function ecranAlbum(now) {
  zones = []; fond('stade', 540); voile(0.66); retourMenu(); const n = Album.possedees(progres), L = Album.VIGNETTES, d = Album.doubles(progres); texte(`Mon album · ${n}/${L.length}`, W / 2, 66, 44, JAUNE);
  const w = Math.min(102, (W - SL - SR - 60) / 10 - 10), h = w * 1.36, X = W / 2 - (w + 10) * 5 + 5;
  L.forEach((v, i) => { const x = X + (i % 10) * (w + 10), y = 100 + Math.floor(i / 10) * (h + 12); if (progres.vig[v.id]) { carte(v, x, y, w, h, progres.vig[v.id]); zoneTactile(x, y, w, h, () => { zoom = v; SONS.toc(); }); } else { ctx.setLineDash([8, 7]); ctx.lineWidth = 3; ctx.strokeStyle = v.brillante ? JAUNE : 'rgba(255,255,255,.55)'; ctx.fillStyle = 'rgba(18,38,63,.6)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); texte(v.brillante ? '★' : '?', x + w / 2, y + h / 2 + 12, 34, v.brillante ? JAUNE : 'rgba(255,255,255,.6)'); if (v.brillante) { const [, a, b] = Album.exploit(progres, NIVEAUX, v.id); texte(`${a}/${b}`, x + w / 2, y + h - 14, 22, JAUNE); zoneTactile(x, y, w, h, () => { zoom = v; SONS.toc(); }); } } });
  const y = 100 + 3 * (h + 12) + 14, proch = Album.BALLONS.find(([m]) => m > n); texte('Ton ballon', X, y + 26, 24, IVOIRE, 'left');
  Album.BALLONS.forEach(([m, nom, c], i) => { const x = X + 34 + i * 92, ok = n >= m; if (progres.ballon === i) { ctx.fillStyle = 'rgba(255,198,26,.9)'; ctx.beginPath(); ctx.arc(x, y + 72, 38, 0, 7); ctx.fill(); } ballon(x, y + 72, 27, now / 1500, ok ? c === 'arc' ? `hsl(${now / 8 % 360} 95% 66%)` : c : '#56627a'); if (ok) zoneTactile(x - 44, y + 28, 88, 90, () => { progres.ballon = i; garderProgres(); SONS.ballon(); }); else texte(m, x, y + 81, 24); });
  texte(proch ? `Encore ${s(proch[0] - n, 'vignette')} : ballon ${proch[1].toLowerCase()}` : 'Album complet, champion !', X, y + 142, 22, IVOIRE, 'left');
  const lb = Math.min(480, (w + 10) * 10 - 470), bx = X + (w + 10) * 10 - 10 - lb; bouton(W - SR - 24 - 230, 24, 230, 58, `Gestes ${progres.gestes.length}/${Object.keys(Album.GESTES).length}`, () => { SONS.toc(); aller('gestes'); }, { s: 24 });
  const br = Album.meritees(progres, NIVEAUX).length; if (aOuvrir()) bouton(bx, y + 2, lb, 62, br ? 'Découvrir ta brillante !' : `Ouvrir une pochette (${progres.poch})`, () => decouvrir(() => aller('album')), { coul: ROUGE, s: 26, defaut: true }); else texte('Une pochette offerte chaque jour', bx + lb, y + 58, 26, IVOIRE, 'right');
  if (!Album.manque(progres)) { if (n < L.length) texte('Touche une ★ pour savoir comment la gagner', bx + lb, y + 132, 22, IVOIRE, 'right'); } else { if (d >= Album.ECHANGE) bouton(bx, y + 72, lb, 50, `Échanger ${Album.ECHANGE} doubles : 1 nouvelle`, () => { const r = Album.echanger(progres); if (r) dechirer(() => aller('album'), r); }, { ...OR, s: 22 }); else texte(`Doubles : ${d}/${Album.ECHANGE} pour un échange`, bx + lb, y + 132, 22, IVOIRE, 'right'); }
  if (zoom) {
    voile(0.7); if (progres.vig[zoom.id]) { carte(zoom, W / 2 - 160, 90, 320, 440, 0); texte(zoom.mot, W / 2, 590, 34, JAUNE); }
    else { const [but, a, b] = Album.exploit(progres, NIVEAUX, zoom.id); plaque(W / 2 - 160, 90, 320, 440, '#12263f', JAUNE, 28); etoile(W / 2, 270, 100, JAUNE); texte(`${a}/${b}`, W / 2, 460, 56, JAUNE); texte(but, W / 2, 590, 34, JAUNE); texte('Cette brillante n’est dans aucune pochette : elle se mérite.', W / 2, 636, 24, IVOIRE); }
     zones = []; zoneTactile(0, 0, W, H, () => { zoom = null; }, true);
  }
}

// ---------- 29 décembre ----------
function ouvrirAnniversaire(an) { fete = { an, feu: Array(10).fill(0), fin: 0, conf: [] }; aller('anniv'); }
function finAnniversaire() {
  const an = fete.an; fete = null; if (an) { progres.anniv = Album.jour(new Date()); if (progres.cadeau !== an) { progres.cadeau = an; progres.poch += 3; } garderProgres(); } aller(an && progres.poch ? 'album' : 'titre');
}
function souffler(p) {
  if (fete.fin) { if (ecranT - fete.fin > 5) finAnniversaire(); return; } const l = fete.feu.map((v, i) => [v ? 1e9 : p ? Math.hypot(p.x - bougie(i), p.y - 330) : i, i]).sort((a, b) => a[0] - b[0])[0]; fete.feu[l[1]] = ecranT || 0.01; const reste = fete.feu.filter(v => !v).length;
  SONS.jet(); note(330 + (10 - reste) * 50, 400 + (10 - reste) * 60, 0.15, 'triangle', 0.15);
  if (!reste) { fete.fin = ecranT; reaction('clameur', 1); const d = 0.27; [[392, 0, .75], [392, .75, .25], [440, 1, 1], [392, 2, 1], [523, 3, 1], [494, 4, 2], [392, 6, .75], [392, 6.75, .25], [440, 7, 1], [392, 8, 1], [587, 9, 1], [523, 10, 2]].forEach(([f, t, l]) => note(f, f, l * d * 1.3, 'square', 0.08, 0.3 + t * d)); for (let i = 0; i < 160; i++) fete.conf.push([Math.random() * W, -Math.random() * 900, 130 + Math.random() * 170, i % 5]); }
}
const large = () => Math.min(1, W / 1240), bougie = i => W / 2 + (i - 4.5) * 48 * large();
function ecranAnniversaire(dt, now) {
  fond('stade', 540); voile(fete.fin ? 0.3 : 0.62); const M = W / 2, t = fete.fin ? ecranT - fete.fin : 0; texte(fete.fin ? 'JOYEUX ANNIVERSAIRE CÔME !' : 'Côme a 10 ans !', M, 96, fete.fin ? 62 * large() : 68, JAUNE); if (!fete.fin) texte('Touche les bougies pour les souffler', M, 150, 32);
  for (const [i, [a, n, x, k]] of [['autres', 'mamie_bravo', -500, 0.72], ['autres', 'maman_content', -370, 0.76], ['autres', 'papa_content', 375, 0.7], ['charlie', 'victoire', 505, 0.74]].entries()) pose(a, n, M + x * Math.min(1, W / 1240), 650 - Math.abs(Math.sin(now / 280 + i)) * (fete.fin ? 26 : 8), k);
  // gâteau : une pelouse et son but
  ctx.lineWidth = 6; ctx.strokeStyle = ENCRE; for (const [y, l, h, c] of [[500, 600, 130, '#8a4b2a'], [380, 540, 120, '#4fb84a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(M - l * large() / 2, y, l * large(), h, 20); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#fff6e0'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc(M + (i * 60 - 270) * large(), 503, 24 * large(), 0, 7); ctx.fill(); } texte('CÔME · 10', M, 588, 50, JAUNE); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(M, 440, 34, 0, 7); ctx.moveTo(M, 392); ctx.lineTo(M, 480); ctx.stroke();
  for (let i = 0; i < 10; i++) { const x = bougie(i), v = fete.feu[i]; ctx.fillStyle = ['#ff4d4d', '#3fa7ff', JAUNE, '#fff', '#c78bff'][i % 5]; ctx.strokeStyle = ENCRE; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - 8, 322, 16, 62, 5); ctx.fill(); ctx.stroke(); if (!v) { const f = Math.sin(now / 90 + i) * 4; for (const [r, c] of [[17, '#ff8a1f'], [9, '#fff3a0']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - r * 0.7, 312); ctx.quadraticCurveTo(x - r, 296, x + f, 296 - r * 1.7); ctx.quadraticCurveTo(x + r, 296, x + r * 0.7, 312); ctx.fill(); } } else if (ecranT - v < 1) { ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - ecranT + v)})`; ctx.beginPath(); ctx.arc(x + Math.sin(ecranT * 9) * 5, 300 - (ecranT - v) * 60, 9 + (ecranT - v) * 10, 0, 7); ctx.fill(); } }
  if (!fete.fin) return;
  for (const q of fete.conf) { q[1] += q[2] * dt; if (q[1] > H) q[1] = -20; ctx.fillStyle = ['#ff4d4d', JAUNE, '#fff', '#3fa7ff', '#58d06b'][q[3]]; ctx.fillRect(q[0] + Math.sin(now / 400 + q[2]) * 20, q[1], 11, 11); }
  const D = [['Mamie', '10 bougies, 10 bisous !'], ['Maman', '10 ans ! Et ta chambre, elle est rangée ?'], ['Papa', '10 ans, numéro 10. Logique !']], i = Math.min(2, Math.floor((t - 0.6) / 1.5)); if (i >= 0) { const m = `${D[i][0]} : ${D[i][1]}`; ctx.font = '900 30px system-ui,-apple-system,sans-serif'; const l = ctx.measureText(m).width + 60; plaque(M - l / 2, 196, l, 74, '#fff', ENCRE, 26); ctx.fillStyle = ENCRE; ctx.textAlign = 'center'; ctx.fillText(m, M, 244); }
  if (t > 5) texte(fete.an && progres.cadeau !== fete.an ? 'Touche pour ouvrir ton cadeau' : 'Touche pour jouer', M, 700, 30, JAUNE);
}
const NOMS_GESTES = { pont: 'PETIT PONT !', roulette: 'LA ROULETTE !', tonnerre: 'TONNERRE !', perilleux: 'SAUT PÉRILLEUX !', sombrero: 'SOMBRERO !' };
function geste(g, x, y) {
  if (x !== undefined) { effets = effets.filter(e => e.texte !== TEXTES.super); effets.push({ texte: NOMS_GESTES[g], x, y, t: 1.1, c: '#8ff0ff' }); SONS.pont(); }
  if (progres.gestes.includes(g)) return; progres.gestes.push(g); progres.poch++; garderProgres(); SONS.secret(); reaction('clameur', 0.6);
  bulle = { texte: `NOUVEAU GESTE ${progres.gestes.length}/${Object.keys(Album.GESTES).length} : ${Album.GESTES[g][0]} ! +1 pochette`, t: 3.2 };
}
function ecranGestes() {
  zones = []; fond('stade', 540); voile(0.66); bouton(SL + 24, 24, 170, 58, '◀ Album', () => { SONS.toc(); aller('album'); }, { s: 24, defaut: true }); const L = Object.entries(Album.GESTES); texte(`Mes gestes · ${progres.gestes.length}/${L.length}`, W / 2, 66, 44, JAUNE);
  L.forEach(([g, [nom, t, indice]], i) => { const y = 112 + i * 112, ok = progres.gestes.includes(g), l = Math.min(1000, W - 80), x = W / 2 - l / 2; plaque(x, y, l, 96, ok ? 'rgba(255,198,26,.94)' : 'rgba(18,38,63,.86)'); texte(ok ? nom : '? ? ?', x + 34, y + 60, 38, IVOIRE, 'left'); texte(ok ? t : indice, x + l - 34, y + 58, ok ? 38 : 25, IVOIRE, 'right'); });
}
let accueilPret = false, annivVu = false;
// appelé quand l'accueil est à l'écran, sans panneau ouvert et appareil couché
function auMenu(couche) {
  if (!accueilPret) { accueilPret = true; reprendreAcquis(); Album.cadeauDuJour(progres, new Date()); garderProgres(); }
  if (!couche) { const t = '🎂 Une surprise t’attend : tourne ton appareil !', a = $('tourne-aide'); if (Album.anniversaire(progres, new Date()) && a.textContent !== t) a.textContent = t; return; }
  const essai = !annivVu && new URLSearchParams(location.search).has('anniversaire'), an = Album.anniversaire(progres, new Date()); if (essai || an) { annivVu = true; ouvrirAnniversaire(essai ? 0 : an); }
}
function victoireTirs() { const j = Album.jour(new Date()); if (progres.tirs === j) return false; progres.tirs = j; progres.vic++; progres.poch++; garderProgres(); return true; }
