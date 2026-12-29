// Réseau d'abord : une mise à jour arrive tout de suite ; le cache ne sert que hors connexion.
// À chaque publication : monter le numéro, sinon l'appli installée ne se recharge pas.
const CACHE = 'essai-v24';
const FICHIERS = [
  "./",
  "./index.html",
  "./confidentialite.html",
  "./logique.js",
  "./jeu.js",
  "./album.js",
  "./compte.js",
  "./tirs.js",
  "./seance.js",
  "./manifest.webmanifest",
  "../assets/autres.webp",
  "../assets/bus_supporters.webp",
  "../assets/charlie.webp",
  "../assets/come.webp",
  "../assets/parvis_paris.webp",
  "../assets/poses.json",
  "../assets/sons/allez.mp3",
  "../assets/sons/allezcome.mp3",
  "../assets/sons/bienjoue.mp3",
  "../assets/sons/bus.mp3",
  "../assets/sons/but.mp3",
  "../assets/sons/chute.mp3",
  "../assets/sons/chants.mp3",
  "../assets/sons/clameur.mp3",
  "../assets/sons/france.mp3",
  "../assets/sons/goal.mp3",
  "../assets/sons/jambes.mp3",
  "../assets/sons/stade.mp3",
  "../assets/sons/tribune.mp3",
  "../assets/sons/tribune2.mp3",
  "../assets/stade_barcelone.webp",
  "../assets/stade_lisbonne.webp",
  "../assets/stade_madrid.webp",
  "../assets/stade_paris.webp",
  "../assets/tuiles.png",
  "../assets/tuiles2.png",
  "../assets/vestiaires.webp",
  "../icons/apple-touch-icon.png",
  "../icons/icon-192.png",
  "../icons/icon-512.png",
  "../icons/icon-maskable-512.png",
  "../icons/qr.png"
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// les autres jeux du même site partagent ce stockage : ne vider que les anciens caches de Côme
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('essai-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' })
    .then(r => { if (r.ok) { const copie = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copie))); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});
