// Défi en ligne : met en relation Côme et Charlie, puis transmet leurs messages. N'enregistre rien.
// GET /salle/<empreinte du code secret>/<come|charlie>, en WebSocket
import { DurableObject } from 'cloudflare:workers';
import { reseau } from './reseau.mjs';
const ORIGINES = ['https://joaofmsilva1979.github.io', 'http://localhost:8710', 'http://127.0.0.1:8710'];

export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/salle\/([0-9a-f]{64})\/(come|charlie)$/);
    if (!m) return new Response('introuvable', { status: 404 });
    if (!ORIGINES.includes(req.headers.get('origin'))) return new Response('origine refusée', { status: 403 });
    if (req.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
    // 20 connexions par minute et par réseau : assez pour jouer, trop peu pour deviner un mot secret
    const passe = await env.FREIN.get(env.FREIN.idFromName(reseau(req.headers.get('cf-connecting-ip')))).passe();
    if (!passe) return new Response('trop d’essais', { status: 429 });
    return env.SALLE.get(env.SALLE.idFromName(m[1])).fetch(req);
  },
};

// Un compteur par réseau, effacé au bout d'une minute. Sur disque : en mémoire, il s'oublierait dès que l'objet s'endort.
// Le limiteur intégré de Cloudflare laissait tout passer (80 sur 80, mesuré le 2026-12-27).
export class Frein extends DurableObject {
  async passe() {
    const n = ((await this.ctx.storage.get('n')) || 0) + 1; if (n > 20) return false;
    if (n === 1) await this.ctx.storage.setAlarm(Date.now() + 60000);
    await this.ctx.storage.put('n', n); return true;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

// une salle dort dès que plus personne ne parle : les connexions restent ouvertes, sans temps facturé
export class Salle extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(req) {
    const qui = new URL(req.url).pathname.split('/')[3];
    // même joueur, nouvelle connexion : elle remplace l'ancienne. Donc jamais plus de deux.
    for (const v of this.ctx.getWebSockets(qui)) { v.serializeAttachment({ parti: true }); v.close(4001, 'remplacé'); }
    const [client, serveur] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(serveur, [qui]); serveur.serializeAttachment({ qui, t: Date.now(), n: 0 });
    this.presence(); return new Response(null, { status: 101, webSocket: client });
  }
  presents(sauf) { return this.ctx.getWebSockets().filter(v => v !== sauf && v.readyState === 1 && !v.deserializeAttachment()?.parti); }
  presence(sauf) { const l = this.presents(sauf), m = JSON.stringify({ t: 'presence', qui: l.map(v => v.deserializeAttachment().qui) }); for (const v of l) v.send(m); }
  webSocketMessage(ws, m) {
    const a = ws.deserializeAttachment(); if (a.parti) return;
    if (typeof m !== 'string' || m.length > 600) { ws.close(1009, 'message refusé'); return; }
    const t = Date.now(); if (t - a.t > 10000) { a.t = t; a.n = 0; } a.n++; ws.serializeAttachment(a);
    if (a.n > 80) { ws.close(1008, 'trop de messages'); return; }
    for (const v of this.presents(ws)) v.send(m);
  }
  webSocketClose(ws) { this.presence(ws); }
  webSocketError(ws) { this.presence(ws); }
}
