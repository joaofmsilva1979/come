// node controle.mjs : ouvre le jeu publié, attend la mise en cache, puis le rouvre avec le même profil et un réseau mort.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { homedir, tmpdir } from 'node:os';
const pause = ms => new Promise(f => setTimeout(f, ms));
const racine = join(homedir(), 'Library/Caches/ms-playwright');
const base = join(racine, readdirSync(racine).filter(d => d.startsWith('chromium_headless_shell-')).sort().at(-1));
const sous = join(base, readdirSync(base).find(d => d.startsWith('chrome')));
const exe = join(sous, readdirSync(sous).find(f => /^(chrome-)?headless[-_]shell$/.test(f)));
const profil = mkdtempSync(join(tmpdir(), 'come-'));
async function visite(nom, port, options) {
  const p = spawn(exe, ['--remote-debugging-port=' + port, '--user-data-dir=' + profil, '--window-size=844,390', ...options, 'about:blank'], { stdio: 'ignore' });
  try {
    let cible; for (let i = 0; i < 40 && !cible; i++) { await pause(250); cible = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => null); }
    const ws = new WebSocket(cible.webSocketDebuggerUrl); await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
    let id = 0; const attente = new Map(), erreurs = [];
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) attente.get(m.id)(m.result); if (m.method === 'Runtime.exceptionThrown') erreurs.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); };
    const env = (method, params = {}) => new Promise(f => { attente.set(++id, f); ws.send(JSON.stringify({ id, method, params })); });
    await env('Runtime.enable'); await env('Page.enable');
    await env('Page.navigate', { url: 'https://joaofmsilva1979.github.io/come/' }); await pause(9000);
    const r = await env('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const cles = await caches.keys(); lancer(4); etat = 'jeu'; S.c.x = S.reprise = S.N.fou[1] * 64; await new Promise(f => setTimeout(f, 1200));
      return { version: VERSION, cles, controle: !!navigator.serviceWorker.controller, sons: Object.keys(VOIX).length, moment: S.fou && S.fou.type, seance: (ouvrirSeance('come', false), await new Promise(f => setTimeout(f, 500)), etat + '/' + D.phase), imagesRatees: Object.values(IMG).filter(i => !i.naturalWidth).length, reseau: await fetch('https://github.com/favicon.ico?' + Math.random(), { mode: 'no-cors' }).then(() => 'oui', () => 'coupé') }; })()` });
    console.log(nom, JSON.stringify(r.result?.value || r), 'erreurs', JSON.stringify(erreurs)); ws.close();
  } finally { p.kill(); await pause(1200); }
}
try { await visite('EN LIGNE ', 9341, []); await visite('HORS LIGNE', 9342, ['--proxy-server=127.0.0.1:9']); } finally { rmSync(profil, { recursive: true, force: true }); }
