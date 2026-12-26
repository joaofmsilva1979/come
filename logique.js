// Règles du jeu, sans affichage : le même fichier tourne dans le navigateur et dans les tests Node.
(function (racine) {
  const TILE = 64, ROWS = 12, SOL = 9, COLS = 224, BMAX = 3, Y = SOL * TILE;
  const T = { VIDE: 0, SOL: 1, TERRE: 2, BRIQUE: 3, CAISSE: 4, VIDEE: 5, SECRET: 6, PLOT: 7, HAIE: 8, FAUX: 9 };
  // réglages de Super Colette Bros, sauf sautCoupe : un appui bref doit suffire à passer un plot
  const PHYS = { vitesse: 310, accelSol: 2200, accelAir: 1500, frein: 2600, gravite: 2100, saut: 1020, sautCoupe: 640, chuteMax: 1200, coyote: 0.1, tampon: 0.16, ressort: 1500 };
  const CAVE = 196, CAVE_FIN = 222, SORTIE = 219, RETOUR = 111, BUT_H = 190, BUTS = 3;   // vestiaires secrets : plus loin sur la carte du stade
  // trois marches qui montent, un trou de deux colonnes, trois qui descendent
  const marches = (mur, c) => [1, 2, 3].forEach((h, i) => { mur(c + i, c + i, SOL - h, 8, T.BRIQUE); mur(c + 7 - i, c + 7 - i, SOL - h, 8, T.BRIQUE); });
  // Peu de monde à la fois : deux joueurs et un cas particulier par niveau. Méchant : [type, personnage, colonne, patrouille]
  const NIVEAUX = [
    { id: '1-1', nom: 'La route du stade', decor: 'route', fin: 100, mat: 94, secrets: 3, toit: [73, 79],
      trous: [[32, 33], [63, 65]],
      bati(met, mur) { met(13, 8, T.PLOT); mur(26, 28, 5, 5, T.BRIQUE); met(27, 5, T.CAISSE); met(45, 5, T.SECRET); mur(52, 54, 6, 6, T.BRIQUE); met(53, 6, T.CAISSE); met(57, 5, T.SECRET); met(57, 8, T.HAIE); mur(73, 79, 3, 3, T.BRIQUE); [1, 2, 3, 4].forEach((h, i) => mur(86 + i, 86 + i, SOL - h, 8, T.BRIQUE)); },
      contenu: { '6,53': 'brassard', '5,57': 'balles' }, or: 76,
      mechants: [['joueur', 'jim', 21, 18, 25], ['joueur', 'michael', 41, 38, 46], ['joueur', 'jim', 77, 74, 81]],
      filets: [9, 30, 36, 50, 68, 83], drapeaux: [48], ressorts: [71],
      medailles: [['l', 5, 3, 7.4], ['a', 31, 4, 6.4], ['l', 52, 3, 5], ['a', 62, 5, 6.4], ['l', 73, 7, 2], ['l', 74, 4, 7.4]],
      mamie: [16, 'eau'] },
    { id: '1-2', nom: 'Le parvis', decor: 'parvis', fin: 134, but: 128, gardien: 'maman', secrets: 4, toit: [49, 55],
      trous: [[26, 27], [62, 64], [88, 89]],
      bati(met, mur) { met(21, 8, T.PLOT); mur(31, 33, 5, 5, T.BRIQUE); met(32, 5, T.CAISSE); mur(49, 55, 3, 3, T.BRIQUE); met(57, 5, T.SECRET); mur(68, 74, 0, 5, T.BRIQUE); mur(68, 74, 2, 4, T.FAUX); met(81, 5, T.SECRET); [1, 2, 3].forEach((h, i) => { mur(85 + i, 85 + i, SOL - h, 8, T.BRIQUE); mur(92 - i, 92 - i, SOL - h, 8, T.BRIQUE); }); met(104, 8, T.HAIE); mur(132, 133, 0, 8, T.BRIQUE); },
      contenu: { '5,81': 'brassard', '5,57': 'balles' }, or: 52,
      mechants: [['joueur', 'simon', 16, 13, 20], ['arbitre', 'dwight', 39], ['joueur', 'simon', 53, 50, 57], ['costaud', 'chino', 71, 69, 73], ['joueur', 'simon', 98, 95, 102], ['arbitre', 'dwight', 110]],
      filets: [8, 29, 36, 45, 60, 77, 94, 106], drapeaux: [43, 79, 105], ressorts: [47, 66],
      medailles: [['l', 5, 3, 7.4], ['a', 25, 4, 6.4], ['l', 49, 7, 2], ['a', 61, 5, 6.4], ['l', 68, 7, 3.4], ['l', 86, 6, 4.4]],
      mamie: [83, 'meche'] },
    { id: '1-3', nom: 'Le stade', decor: 'stade', fin: 190, but: 184, gardien: 'papa', secrets: 6, toit: [154, 160], vestiaires: true,
      trous: [[29, 30], [49, 51], [88, 89], [103, 104], [118, 121], [136, 137]],
      bati(met, mur) {
        met(10, 8, T.PLOT); met(14, 8, T.HAIE); mur(34, 36, 5, 5, T.BRIQUE); met(35, 5, T.CAISSE); mur(53, 55, 6, 6, T.BRIQUE); met(62, 5, T.SECRET);
        // tunnel trop bas pour sauter par-dessus le costaud ; au-dessus, un couloir caché derrière un faux mur
        mur(70, 76, 0, 5, T.BRIQUE); mur(70, 76, 2, 4, T.FAUX); met(82, 8, T.HAIE); mur(85, 87, 8, 8, T.BRIQUE); mur(86, 87, 7, 7, T.BRIQUE);
        met(99, 5, T.BRIQUE); met(100, 5, T.CAISSE); met(101, 5, T.SECRET); met(109, 8, T.PLOT); mur(119, 120, 7, 7, T.BRIQUE);
        mur(125, 127, 5, 5, T.BRIQUE); met(126, 5, T.CAISSE); met(130, 5, T.SECRET);
        [1, 2, 3].forEach((h, i) => { mur(133 + i, 133 + i, SOL - h, 8, T.BRIQUE); mur(140 - i, 140 - i, SOL - h, 8, T.BRIQUE); });
        met(146, 5, T.CAISSE); mur(154, 160, 3, 3, T.BRIQUE); met(163, 8, T.HAIE); mur(188, 189, 0, 8, T.BRIQUE);
        mur(CAVE, CAVE_FIN, 0, 1, T.BRIQUE); mur(CAVE, CAVE, 2, 8, T.BRIQUE); mur(CAVE_FIN, CAVE_FIN, 2, 8, T.BRIQUE); met(208, 4, T.CAISSE); met(212, 5, T.CAISSE); mur(204, 205, 7, 8, T.BRIQUE);
      },
      contenu: { '5,62': 'balles', '5,100': 'brassard', '5,101': 'balles', '5,126': 'brassard', '5,130': 'or', '4,208': 'or' }, or: 157,
      mechants: [['joueur', 'mbappe', 24, 20, 28], ['joueur', 'lamine', 40, 37, 45], ['joueur', 'mbappe', 58, 53, 61], ['costaud', 'ronaldo', 73, 71, 75], ['joueur', 'lamine', 94, 91, 98], ['arbitre', 'joao', 114], ['rapide', 'mbappe', 126, 123, 129], ['rapide', 'lamine', 149, 146, 151], ['arbitre', 'joao', 169], ['joueur', 'lamine', 210, 206, 215]],
      filets: [17, 32, 43, 57, 66, 79, 92, 107, 116, 131, 142, 152.6, 165, 200], drapeaux: [46, 78, 112, 141, 167], ressorts: [68, 151],
      // la colonne de médailles qui descend dans le trou est l'indice du passage
      medailles: [['l', 5, 3, 7.4], ['a', 28, 5, 7], ['a', 48, 5, 6.8], ['l', 53, 3, 5], ['l', 70, 7, 3.4], ['a', 87, 4, 6], ['v', 103.5, 4, 6.4], ['a', 117, 6, 6], ['l', 134, 6, 4.4], ['l', 154, 7, 2], ['l', 155, 5, 7.4], ['l', 198, 5, 7.4], ['l', 204, 2, 5.6], ['l', 206, 8, 7.4], ['l', 206, 6, 2.6]],
      mamie: [144, 'bisou'] },
    { id: '2-1', nom: 'Barcelone', decor: 'barcelone', fin: 150, but: 144, gardien: 'maman', secrets: 4, toit: [66, 72],
      trous: [[31, 32], [49, 51], [97, 99], [110, 111]],
      bati(met, mur) { met(12, 8, T.HAIE); mur(26, 28, 5, 5, T.BRIQUE); met(27, 5, T.CAISSE); mur(35, 37, 6, 6, T.BRIQUE); mur(40, 43, 4, 4, T.BRIQUE); met(41, 4, T.CAISSE); met(54, 5, T.SECRET); mur(66, 72, 3, 3, T.BRIQUE); mur(82, 88, 0, 5, T.BRIQUE); mur(82, 88, 2, 4, T.FAUX); met(102, 5, T.SECRET); marches(mur, 107); mur(148, 149, 0, 8, T.BRIQUE); },
      contenu: { '5,54': 'balles', '4,41': 'brassard' }, or: 69,
      mechants: [['joueur', 'lamine', 19, 16, 23], ['joueur', 'simon', 42, 39, 46], ['arbitre', 'dwight', 58], ['joueur', 'lamine', 70, 67, 74], ['costaud', 'chino', 85, 83, 87], ['rapide', 'lamine', 120, 117, 123]],
      filets: [8, 34, 47, 61, 78, 93, 104, 116, 125, 133], drapeaux: [48, 76, 91, 127], ressorts: [64, 80],
      medailles: [['l', 5, 3, 7.4], ['a', 30, 4, 6.4], ['l', 35, 3, 5], ['l', 40, 4, 3], ['a', 48, 5, 6.6], ['l', 66, 7, 2], ['l', 82, 7, 3.4], ['a', 96, 5, 6.6], ['l', 108, 6, 4.4], ['l', 128, 5, 7.4]],
      mamie: [95, 'eau'] },
    { id: '3-1', nom: 'Madrid', decor: 'madrid', fin: 160, but: 154, gardien: 'papa', secrets: 4, toit: [74, 80],
      // la nouveauté : de longs vols au trampoline par-dessus de grands trous
      trous: [[30, 33], [62, 65], [103, 105], [125, 126]],
      bati(met, mur) { met(10, 8, T.HAIE); mur(38, 40, 5, 5, T.BRIQUE); met(39, 5, T.CAISSE); met(52, 5, T.SECRET); mur(74, 80, 3, 3, T.BRIQUE); mur(92, 98, 0, 5, T.BRIQUE); mur(92, 98, 2, 4, T.FAUX); met(108, 5, T.SECRET); marches(mur, 122); mur(158, 159, 0, 8, T.BRIQUE); },
      contenu: { '5,52': 'balles', '5,108': 'brassard' }, or: 77,
      mechants: [['joueur', 'mbappe', 18, 15, 22], ['joueur', 'michael', 44, 41, 48], ['arbitre', 'joao', 55], ['joueur', 'mbappe', 77, 74, 81], ['costaud', 'ronaldo', 95, 93, 97], ['rapide', 'mbappe', 113, 110, 116], ['arbitre', 'joao', 134]],
      filets: [7, 25, 36, 50, 58, 69, 88, 101, 118, 131, 141], drapeaux: [49, 68, 84, 119, 138], ressorts: [28, 60, 72, 90],
      medailles: [['l', 4, 3, 7.4], ['a', 29, 6, 3.6], ['l', 38, 3, 4], ['a', 61, 6, 3.6], ['l', 74, 7, 2], ['l', 92, 7, 3.4], ['a', 102, 5, 6.6], ['l', 123, 6, 4.4], ['l', 143, 5, 7.4]],
      mamie: [86, 'meche'] },
    // finale : papa et maman se relaient dans le but
    { id: '4-1', nom: 'Lisbonne, la finale', decor: 'lisbonne', fin: 176, but: 170, gardien: 'papa', duo: true, dernier: true, secrets: 5, toit: [132, 138],
      trous: [[31, 32], [48, 50], [84, 87], [112, 113], [144, 146]],
      bati(met, mur) { met(10, 8, T.PLOT); met(14, 8, T.HAIE); mur(35, 37, 5, 5, T.BRIQUE); met(36, 5, T.CAISSE); met(54, 5, T.SECRET); mur(60, 66, 0, 5, T.BRIQUE); mur(60, 66, 2, 4, T.FAUX); mur(92, 94, 6, 6, T.BRIQUE); met(93, 6, T.CAISSE); marches(mur, 109); met(119, 5, T.SECRET); mur(132, 138, 3, 3, T.BRIQUE); met(149, 5, T.SECRET); mur(174, 175, 0, 8, T.BRIQUE); },
      contenu: { '5,54': 'balles', '6,93': 'brassard', '5,119': 'balles', '5,149': 'or' }, or: 135,
      mechants: [['joueur', 'jim', 22, 18, 26], ['arbitre', 'dwight', 43], ['costaud', 'wick', 63, 61, 65], ['rapide', 'ronaldo', 76, 73, 79], ['joueur', 'jim', 97, 95, 101], ['arbitre', 'joao', 122], ['joueur', 'jim', 135, 132, 139], ['rapide', 'ronaldo', 153, 150, 156]],
      filets: [8, 28, 38, 52, 56, 71, 90, 106, 118, 127, 141, 148, 159], drapeaux: [46, 69, 103, 129, 158], ressorts: [58, 82, 130],
      medailles: [['l', 5, 3, 7.4], ['a', 30, 4, 6.4], ['a', 47, 5, 6.6], ['l', 60, 7, 3.4], ['a', 83, 6, 3.6], ['l', 92, 3, 5], ['l', 110, 6, 4.4], ['l', 132, 7, 2], ['a', 143, 5, 6.6], ['l', 160, 5, 7.4]],
      mamie: [105, 'bisou'] },
  ];
  for (const N of NIVEAUX) { N.butX = N.but ? N.but * TILE : 1e9; N.surface = N.but ? N.butX - 300 : N.fin * TILE - 40; N.finale = N.but ? N.surface - 260 : 1e9; }
  const DIMS = { joueur: [50, 112, 1], rapide: [50, 112, 1], costaud: [58, 128, 2], arbitre: [50, 112, 1] };

  function carte(N) {
    const t = new Uint8Array(COLS * ROWS), met = (c, r, v) => { t[r * COLS + c] = v; };
    const mur = (c0, c1, r0, r1, v) => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) met(c, r, v); };
    for (let c = 0; c < COLS; c++) if ((c < N.fin || (N.vestiaires && c >= CAVE)) && !N.trous.some(([a, b]) => c >= a && c <= b)) { met(c, SOL, T.SOL); met(c, 10, T.TERRE); met(c, 11, T.TERRE); }
    N.bati(met, mur); return t;
  }
  function medailles(N) {
    const m = [];
    for (const [f, c, n, r] of N.medailles) for (let i = 0; i < n; i++) m.push(f === 'v' ? [c, r + i] : [c + i, f === 'a' ? r - Math.sin(Math.PI * (i + 0.5) / n) * 1.6 : r]);
    return m.map(([c, r]) => ({ x: c * TILE + 32, y: r * TILE + 32, pris: false }));
  }
  // garde : ce que le joueur emporte d'un niveau au suivant
  function nouvelle(n = 0, garde = {}) {
    const N = NIVEAUX[n];
    return {
      n, N, t: 0, tuiles: carte(N), ev: [], score: garde.score || 0, fini: false, finT: 0, camX: 0, reprise: 3 * TILE, zone: 0, pieces: garde.pieces || 0, secrets: new Set(), combo: 0, comboT: 0,
      c: { x: 3 * TILE, y: Y, w: 50, h: 116, vx: 0, vy: 0, dir: 1, sol: true, coyote: 0, tampon: 0, invuln: 0, tenus: Math.max(1, garde.tenus || 0), geste: null, gesteT: 0, dist: 0, tirT: 0, or: 0, brassard: false, propulse: false },
      balles: [], bonus: [{ type: 'or', x: N.or * TILE + 32, y: 3 * TILE - 24, vx: 0, vy: 0, t: 1 }], ondes: [], morts: 0, tirs: 0, repris: 0, kos: 0,
      medailles: medailles(N), ressorts: N.ressorts.map(c => ({ x: c * TILE + 32, t: 0 })),
      filets: N.filets.map(c => ({ x: c * TILE + 32, y: Y - 74, pret: true, t: 0 })),
      drapeaux: N.drapeaux.map(c => ({ x: c * TILE + 32, pris: false })),
      mamie: { x: N.mamie[0] * TILE + 32, geste: N.mamie[1], vu: false, t: 0 },
      mechants: N.mechants.map(([type, qui, c, a = c, b = c]) => { const [w, h, pv] = DIMS[type]; return { type, qui, x: c * TILE + 32, y: Y, a: a * TILE + 32, b: b * TILE + 32, w, h, pv, dir: -1, mort: false, t: 0, choc: 0, charge: false, att: 1.2 }; }),
      gardien: { x: N.butX - 26, y: Y, w: 62, h: 128, vy: 0, att: 1.6, buts: 0, tirs: 0, seance: false, averti: false, joie: 0, battu: 0 },
    };
  }
  const zoneDe = x => x >= 193 * TILE ? 1 : 0;
  const lire = (S, c, r) => c < 0 || c >= COLS ? T.TERRE : r < 0 || r >= ROWS ? T.VIDE : S.tuiles[r * COLS + c];
  const solide = (S, c, r) => { const v = lire(S, c, r); return v !== T.VIDE && v !== T.SECRET && v !== T.FAUX; };
  const auPixel = (S, x, y) => solide(S, Math.floor(x / TILE), Math.floor(y / TILE));

  function bougerX(S, e, dx) {
    e.x += dx;
    const r0 = Math.floor((e.y - e.h + 1) / TILE), r1 = Math.floor((e.y - 1) / TILE), s = Math.sign(dx);
    if (!s) return;
    const c = Math.floor((e.x + s * e.w / 2) / TILE);
    for (let r = r0; r <= r1; r++) if (solide(S, c, r)) { e.x = s > 0 ? c * TILE - e.w / 2 - 0.01 : (c + 1) * TILE + e.w / 2 + 0.01; e.vx = 0; return; }
  }
  function bougerY(S, e, dy) {
    const avant = e.y; e.y += dy;
    const c0 = Math.floor((e.x - e.w / 2 + 1) / TILE), c1 = Math.floor((e.x + e.w / 2 - 1) / TILE);
    if (dy >= 0) {
      const r = Math.floor(e.y / TILE);
      for (let c = c0; c <= c1; c++) if (solide(S, c, r)) { e.y = r * TILE; e.vy = 0; e.sol = true; return; }
      return;
    }
    const r = Math.floor((e.y - e.h) / TILE), touches = [];
    for (let c = c0; c <= c1; c++) if (solide(S, c, r) || (lire(S, c, r) === T.SECRET && avant - e.h >= (r + 1) * TILE - 0.5)) touches.push(c);
    if (!touches.length) return;
    e.y = (r + 1) * TILE + e.h + 0.01; e.vy = 0;
    touches.sort((a, b) => Math.abs(a * TILE + 32 - e.x) - Math.abs(b * TILE + 32 - e.x));
    cogner(S, touches[0], r);
  }
  function libere(S, x, y, vx, vy) { S.balles.push({ x, y, vx, vy, r: 17, tir: false, t: 0, vie: 12, rot: 0 }); }
  function secret(S, id, x, y) { if (S.secrets.has(id)) return; S.secrets.add(id); S.score += 200; S.ev.push(['secret', x, y]); }
  function cogner(S, c, r) {
    const v = lire(S, c, r), x = c * TILE + 32, y = r * TILE - 20;
    if (v !== T.CAISSE && v !== T.SECRET) { S.ev.push(['toc', x, y]); return; }
    S.tuiles[r * COLS + c] = T.VIDEE;
    const q = S.N.contenu[r + ',' + c] || 'balle';
    if (q === 'balle' || q === 'balles') { libere(S, x, y, -90, -380); if (q === 'balles') libere(S, x, y, 90, -440); }
    else S.bonus.push({ type: q, x, y, vx: 70, vy: -420, t: 0 });
    if (v === T.SECRET) secret(S, 'bloc' + c, x, y); else { S.score += 50; S.ev.push(['caisse', x, y]); }
  }
  function geste(c, nom, duree) { c.geste = nom; c.gesteT = duree; }
  function ko(S, m) {
    m.mort = true; m.t = 0; S.kos++; S.combo = S.comboT > 0 ? S.combo + 1 : 1; S.comboT = 3;
    S.score += (m.type === 'costaud' ? 300 : 100) * S.combo;
    S.ev.push(['ko', m.x, m.y - m.h / 2, S.combo]);
  }

  function tirer(S) {
    const c = S.c;
    if (c.tirT > 0 || S.fini || c.geste === 'assis') return;
    if (!c.tenus) { S.ev.push(['vide', c.x, c.y - 150]); c.tirT = 0.3; return; }
    const superTir = !c.sol && Math.abs(c.vy) < 260 && c.tenus === BMAX;
    const proche = d => S.mechants.some(m => !m.mort && (m.x - c.x) * d > 0 && Math.abs(m.x - c.x) < 330 && Math.abs(m.y - c.y) < 130);
    // talonnade automatique : le danger est derrière et rien devant
    const talon = c.sol && !superTir && proche(-c.dir) && !proche(c.dir);
    const tete = !c.sol && !superTir && c.vy < 0;
    const d = talon ? -c.dir : c.dir;
    const b = { x: c.x + d * 30, y: c.y - (tete ? 120 : superTir ? 110 : 78), vx: d * 900, vy: -120, r: 17, tir: true, t: 0, vie: 12, rot: 0, sup: superTir, fin: !S.zone && c.x > S.N.finale };
    if (tete) { b.vx = d * 620; b.vy = -620; }
    if (superTir) { b.vx = d * 1050; b.vy = 180; }
    if (auPixel(S, b.x + d * b.r, b.y)) b.x = c.x;
    if (b.fin) S.gardien.tirs++;
    S.balles.push(b); c.tenus--; c.tirT = 0.28; S.tirs++;
    geste(c, talon ? 'talon' : tete ? 'tete' : superTir ? 'retourne2' : 'frappe', superTir ? 0.42 : 0.26);
    S.ev.push([superTir ? 'super' : 'tir', b.x, b.y]);
  }
  function renaitre(S) {
    const c = S.c;
    c.x = S.reprise; c.y = Y; c.vx = c.vy = 0; c.sol = true; c.propulse = false; c.invuln = 2; c.tenus = Math.max(1, c.tenus); c.dir = 1; S.zone = 0; S.ondes = [];
    geste(c, 'assis', 0.7); S.morts++; S.ev.push(['reprise', c.x, c.y]);
  }
  function toucher(S, m) {
    const c = S.c;
    if (c.or > 0 || c.invuln > 0) return;
    if (c.brassard) { c.brassard = false; S.ev.push(['brassardPerdu', c.x, c.y - 60]); }
    else if (!c.tenus) { renaitre(S); return; }
    else { c.tenus--; S.ev.push(['aie', c.x, c.y - 60]); }
    c.invuln = 1.6; c.vy = -420; c.vx = (c.x < m.x ? -1 : 1) * 420; c.sol = false; geste(c, 'touche', 0.5);
  }
  // Source la plus proche que Côme peut atteindre sans croiser un méchant, sans dévoiler les blocs secrets
  function source(S) {
    const c = S.c, libre = x => !S.mechants.some(m => !m.mort && (m.x - c.x) * (m.x - x) < 0);
    const tout = [...S.balles.filter(b => !b.tir).map(b => ({ x: b.x, y: b.y, pret: true })), ...S.filets].filter(q => zoneDe(q.x) === S.zone);
    const d = q => Math.abs(q.x - c.x), proche = l => l.sort((a, b) => d(a) - d(b))[0];
    return proche(tout.filter(q => q.pret && libre(q.x))) || proche(tout.filter(q => libre(q.x))) || proche(tout.filter(q => q.pret)) || null;
  }

  function bougerMechant(S, m, dt) {
    const c = S.c, dx = Math.abs(c.x - m.x);
    if (m.type === 'arbitre') {   // lève son carton, puis le lance au ras du sol
      m.dir = c.x < m.x ? -1 : 1; m.att -= dt; m.charge = m.att < 0.45 && dx < 560;
      if (m.att <= 0) { m.att = 2.3; if (dx < 560 && S.zone === zoneDe(m.x)) { S.ondes.push({ x: m.x + m.dir * 40, y: Y, vx: m.dir * 270, vie: 2 }); S.ev.push(['carton', m.x, m.y - 60]); } }
      return;
    }
    m.charge = dx < 330 && Math.abs(c.y - m.y) < 90 && c.x > m.a - 60 && c.x < m.b + 60;
    if (m.charge) m.dir = c.x < m.x ? -1 : 1;
    m.x += m.dir * (m.charge ? m.type === 'rapide' ? 225 : 175 : 80) * dt;
    if (m.x < m.a) { m.x = m.a; m.dir = 1; } if (m.x > m.b) { m.x = m.b; m.dir = -1; }
  }
  function gardien(S, dt) {
    const g = S.gardien, c = S.c; g.joie -= dt; g.battu -= dt;
    if (!S.N.but || c.x < S.N.surface - 700 || S.zone) return;
    if (!S.fini && g.y >= Y && g.battu <= 0) { g.att -= dt; if (g.att <= 0) { g.vy = -880; g.y = Y - 1; g.att = [1.5, 1.15, 0.85][g.buts]; S.ev.push(['gsaut', g.x, g.y]); } }
    if (g.y < Y) { g.vy += PHYS.gravite * dt; g.y = Math.min(Y, g.y + g.vy * dt); }
  }

  function pas(S, dt, k) {
    const c = S.c; S.t += dt; S.comboT -= dt;
    if (S.fini) { S.finT += dt; k = {}; }
    const cible = c.geste === 'assis' ? 0 : (k.d ? 1 : 0) - (k.g ? 1 : 0);
    if (cible) { c.vx += cible * (c.sol ? PHYS.accelSol : PHYS.accelAir) * dt; c.dir = cible; }
    else if (c.sol) { const f = PHYS.frein * dt; c.vx = Math.abs(c.vx) <= f ? 0 : c.vx - Math.sign(c.vx) * f; }
    const vmax = c.geste === 'touche' ? 420 : c.or > 0 ? 390 : PHYS.vitesse;
    c.vx = Math.max(-vmax, Math.min(vmax, c.vx));
    c.coyote = c.sol ? PHYS.coyote : c.coyote - dt;
    c.tampon = k.sautAppui ? PHYS.tampon : c.tampon - dt;
    if (c.tampon > 0 && c.coyote > 0 && c.geste !== 'assis') { c.vy = -PHYS.saut; c.tampon = c.coyote = 0; c.sol = false; S.ev.push(['saut', c.x, c.y]); }
    if (c.vy >= 0) c.propulse = false;
    if (!k.s && !c.propulse && c.vy < -PHYS.sautCoupe && c.geste !== 'touche') c.vy = -PHYS.sautCoupe;
    c.vy = Math.min(PHYS.chuteMax, c.vy + PHYS.gravite * dt);
    bougerX(S, c, c.vx * dt); c.sol = false; bougerY(S, c, c.vy * dt);
    c.x = Math.max(c.w / 2, S.zone ? c.x : Math.min(S.N.surface, c.x));
    c.dist += Math.abs(c.vx) * dt; c.invuln -= dt; c.tirT -= dt; c.or -= dt; c.gesteT -= dt; if (c.gesteT <= 0) c.geste = null;
    if (k.tirAppui) tirer(S);

    const col = Math.floor(c.x / TILE);
    if (c.y > ROWS * TILE + 60) {
      if (S.N.vestiaires && !S.zone && col >= 102 && col <= 105) { S.zone = 1; c.x = 198 * TILE; c.y = 4 * TILE; c.vx = c.vy = 0; c.invuln = 1; secret(S, 'vestiaires', c.x, c.y); S.ev.push(['porte', c.x, c.y]); }
      else renaitre(S);
    }
    if (S.zone && c.x > SORTIE * TILE) { S.zone = 0; c.x = RETOUR * TILE; c.y = 4 * TILE; c.vx = c.vy = 0; c.invuln = 1.2; S.ev.push(['porte', c.x, c.y]); }
    if (lire(S, col, Math.floor((c.y - 60) / TILE)) === T.FAUX) secret(S, 'couloir', c.x, c.y - 100);
    if (col >= S.N.toit[0] && col <= S.N.toit[1] && c.y <= 3 * TILE + 1 && c.sol) secret(S, 'toit', c.x, c.y - 100);

    const a = S.mamie; a.t -= dt;
    if (!a.vu && !S.zone && Math.abs(a.x - c.x) < 80 && c.y > Y - 90) { a.vu = true; a.t = 4; if (c.tenus < BMAX) c.tenus++; else S.score += 200; S.ev.push(['mamie', a.x, Y - 120, a.geste]); }
    // grand drapeau de fin : plus Côme l'attrape haut, plus il marque de points
    if (S.N.mat && !S.fini && c.x >= S.N.mat * TILE) { const v = 200 + Math.max(0, Math.round((Y - c.y) / 64)) * 300; S.fini = true; c.x = S.N.mat * TILE; c.vx = 0; S.score += v; S.ev.push(['mat', c.x, c.y - 120, v]); }
    for (const r of S.ressorts) { r.t -= dt; if (r.t <= 0 && c.sol && c.y > Y - 4 && Math.abs(r.x - c.x) < 34) { c.vy = -PHYS.ressort; c.sol = false; c.coyote = 0; c.propulse = true; r.t = 0.5; S.ev.push(['ressort', r.x, Y]); } }
    for (const p of S.medailles) if (!p.pris && Math.abs(p.x - c.x) < 44 && p.y > c.y - c.h - 16 && p.y < c.y + 16) {
      p.pris = true; S.pieces++; S.score += 10; S.ev.push(['piece', p.x, p.y]);
      if (S.pieces % 25 === 0) { if (c.tenus < BMAX) c.tenus++; else S.score += 200; S.ev.push(['bonus25', c.x, c.y - 120]); }
    }
    for (const b of S.bonus) {
      b.t += dt; b.vy += 1300 * dt; b.x += b.vx * dt; if (auPixel(S, b.x + Math.sign(b.vx) * 22, b.y)) { b.x -= b.vx * dt; b.vx *= -1; }
      b.y += b.vy * dt; if (auPixel(S, b.x, b.y + 22) && b.vy > 0) { b.y = Math.floor((b.y + 22) / TILE) * TILE - 22; b.vy = 0; }
      if (b.t > 0.35 && Math.abs(b.x - c.x) < 48 && b.y > c.y - c.h - 10 && b.y < c.y + 10) { b.pris = true; S.score += 100; if (b.type === 'or') c.or = 8; else c.brassard = true; S.ev.push([b.type, b.x, b.y]); }
    }
    S.bonus = S.bonus.filter(b => !b.pris && b.y < 900);
    for (const f of S.filets) {
      if (!f.pret) { f.t -= dt; if (f.t <= 0) f.pret = true; continue; }
      if (c.tenus < BMAX && Math.abs(f.x - c.x) < 48 && c.y > f.y - 20 && c.y - c.h < f.y + 30) { f.pret = false; f.t = 5; c.tenus++; S.repris++; S.ev.push(['ballon', f.x, f.y]); }
    }
    if (!S.zone) for (const d of S.drapeaux) if (!d.pris && c.x > d.x) { d.pris = true; S.reprise = d.x; S.ev.push(['drapeau', d.x, Y - 120]); }

    for (const m of S.mechants) {
      m.t += dt; m.choc -= dt;
      if (m.mort || m.choc > 0) continue;
      bougerMechant(S, m, dt);
      if (Math.abs(m.x - c.x) < (m.w + c.w) / 2 - 8 && c.y > m.y - m.h + 10 && c.y - c.h < m.y) toucher(S, m);
    }
    for (const o of S.ondes) {
      o.x += o.vx * dt; o.vie -= dt; if (auPixel(S, o.x, o.y - 20)) o.vie = 0;
      if (Math.abs(o.x - c.x) < 36 && c.y > o.y - 34 && c.invuln <= 0 && c.or <= 0) { o.vie = 0; c.vx = 0; c.invuln = 1.6; geste(c, 'assis', 0.7); S.ev.push(['sonne', c.x, c.y - 130]); }
    }
    S.ondes = S.ondes.filter(o => o.vie > 0);
    gardien(S, dt);

    const g = S.gardien;
    for (const b of S.balles) {
      const xAvant = b.x;
      b.t += dt; b.vy += (b.sup ? 200 : 900) * dt; b.rot += b.vx * dt / b.r;
      b.x += b.vx * dt;
      if (b.x - b.r < 0 || auPixel(S, b.x + Math.sign(b.vx) * b.r, b.y)) { b.x -= b.vx * dt; b.vx *= -0.55; b.tir = false; b.sup = false; S.ev.push(['rebond', b.x, b.y]); }
      b.y += b.vy * dt;
      if (auPixel(S, b.x, b.y + Math.sign(b.vy) * b.r)) {
        b.y -= b.vy * dt; if (Math.abs(b.vy) > 160) S.ev.push(['rebond', b.x, b.y]);
        b.vy = Math.abs(b.vy) < 90 ? 0 : b.vy * -0.6; b.vx *= b.tir ? 0.92 : 0.8; if (Math.abs(b.vx) < 12) b.vx = 0;
      }
      if (b.tir && (b.t > 1.3 || Math.abs(b.vx) < 300)) { b.tir = false; b.sup = false; }
      const revient = () => { b.vx = Math.max(-420, Math.min(420, (c.x - b.x) / 0.95)); b.vy = -430; b.tir = false; b.t = 0; };
      if (b.tir) for (const m of S.mechants) {
        if (m.mort || Math.abs(b.x - m.x) > m.w / 2 + b.r || b.y < m.y - m.h - b.r || b.y > m.y + b.r || m.choc > 0.25) continue;
        m.pv -= b.sup ? 2 : 1; m.choc = 0.4;
        if (m.pv <= 0) ko(S, m); else S.ev.push(['choc', m.x, m.y - m.h / 2]);
        // le ballon revient vers Côme : bien visé, il se récupère
        if (!b.sup) { revient(); break; }
      }
      // un tir venu de loin ne compte pas : les buts se marquent avec les ballons gardés jusqu'à la finale
      if (!b.fin && !S.zone && xAvant < g.x && b.x > g.x - 60) revient();
      if (b.fin && b.tir && !b.sup && b.x > g.x - g.w / 2 - b.r && xAvant < g.x && b.y > g.y - g.h && b.y < g.y + b.r) { g.joie = 0.8; S.ev.push(['arret', g.x, g.y - g.h]); b.vie = 0; }
      // un but compte seulement si le ballon franchit la ligne par devant
      if (b.fin && !S.fini && xAvant <= S.N.butX && b.x > S.N.butX && b.y > Y - BUT_H) {
        g.buts++; g.battu = 1; S.score += 500; b.vie = 0;
        S.ev.push(['but1', b.x, b.y, g.buts]);
      }
      if (b.fin && !b.tir) b.vie = 0;
      if (!b.tir) {
        b.vie -= dt;
        if (b.t > 0.25 && c.tenus < BMAX && !S.fini && b.vie > 0 && Math.abs(b.x - c.x) < 46 && b.y > c.y - c.h - 20 && b.y < c.y + 10) { b.vie = 0; c.tenus++; S.repris++; S.ev.push(['ballon', b.x, b.y]); }
      }
    }
    S.balles = S.balles.filter(b => b.vie > 0 && b.y < ROWS * TILE + 80);
    // finale : un ballon gardé = un tir ; sans aucun but, Côme repart chercher des ballons
    if (!S.fini && !S.zone && c.x > S.N.finale) {
      if (!g.seance && !c.tenus && !g.averti) { g.averti = true; S.ev.push(['demuni', c.x, c.y]); }
      if (!g.seance && c.tenus) { g.seance = true; S.ev.push(['seance', c.x, c.y, c.tenus]); }
      if (g.seance && !c.tenus && !S.balles.some(b => b.fin)) {
        if (g.buts) { S.fini = true; S.ev.push(['but', S.N.butX + 40, Y - 90]); } else { g.seance = false; S.ev.push(['rate', c.x, c.y]); }
      }
    }
  }
  const G = { TILE, ROWS, SOL, COLS, BMAX, T, PHYS, BUT_H, BUTS, NIVEAUX, CAVE, CAVE_FIN, SORTIE, nouvelle, pas, lire, solide, source };
  if (typeof module !== 'undefined') module.exports = G; else racine.G = G;
})(this);
