// Règles du jeu, sans affichage : le même fichier tourne dans le navigateur et dans les tests Node.
(function (racine) {
  const TILE = 64, ROWS = 12, SOL = 9, COLS = 224, BMAX = 3, Y = SOL * TILE;
  const T = { VIDE: 0, SOL: 1, TERRE: 2, BRIQUE: 3, CAISSE: 4, VIDEE: 5, SECRET: 6, PLOT: 7, HAIE: 8, FAUX: 9 };
  // réglages de Super Colette Bros, sauf sautCoupe : un appui bref doit suffire à passer un plot
  const PHYS = { vitesse: 310, accelSol: 2200, accelAir: 1500, frein: 2600, gravite: 2100, saut: 1020, sautCoupe: 640, chuteMax: 1200, coyote: 0.1, tampon: 0.16, ressort: 1500 };
  const CAVE = 196, CAVE_FIN = 222, SORTIE = 219, RETOUR = 111, BUT_H = 190, BUTS = 3;   // vestiaires secrets : plus loin sur la carte du stade
  // Chaque niveau a son propre jeu : `nouveau` dit ce qu'on n'a pas encore vu. Méchant : [type, personnage, colonne, patrouille, étage]
  // mobiles : bus [de, a, vitesse, largeur, nombre] · nacelle/bateau [colonne, étage, largeur, amplitude x, amplitude y, période, décalage] · tombe [colonne, étage, largeur]
  // pieges : jet [colonne, période, durée, décalage] · mur [colonne, décalage] · canon [colonne, sens, période, décalage] · barre [colonne, étage, boules, vitesse, angle] · gant [colonne]
  // lanceurs (canons à Côme) : [colonne, hauteur au-dessus du sol, angle mini, angle maxi, vitesse] · nuage : comme nacelle, mais il fait rebondir
  // portes [colonne, étage, colonne, étage, couleur] · tapis [de, a, vitesse] · courants (air qui monte) [de, a, étage] · vent [de, a, vitesse] · caches [c0, c1, r0, r1]
  // puits [de, a] : trou qui mène à la salle secrète · retour : colonne où l'on en ressort
  const NIVEAUX = [
    // premier niveau : une surprise toutes les quelques secondes, le trou de la fin est le seul vrai piège
    { id: '1-1', nom: 'La route du stade', decor: 'route', nouveau: 'Rattrape les voleurs, de bus en bus !', fin: 118, mat: 112, secrets: 4, toit: [32, 41], vide: 'route', vestiaires: true, puits: [62, 63], retour: 66, fou: ['pluie', 73.5],
      trous: [[10, 17], [31, 36], [62, 63], [78, 84], [88, 95], [108, 109]],
      bati(met, mur) {
        mur(21, 23, 5, 5, T.BRIQUE); met(22, 5, T.CAISSE); mur(32, 35, 3, 3, T.BRIQUE); mur(38, 41, 3, 3, T.BRIQUE); met(50, 5, T.SECRET); mur(55, 57, 5, 5, T.BRIQUE); met(56, 5, T.CAISSE);
        met(69, 8, T.HAIE); met(100, 5, T.SECRET); [1, 2, 3, 4].forEach((h, i) => mur(104 + i, 104 + i, SOL - h, 8, T.BRIQUE));
        mur(CAVE, CAVE_FIN, 0, 1, T.BRIQUE); mur(CAVE, CAVE, 2, 8, T.BRIQUE); mur(CAVE_FIN, CAVE_FIN, 2, 8, T.BRIQUE); mur(206, 207, 7, 8, T.BRIQUE); met(211, 5, T.CAISSE);
      },
      contenu: { '5,50': 'balles', '5,56': 'brassard', '5,211': 'balles' }, or: 40,
      mobiles: [['bus', 10, 17, 120, 300, 2], ['bus', 31, 36, 120, 260, 2], ['bus', 78, 84, 150, 260, 2], ['bus', 88, 95, -165, 260, 2]], pieges: [],
      mechants: [['joueur', 'jim', 25, 22, 27], ['joueur', 'michael', 48, 46, 51], ['joueur', 'simon', 57, 54, 59], ['joueur', 'jim', 74, 71, 76], ['joueur', 'michael', 100, 98, 102]],
      filets: [7, 19, 44, 53, 67, 86, 97, 111], drapeaux: [19.4, 43, 65, 86.6, 98], ressorts: [29],
      medailles: [['l', 4, 3, 7.4], ['a', 10, 8, 6], ['l', 32, 4, 2], ['l', 32, 6, 6], ['v', 62.5, 4, 6.4], ['a', 78, 7, 6], ['a', 88, 8, 6], ['a', 107, 4, 3.6], ['l', 199, 6, 7.4], ['l', 199, 6, 5.9], ['l', 208, 8, 7.4]],
      mamie: [46, 'eau'] },
    { id: '1-2', nom: 'Le parvis', decor: 'parvis', nouveau: 'Monte dans les nacelles, cours sur les toits !', fou: ['lune', 91.5], fin: 134, but: 128, gardien: 'maman', secrets: 3,
      trous: [[24, 45], [71, 84], [101, 109]],
      bati(met, mur) { mur(29, 32, 4, 4, T.BRIQUE); mur(39, 41, 4, 4, T.BRIQUE); met(52, 5, T.SECRET); mur(66, 70, 3, 8, T.BRIQUE); mur(73, 75, 4, 4, T.BRIQUE); mur(78, 81, 5, 5, T.BRIQUE); met(90, 5, T.SECRET); met(97, 5, T.CAISSE); met(113, 5, T.SECRET); mur(132, 133, 0, 8, T.BRIQUE); },
      contenu: { '5,52': 'brassard', '5,90': 'balles' }, or: 69,
      mobiles: [['nacelle', 26, 6, 150, 0, 2.5, 5, 0], ['tombe', 35.5, 4, 150], ['nacelle', 44, 6, 150, 0, 2.5, 5, 2.5], ['nacelle', 64, 5.7, 130, 0, 3, 5.5, 0], ['nacelle', 105, 8.6, 170, 2.6, 0, 4.6, 0]], pieges: [],
      mechants: [['joueur', 'simon', 15, 12, 18], ['arbitre', 'dwight', 58], ['joueur', 'simon', 80, 78, 81, 5], ['costaud', 'chino', 95, 92, 98], ['joueur', 'simon', 115, 113, 117]],
      filets: [8, 21, 47, 61, 87, 111, 119], drapeaux: [22, 48, 86, 99, 111.8], ressorts: [],
      medailles: [['l', 5, 3, 7.4], ['v', 25.5, 5, 3.4], ['l', 29, 4, 3], ['l', 39, 3, 3], ['v', 63.5, 5, 2.4], ['l', 66, 4, 2], ['l', 73, 3, 3], ['a', 102, 7, 6]],
      mamie: [89, 'meche'] },
    { id: '1-3', nom: 'Le stade', decor: 'stade', nouveau: 'Attends que le fumigène s’éteigne !', fou: ['ombres', 90.5], fin: 190, but: 184, gardien: 'papa', secrets: 6, toit: [154, 160], vestiaires: true, puits: [102, 105],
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
      mobiles: [], pieges: [['jet', 18.5, 2.6, 1.1, 0], ['jet', 64, 2.4, 1.1, 0], ['jet', 80.5, 2.4, 1.1, 1], ['jet', 106, 2.6, 1.2, 0], ['jet', 143, 2.4, 1.1, 0], ['jet', 171.5, 2.6, 1.1, 0], ['jet', 174, 2.6, 1.1, 1.3]],
      mechants: [['joueur', 'mbappe', 24, 20, 28], ['joueur', 'lamine', 40, 37, 45], ['joueur', 'mbappe', 58, 53, 61], ['costaud', 'ronaldo', 73, 71, 75], ['joueur', 'lamine', 94, 91, 98], ['arbitre', 'joao', 114], ['rapide', 'mbappe', 126, 123, 129], ['rapide', 'lamine', 149, 146, 151], ['arbitre', 'joao', 169], ['joueur', 'lamine', 210, 206, 215]],
      filets: [17, 32, 43, 57, 66, 79, 92, 107, 116, 131, 142, 152.6, 165, 200], drapeaux: [46, 78, 112, 141, 167], ressorts: [68, 151],
      // la colonne de médailles qui descend dans le trou est l'indice du passage
      medailles: [['l', 5, 3, 7.4], ['a', 28, 5, 7], ['a', 48, 5, 6.8], ['l', 53, 3, 5], ['l', 70, 7, 3.4], ['a', 87, 4, 6], ['v', 103.5, 4, 6.4], ['a', 117, 6, 6], ['l', 134, 6, 4.4], ['l', 154, 7, 2], ['l', 155, 5, 7.4], ['l', 198, 5, 7.4], ['l', 204, 2, 5.6], ['l', 206, 8, 7.4], ['l', 206, 6, 2.6]],
      mamie: [144.6, 'bisou'] },
    { id: '2-1', nom: 'Barcelone', decor: 'barcelone', nouveau: 'Ça s’écroule : ne t’arrête pas !', fou: ['turbo', 101], fin: 150, but: 144, gardien: 'maman', secrets: 3,
      trous: [[29, 42], [80, 87], [90, 97]],
      // la pyramide humaine de la ville, en briques
      bati(met, mur) { met(47, 5, T.SECRET); [0, 1, 2, 3, 4].forEach(h => mur(60 + h, 68 - h, 8 - h, 8 - h, T.BRIQUE)); met(102, 5, T.SECRET); met(111, 5, T.SECRET); mur(148, 149, 0, 8, T.BRIQUE); },
      contenu: { '5,47': 'balles', '5,111': 'brassard' }, or: 64,
      mobiles: [['tombe', 31.5, 8, 140], ['tombe', 34.5, 7, 140], ['tombe', 37.5, 6, 140], ['tombe', 40.5, 7.4, 140], ['tombe', 82, 8, 140], ['tombe', 85.3, 6.8, 140], ['tombe', 92, 7.4, 130], ['tombe', 95.3, 6.2, 130]],
      pieges: [['mur', 13, 0], ['mur', 49.5, 0], ['mur', 53, 0.8], ['mur', 56.5, 1.6], ['mur', 114, 0], ['mur', 130.5, 0]],
      mechants: [['joueur', 'lamine', 22, 19, 26], ['arbitre', 'dwight', 75], ['rapide', 'lamine', 106, 103, 109], ['costaud', 'chino', 121, 118, 124]],
      filets: [8, 27, 44, 71, 88.5, 100, 127, 133], drapeaux: [28, 45, 72, 99, 126], ressorts: [],
      medailles: [['l', 5, 3, 7.4], ['l', 31, 2, 6.4], ['l', 34, 2, 5.4], ['l', 37, 2, 4.4], ['a', 60, 9, 4], ['a', 81, 6, 6], ['a', 91, 6, 5.6], ['l', 136, 4, 7.4]],
      mamie: [58.6, 'eau'] },
    { id: '2-2', nom: 'Le carnaval de Barcelone', decor: 'carnaval', nouveau: 'Entre dans le canon… et SAUTE !', fou: ['mini', 41], fin: 132, mat: 126, secrets: 5, toit: [103, 107],
      trous: [[17, 22], [66, 91]],
      // un trou de souris traverse le mur : seul un Côme minuscule y entre
      bati(met, mur) { met(11, 8, T.PLOT); met(34, 5, T.SECRET); mur(47, 54, 6, 7, T.BRIQUE); met(59, 5, T.SECRET); mur(103, 107, 3, 3, T.BRIQUE); met(110, 5, T.SECRET); },
      contenu: { '5,34': 'balles', '5,59': 'brassard', '5,110': 'or' }, or: 105, caches: [[48, 53, 8, 8]],
      lanceurs: [[14, 70, 50, 50, 1150], [64, 70, 60, 60, 1200], [72, 192, 60, 60, 1200], [80, 314, 20, 52, 1200], [99, 70, 35, 78, 1400], [119, 70, 40, 68, 1300]],
      mobiles: [], pieges: [],
      mechants: [['joueur', 'lamine', 31, 28, 35], ['arbitre', 'dwight', 58], ['costaud', 'chino', 113, 110, 116]],
      filets: [7, 26, 38, 61, 94, 108.8], drapeaux: [9, 25, 39, 56, 62, 93.4, 109.6], ressorts: [],
      medailles: [['a', 16, 7, 5.4], ['l', 47, 8, 4.4], ['l', 47, 8, 8], ['a', 66, 6, 6], ['a', 74, 6, 4], ['a', 83, 8, 3.6], ['l', 103, 5, 2], ['v', 126, 5, 2.6]],
      mamie: [36.4, 'eau'] },
    { id: '3-1', nom: 'Madrid', decor: 'madrid', nouveau: 'Canons à ballons, barres et gants géants !', fou: ['geant', 89], fin: 160, but: 154, gardien: 'papa', secrets: 3,
      trous: [[48, 49], [60, 64], [68, 72], [112, 121]],
      bati(met, mur) { mur(20, 20, 7, 8, T.BRIQUE); met(31, 6, T.VIDEE); met(37, 5, T.SECRET); met(81, 5, T.SECRET); mur(92, 92, 7, 8, T.BRIQUE); met(98, 6, T.VIDEE); met(103, 6, T.VIDEE); met(109, 5, T.SECRET); mur(124, 124, 7, 8, T.BRIQUE); mur(158, 159, 0, 8, T.BRIQUE); },
      contenu: { '5,37': 'balles', '5,81': 'or', '5,109': 'brassard' }, or: null,
      mobiles: [['nacelle', 116.5, 8.4, 180, 2.6, 0, 4.6, 0]],
      pieges: [['canon', 20, -1, 2.6, 0], ['barre', 31, 6, 4, 1.7, 0], ['gant', 42], ['gant', 46], ['gant', 52], ['canon', 92, -1, 2.3, 0], ['barre', 98, 6, 4, 1.8, 0], ['barre', 103, 6, 4, -1.8, 1.5], ['canon', 124, -1, 3, 0], ['gant', 138]],
      mechants: [['joueur', 'mbappe', 26, 24, 28], ['costaud', 'ronaldo', 80, 78, 83], ['arbitre', 'joao', 133]],
      filets: [7, 23, 39, 55, 75, 95, 107, 127, 141], drapeaux: [23.8, 40, 56, 76, 106, 128], ressorts: [58, 66],
      medailles: [['l', 4, 3, 7.4], ['l', 41, 6, 7.4], ['a', 59, 6, 4], ['a', 67, 6, 4], ['a', 113, 8, 6], ['l', 143, 4, 7.4]],
      mamie: [86, 'meche'] },
    { id: '3-2', nom: 'Le stade hanté', decor: 'hante', nouveau: 'Regarde les fantômes… ne leur tourne pas le dos !', fou: ['aimant', 87], fin: 150, but: 144, gardien: 'maman', secrets: 5, vestiaires: true, retour: 84,
      trous: [[22, 23], [33, 34], [90, 92]],
      bati(met, mur) {
        met(14, 5, T.SECRET); mur(54, 55, 0, 8, T.BRIQUE); mur(67, 68, 7, 7, T.BRIQUE); mur(70, 73, 5, 5, T.BRIQUE); mur(63, 66, 3, 3, T.BRIQUE); mur(78, 79, 0, 8, T.BRIQUE); met(96, 5, T.SECRET);
        mur(114, 120, 0, 5, T.BRIQUE); mur(114, 120, 2, 4, T.FAUX); met(132, 5, T.SECRET); mur(148, 149, 0, 8, T.BRIQUE);
        mur(CAVE, CAVE_FIN, 0, 1, T.BRIQUE); mur(CAVE, CAVE, 2, 8, T.BRIQUE); mur(CAVE_FIN, CAVE_FIN, 2, 8, T.BRIQUE); [203, 207, 211, 215].forEach((c, q) => mur(c, c + 1, 8 - q % 2, 8, T.BRIQUE)); met(205, 4, T.CAISSE); met(213, 4, T.CAISSE);
      },
      contenu: { '5,14': 'balles', '5,96': 'brassard', '5,132': 'balles', '4,205': 'or', '4,213': 'balles' }, or: null,
      // la porte du bas ramène en arrière ; celle du haut est la bonne ; la violette, cachée, mène au trésor
      portes: [[51, SOL, 58, SOL, '#35c04f'], [75.5, SOL, 61, SOL, '#e8352f'], [72, 5, 82, SOL, '#ffc61a'], [64, 3, 199, SOL, '#a45cff', true]],
      tapis: [[26, 37, 130], [40, 47, -140], [98, 110, -130]],
      mobiles: [], pieges: [['gant', 105]],
      mechants: [['fantome', '', 19, 9, 31, 8.2], ['fantome', '', 45, 36, 50, 8.2], ['fantome', '', 69, 60, 76, 8.2], ['fantome', '', 97, 86, 103, 8], ['fantome', '', 110, 101, 113, 8.2], ['costaud', 'wick', 126, 124, 129], ['fantome', '', 210, 202, 217, 6]],
      filets: [7, 25, 48.6, 63.4, 85, 94, 122, 134], drapeaux: [24.4, 39, 49.4, 59.6, 83.4, 93.4, 121.4, 131], ressorts: [112],
      medailles: [['l', 9, 4, 7.4], ['l', 27, 5, 7.4], ['a', 31, 5, 6], ['l', 41, 6, 7.4], ['l', 67, 2, 6], ['l', 70, 4, 4], ['a', 88, 6, 5.6], ['l', 98, 8, 7.4], ['l', 98, 8, 4], ['l', 114, 7, 3.4], ['l', 202, 14, 5.4], ['l', 202, 14, 3]],
      mamie: [57, 'meche'] },
    { id: '3-3', nom: 'Au-dessus des nuages', decor: 'ciel', nouveau: 'Rebondis sur les nuages : garde SAUT appuyé !', fou: ['ailes', 58], fin: 140, mat: 134, secrets: 5, toit: [72, 76], vide: 'ciel', vestiaires: true, puits: [111, 114], retour: 116,
      trous: [[13, 27], [37, 50], [61, 84], [97, 103], [112, 113], [119, 127]],
      bati(met, mur) {
        met(10, 5, T.SECRET); met(54, 5, T.SECRET); mur(72, 76, 3, 3, T.BRIQUE); met(108, 5, T.SECRET);
        mur(CAVE, CAVE_FIN, 0, 0, T.BRIQUE); mur(CAVE, CAVE, 1, 8, T.BRIQUE); mur(CAVE_FIN, CAVE_FIN, 1, 8, T.BRIQUE); met(208, 5, T.CAISSE);
      },
      contenu: { '5,10': 'balles', '5,54': 'brassard', '5,108': 'balles', '5,208': 'or' }, or: 74,
      courants: [[37, 50, 5.4]], vent: [[94, 104, 260], [128, 132, 60]],
      mobiles: [['nuage', 15.3, 8.3, 170, 0, 0.2, 3, 0], ['nuage', 19.4, 7.8, 170, 0, 0.3, 3.4, 1], ['nuage', 23.6, 8, 170, 0.4, 0, 4, 0], ['nuage', 63.4, 8.2, 170, 0, 0.2, 3, 0], ['nuage', 67.4, 7.6, 170, 0, 0.3, 3.4, 1], ['nuage', 71.6, 7.8, 170, 0.4, 0, 4, 0], ['nuage', 75.8, 7.8, 170, 0, 0.3, 3.2, 2], ['nuage', 80, 8, 170, 0.3, 0, 4, 1], ['nuage', 83, 8.4, 150, 0, 0.1, 3, 0], ['nuage', 121.2, 8.2, 170, 0, 0.2, 3, 0], ['nuage', 125, 7.8, 170, 0, 0.2, 3, 1], ['nuage', 130.6, 7.6, 160, 0, 0, 3, 0]], pieges: [],
      mechants: [['joueur', 'simon', 33, 30, 35], ['pigeon', '', 44, 40, 48, 5.6], ['joueur', 'michael', 91, 88, 94], ['pigeon', '', 80, 77, 83, 4.4], ['pigeon', '', 109, 105, 117, 6]],
      filets: [7, 29, 52, 86, 95, 105, 117], drapeaux: [28.6, 51.4, 85.4, 104.4, 115.4, 118], ressorts: [],
      // la colonne qui plonge entre deux îles est l'indice du nuage au trésor
      medailles: [['a', 14, 10, 5.4], ['l', 39, 10, 4.6], ['a', 62, 8, 5], ['l', 72, 5, 2], ['a', 77, 7, 5], ['a', 97, 7, 5.6], ['v', 112.5, 4, 6.4], ['l', 200, 17, 7.4], ['l', 200, 17, 5.9], ['l', 204, 9, 3.4], ['v', 134, 5, 2.6]],
      mamie: [55.4, 'bisou'] },
    // finale : papa et maman se relaient dans le but
    { id: '4-1', nom: 'Lisbonne, la finale', decor: 'lisbonne', nouveau: 'Ça glisse, ça flotte… et ça roule derrière toi !', fin: 186, but: 180, gardien: 'papa', duo: true, dernier: true, secrets: 3, vide: 'eau', glisse: [[7, 31]],
      trous: [[19, 20], [36, 58], [95, 96], [106, 107], [138, 148]],
      bati(met, mur) { met(13, 8, T.PLOT); met(63, 5, T.SECRET); met(83, 8, T.HAIE); met(89, 8, T.PLOT); mur(101, 102, 8, 8, T.BRIQUE); met(117, 5, T.SECRET); met(133, 6, T.VIDEE); met(153, 5, T.SECRET); mur(184, 185, 0, 8, T.BRIQUE); },
      contenu: { '5,63': 'balles', '5,117': 'brassard', '5,153': 'or' }, or: null, poursuite: [76, 113, 250],
      mobiles: [['bateau', 39.5, 8.7, 180, 1.3, 0, 4, 0], ['bateau', 45, 8.7, 170, 1.4, 0, 3.6, 1], ['bateau', 50.5, 8.7, 170, 1.4, 0, 4.2, 2], ['bateau', 55.8, 8.7, 170, 1.2, 0, 3.8, 0], ['nacelle', 140, 6.4, 150, 0, 2, 4.6, 0], ['tombe', 143.5, 5.4, 140], ['nacelle', 147, 6.4, 150, 0, 2, 4.6, 2.3]],
      pieges: [['jet', 121, 2.4, 1.1, 0], ['gant', 126], ['barre', 133, 6, 4, 1.8, 0], ['mur', 162, 0]],
      mechants: [['joueur', 'jim', 26, 23, 29], ['costaud', 'wick', 68, 65, 71], ['arbitre', 'joao', 118], ['rapide', 'mbappe', 131, 128, 134], ['joueur', 'lamine', 154, 151, 157], ['costaud', 'ronaldo', 158, 155, 161], ['arbitre', 'dwight', 168]],
      filets: [5, 33, 61, 73, 115, 129, 151, 166], drapeaux: [34, 60, 74, 114, 136, 150, 165], ressorts: [],
      medailles: [['l', 8, 4, 7.4], ['l', 38, 3, 6], ['l', 44, 3, 6], ['l', 50, 3, 6], ['l', 78, 4, 7.4], ['l', 85, 3, 7.4], ['a', 93, 5, 6.4], ['a', 104, 5, 6.4], ['v', 143, 3, 2], ['l', 168, 3, 7.4]],
      mamie: [118.6, 'bisou'] },
  ];
  for (const N of NIVEAUX) { N.butX = N.but ? N.but * TILE : 1e9; N.surface = N.but ? N.butX - 300 : N.fin * TILE - 40; N.finale = N.but ? N.surface - 260 : 1e9; }
  const DIMS = { joueur: [50, 112, 1], rapide: [50, 112, 1], costaud: [58, 128, 2], arbitre: [50, 112, 1], fantome: [56, 96, 1], pigeon: [58, 44, 1] };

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
  function creerMobile([type, a, b, ...q]) {
    if (type === 'bus') { const [v, w, n] = q, span = (b - a + 1) * TILE + w + 40; return Array.from({ length: n }, (_, i) => ({ type, x0: a * TILE - w / 2 - 20, x: -999, y: Y, w, v, span, ph: i * span / n, i })); }
    if (type === 'tombe') return [{ type, x: a * TILE + 32, y0: b * TILE, y: b * TILE, w: q[0], tt: 0, vy: 0 }];
    const [w, ax, ay, per, ph] = q; return [{ type, x0: a * TILE + 32, y0: b * TILE, x: a * TILE + 32, y: b * TILE, w, ax: ax * TILE, ay: ay * TILE, per, ph }];
  }
  function creerPiege([type, col, a, b, c, d]) {
    const x = col * TILE + 32;
    if (type === 'jet') return { type, x, per: a, dur: b, ph: c, on: false, alerte: false };
    if (type === 'mur') return { type, x, y: Y, w: 124, ph: a };
    if (type === 'canon') return { type, x, y: Y - 42, dir: a, per: b, ph: c, n: 0, recul: 0 };
    if (type === 'barre') return { type, x, y: a * TILE + 32, n: b, v: c, ph: d, ang: d };
    return { type, x, y: 2.6 * TILE, haut: 2.6 * TILE, etat: 0, t: 0 };   // gant
  }
  // garde : ce que le joueur emporte d'un niveau au suivant
  // allure des adversaires : bornes par difficulté ; entre les deux, elle suit le joueur (drapeau sans chute : plus vif, chute : plus doux)
  const ALLURE = [[0.72, 0.95], [0.9, 1.22], [1.15, 1.5]];
  function nouvelle(n = 0, garde = {}) {
    const N = NIVEAUX[n], diff = garde.diff ?? 1, [lent, vif] = ALLURE[diff];
    return {
      n, N, diff, dur: Math.max(lent, Math.min(vif, garde.dur || lent + 0.02 * n)), propre: true, ponts: 0, t: 0, tuiles: carte(N), ev: [], score: garde.score || 0, fini: false, finT: 0, camX: 0, reprise: 3 * TILE, zone: 0, pieces: garde.pieces || 0, secrets: new Set(), combo: 0, comboT: 0,
      c: { x: 3 * TILE, y: Y, w: 50, h: 116, vx: 0, vy: 0, dir: 1, sol: true, coyote: 0, tampon: 0, invuln: 0, tenus: Math.max(1, garde.tenus || 0), geste: null, gesteT: 0, dist: 0, tirT: 0, or: 0, brassard: diff === 0, filet: diff === 0, dribble: 0, dribT: 0, roule: false, orage: 0, propulse: false, sup: null, canon: null, elan: 0 },
      balles: [], bonus: N.or ? [{ type: 'or', x: N.or * TILE + 32, y: 3 * TILE - 24, vx: 0, vy: 0, t: 1 }] : [], ondes: [], morts: 0, bute: 0, echecs: 0, aide: null, tirs: 0, repris: 0, kos: 0,
      medailles: medailles(N), ressorts: N.ressorts.map(c => ({ x: c * TILE + 32, t: 0 })),
      filets: N.filets.map(c => ({ x: c * TILE + 32, y: Y - 74, pret: true, t: 0 })),
      drapeaux: N.drapeaux.map(c => ({ x: c * TILE + 32, pris: false })),
      mamie: { x: N.mamie[0] * TILE + 32, geste: N.mamie[1], vu: false, t: 0 },
      mechants: N.mechants.map(([type, qui, c, a = c, b = c, r = SOL]) => { const [w, h, pv] = DIMS[type]; return { type, qui, x: c * TILE + 32, y: r * TILE, y0: r * TILE, a: a * TILE + 32, b: b * TILE + 32, w, h, pv, dir: -1, mort: false, t: 0, choc: 0, charge: false, att: 1.2, ph: '', pt: 0, vy: 0, repos: 0, sonne: 0 }; }),
      lanceurs: (N.lanceurs || []).map(([col, h, a, b, v]) => ({ x: col * TILE + 32, y: Y - h, a, b, v, ang: a, repos: 0, feu: 0 })), portes: (N.portes || []).flatMap(([a, ra, b, rb, coul, cache]) => { const p = { x: a * TILE + 32, y: ra * TILE, coul, cache: !!cache }, q = { x: b * TILE + 32, y: rb * TILE, coul, cache: false, seule: b >= CAVE }; p.vers = q; q.vers = p; return [p, q]; }), passe: null, tenu: false,
      mobiles: N.mobiles.flatMap(creerMobile), pieges: N.pieges.map(creerPiege), obus: [], fou: null, graine: N.fou ? { type: N.fou[0], x: N.fou[1] * TILE + 32, y: Y - 150, pris: false } : null, boule: null, bouleFaite: false,
      gardien: { x: N.butX - 26, y: Y, w: 62, h: 128, vy: 0, att: 1.6, sauts: 0, buts: 0, tirs: 0, seance: false, averti: false, joie: 0, battu: 0 },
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

  function tirer(S, orage = false) {
    const c = S.c;
    if (c.tirT > 0 || S.fini || c.canon || c.geste === 'assis') return;
    if (!c.tenus) { S.ev.push(['vide', c.x, c.y - 150]); c.tirT = 0.3; return; }
    const superTir = orage || !c.sol && Math.abs(c.vy) < 260 && c.tenus === BMAX;
    const proche = d => S.mechants.some(m => !m.mort && (m.x - c.x) * d > 0 && Math.abs(m.x - c.x) < 330 && Math.abs(m.y - c.y) < 130);
    // talonnade automatique : le danger est derrière et rien devant
    const talon = c.sol && !superTir && proche(-c.dir) && !proche(c.dir);
    const tete = !c.sol && !superTir && c.vy < 0;
    const d = talon ? -c.dir : c.dir;
    const b = { x: c.x + d * 30, y: c.y - (tete ? 120 : superTir ? 110 : 78), vx: d * 900, vy: -120, r: 17, tir: true, t: 0, vie: 12, rot: 0, sup: superTir, fin: !S.zone && c.x > S.N.finale };
    if (tete) { b.vx = d * 620; b.vy = -620; }
    if (superTir) { b.vx = d * 1050; b.vy = 180; }
    if (c.h < 100) b.y = c.y - 26; if (auPixel(S, b.x + d * b.r, b.y)) b.x = c.x;
    if (b.fin) S.gardien.tirs++;
    S.balles.push(b); c.tenus--; c.tirT = 0.28; S.tirs++;
    geste(c, talon ? 'talon' : tete ? 'tete' : superTir ? 'retourne2' : 'frappe', superTir ? 0.42 : 0.26);
    S.ev.push([superTir ? 'super' : 'tir', b.x, b.y]);
  }
  function renaitre(S) {
    const c = S.c;
    c.x = S.reprise; c.y = Y; c.vx = c.vy = 0; c.sol = true; c.sup = c.canon = null; c.elan = 0; c.w = 50; c.h = 116; c.propulse = false; c.invuln = 2; S.obus = []; if (S.fou) { S.fou = null; S.graine.pris = false; } if (S.boule || c.x < (S.N.poursuite || [0])[0] * TILE) { S.boule = null; S.bouleFaite = false; } c.tenus = Math.max(1, c.tenus); c.dir = 1; S.zone = 0; S.ondes = [];
    geste(c, 'assis', 0.7); S.morts++; S.ev.push(['reprise', c.x, c.y]);
    // trois échecs depuis le même drapeau : mamie apporte un brassard qui protège d'un choc ou rattrape une chute
    S.propre = false; S.dur = Math.max(ALLURE[S.diff][0], S.dur - 0.06);
    if (S.reprise !== S.bute) { S.bute = S.reprise; S.echecs = 0; }
    if (++S.echecs % (S.diff ? 3 : 2) === 0) { c.brassard = c.filet = true; S.aide = { x: c.x + 95, t: 4.2 }; S.ev.push(['aide', S.aide.x, Y - 120]); }
  }
  function toucher(S, m) {
    const c = S.c;
    if (S.fou && S.fou.type === 'geant') { if (S.pieges.includes(m)) { S.pieges.splice(S.pieges.indexOf(m), 1); S.score += 100; S.ev.push(['casse', m.x, Y - 90]); } return; }
    if (c.canon || c.or > 0 || c.invuln > 0 || (S.fou && S.fou.type === 'turbo')) return;
    if (c.brassard) { c.brassard = c.filet = false; S.ev.push(['brassardPerdu', c.x, c.y - 60]); }
    else if (!c.tenus) { renaitre(S); return; }
    else { c.tenus--; S.ev.push(['aie', c.x, c.y - 60]); }
    c.invuln = 1.6; c.vy = -420; c.vx = (c.x < m.x ? -1 : 1) * 420; c.sol = false; c.elan = 0; geste(c, 'touche', 0.5);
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
    if (m.type === 'fantome') {   // il fonce sur qui lui tourne le dos ; regardé, il se cache et devient inoffensif
      m.timide = (m.x - c.x) * c.dir > 0; m.charge = !m.timide && dx < 520 && c.x > m.a - 200 && c.x < m.b + 200;
      if (dx > 6 && !m.timide) m.dir = c.x < m.x ? -1 : 1;
      if (m.charge) { m.x = Math.max(m.a, Math.min(m.b, m.x + m.dir * 190 * dt)); m.y += Math.max(-90 * dt, Math.min(90 * dt, c.y - 8 - m.y)); } else if (!m.timide || dx > 620) m.y += (m.y0 - m.y) * dt;
      return;
    }
    if (m.type === 'pigeon') { m.x += m.dir * 120 * dt; m.y = m.y0 + Math.sin(m.t * 3) * 34; if (m.x < m.a) m.dir = 1; if (m.x > m.b) m.dir = -1; return; }
    m.repos -= dt; m.pt -= dt;
    if (m.vy || m.y < m.y0) { m.vy += 1900 * dt; m.y += m.vy * dt; if (m.y >= m.y0) { m.y = m.y0; m.vy = 0; if (m.ph === 'vol') atterrir(S, m); } }
    const vu = dx < 330 && Math.abs(c.y - m.y0) < 90 && c.x > m.a - 60 && c.x < m.b + 60;
    if (S.diff && style(S, m, dt, dx, vu)) { if (m.x < m.a) m.x = m.a; if (m.x > m.b) m.x = m.b; return; }
    m.charge = vu;
    if (m.charge) m.dir = c.x < m.x ? -1 : 1;
    m.x += m.dir * (m.charge ? m.type === 'rapide' ? 225 : 175 : 80) * S.dur * dt;
    if (m.x < m.a) { m.x = m.a; m.dir = 1; } if (m.x > m.b) { m.x = m.b; m.dir = -1; }
  }
  function atterrir(S, m) { m.ph = 'souffle'; m.pt = 0.9; for (const s of [-1, 1]) S.ondes.push({ x: m.x + s * 40, y: Y, vx: s * 230, vie: 0.8, sol: true }); S.ev.push(['boum', m.x, m.y - 20]); }
  // chacun son geste, toujours annoncé avant et suivi d'un temps mort : c'est là qu'on tire. Renvoie vrai tant que le geste commande.
  function style(S, m, dt, dx, vu) {
    const c = S.c, v = S.dur, vers = c.x < m.x ? -1 : 1, debut = (ph, d) => { m.ph = ph; m.pt = d; m.dir = vers; S.ev.push(['geste', m.x, m.y - m.h, m.qui]); };
    m.charge = false;
    if (m.ph === 'souffle') { if (m.pt <= 0) { m.ph = ''; m.repos = 1.1 / v; } return true; }
    if (m.ph === 'elan') { // il s'annonce sans bouger, puis part tout droit
      m.charge = true; if (m.pt > 0) return true;
      if (m.qui === 'ronaldo') { m.ph = 'vol'; m.vy = -700; } else { m.ph = 'fonce'; m.pt = m.qui === 'chino' ? 1.1 : m.qui === 'mbappe' ? 0.75 : 0.42; }
      return true;
    }
    if (m.ph === 'vol') { m.charge = true; m.x += m.dir * 150 * v * dt; return true; }
    if (m.ph === 'fonce') {
      m.charge = true; m.x += m.dir * (m.qui === 'mbappe' ? 330 : 270) * v * dt;
      if (m.pt <= 0 || m.x <= m.a || m.x >= m.b) { m.ph = 'souffle'; m.pt = m.qui === 'chino' ? 1.3 : 0.9; }
      return true;
    }
    if (m.ph === 'recul') { m.x -= m.dir * 230 * dt; if (m.pt <= 0) { m.ph = 'fonce'; m.pt = 0.42; } return true; }
    // Lamine lit le tir et saute par-dessus : on le vise quand il retombe
    if (m.qui === 'lamine' && m.repos <= 0 && !m.vy && S.balles.some(b => b.tir && !b.sup && (m.x - b.x) * b.vx > 0 && Math.abs(m.x - b.x) < 210 && Math.abs(b.y - (m.y - 60)) < 90)) { m.vy = -760; m.repos = 2.6; S.ev.push(['geste', m.x, m.y - m.h, 'lamine']); }
    if (!vu || m.repos > 0 || m.vy) return false;
    if (m.qui === 'wick') { if (dx > 230) return false; debut('recul', 0.3); return true; }
    if (m.qui === 'lamine') return false;
    if (['jim', 'michael', 'simon'].includes(m.qui) && dx > 210) return false;
    debut('elan', (m.qui === 'chino' || m.qui === 'ronaldo' ? 0.55 : 0.4) / v); return true;
  }
  // gestes au doigt : une suite de touches rapides, lue sur l'historique [{ z, t }] ; le plus long gagne
  function combo(h) {
    const vite = n => h.length >= n && h.slice(-n).every((q, i, l) => !i || q.t - l[i - 1].t < 260), [a, b, c] = h.slice(-3).map(q => q.z), cote = z => z === 'g' || z === 'd';
    if (vite(3) && cote(a) && cote(b) && a !== b) { if (c === a) return { nom: 'roulette', d: c === 'g' ? -1 : 1 }; if (c === 'tir') return { nom: 'tonnerre', d: b === 'g' ? -1 : 1 }; if (c === 'saut') return { nom: 'perilleux', d: b === 'g' ? -1 : 1 }; }
    const [e, f] = h.slice(-2).map(q => q.z); if (vite(2) && cote(e) && e === f) return { nom: 'pont', d: e === 'g' ? -1 : 1 };
    return null;
  }
  function faire(S, q) {
    const c = S.c; if (S.fini || c.canon || c.geste === 'assis') return;
    if (q.nom === 'pont' || q.nom === 'roulette') dribbler(S, q.d, q.nom === 'roulette');
    // le ballon tonnerre traverse tout mais ne revient pas ; devant le but, chacun tire à la régulière
    if (q.nom === 'tonnerre' && c.tenus && S.t > c.orage && c.x < S.N.finale) { c.dir = q.d; c.orage = S.t + 4; tirer(S, true); S.ev.push(['combo', c.x, c.y - 150, 'tonnerre']); }
    if (q.nom === 'perilleux' && c.sol && c.h > 100) { c.vy = -1190; c.sol = false; c.sup = null; c.propulse = true; c.coyote = c.tampon = 0; geste(c, 'retourne', 0.55); S.ev.push(['saut', c.x, c.y], ['combo', c.x, c.y - 150, 'perilleux']); }
  }
  // sombrero : SAUT encore en l'air, juste au-dessus d'un adversaire
  function sombrero(S) {
    const c = S.c, m = S.mechants.find(m => !m.mort && !(m.sonne > 0) && m.type !== 'fantome' && m.type !== 'pigeon' && Math.abs(m.x - c.x) < 150 && m.y - c.y > 20 && m.y - c.y < 330); if (!m || c.dribT > 0 || S.fou) return;
    c.vy = -660; c.propulse = true; c.tampon = 0; c.dribT = 1; m.sonne = 1.8; m.ph = ''; m.repos = 1; S.score += 200; geste(c, 'retourne', 0.4); S.ev.push(['combo', m.x, m.y - m.h - 40, 'sombrero']);
  }
  // petit pont : Côme file entre les jambes et l'adversaire reste sonné ; la roulette dure plus longtemps et protège de tout
  function dribbler(S, d, roule = false) {
    const c = S.c; if (c.dribT > 0 || !c.sol || c.canon || c.geste === 'assis' || c.h < 100 || S.fini) return;
    if (!c.sup && !auPixel(S, c.x + d * 150, c.y + 10)) return;   // jamais vers un trou
    c.dir = d; c.roule = roule; c.dribble = roule ? 0.6 : 0.34; c.dribT = roule ? 1.8 : 1; if (roule) { c.invuln = Math.max(c.invuln, 0.6); S.ev.push(['combo', c.x, c.y - 150, 'roulette']); } geste(c, roule ? 'roulette' : 'tacle', c.dribble); S.ev.push(['dribble', c.x, c.y]);
  }
  function mobiles(S, dt) {
    const c = S.c;
    for (const m of S.mobiles) {
      const x = m.x, y = m.y;
      if (m.type === 'bus') m.x = m.x0 + (((S.t * m.v + m.ph) % m.span) + m.span) % m.span;
      else if (m.type === 'tombe') {
        if (m.tt > 0) { m.tt += dt; if (m.tt > 0.65) { m.vy += 1500 * dt; m.y += m.vy * dt; } if (m.tt > 3.4 && c.sup !== m) { m.tt = m.vy = 0; m.y = m.y0; } }
      } else { const a = 2 * Math.PI * (S.t + m.ph) / m.per; m.x = m.x0 + m.ax * Math.sin(a); m.y = m.y0 + m.ay * Math.cos(a); }
      if (m.creux > 0) m.creux -= dt;
      if (c.sup !== m) continue;
      if (Math.abs(m.x - x) > 60) { c.sup = null; continue; }   // le bus repart de l'autre côté
      const v = c.vx; bougerX(S, c, m.x - x); c.vx = v; c.y += m.y - y;
    }
  }
  // on traverse une plateforme par-dessous, on se pose dessus en retombant
  function poser(S, avant) {
    const c = S.c; c.sup = null; if (c.vy < 0 || c.sol) return;
    for (const m of S.mobiles) if (Math.abs(c.x - m.x) < m.w / 2 + 14 && avant <= m.y + 9 && c.y >= m.y && !(m.tt > 1.3)) {
      if (m.type === 'nuage') { c.y = m.y; c.vy = S.tenu ? -1330 : -960; c.propulse = true; c.elan = 0; m.creux = 0.3; S.ev.push(['nuage', m.x, m.y]); return; }
      c.y = m.y; c.vy = 0; c.sol = true; c.sup = m;
      if (m.type === 'tombe' && !m.tt) { m.tt = 0.001; S.ev.push(['craque', m.x, m.y]); }
      return;
    }
  }
  function pieges(S, dt) {
    const c = S.c, rect = (x, w, haut, bas) => Math.abs(c.x - x) < w / 2 + 15 && c.y > haut + 8 && c.y - c.h < bas - 8;
    if (S.zone) return;
    for (const p of S.pieges.slice()) {
      if (p.type === 'jet') { const q = (S.t + p.ph) % p.per, on = q < p.dur; if (on && !p.on && Math.abs(c.x - p.x) < 700) S.ev.push(['jet', p.x, Y]); p.on = on; p.alerte = q > p.per - 0.5; if (on && q > 0.08 && rect(p.x, 44, Y - 300, Y)) toucher(S, p); }
      else if (p.type === 'mur') { const u = ((S.t + p.ph) % 2.4) / 0.95; p.y = Y - (u < 1 ? 4 * u * (1 - u) * 225 : 0); if (rect(p.x, p.w, p.y - 104, p.y)) toucher(S, p); }
      else if (p.type === 'canon') {
        const n = Math.floor((S.t + p.ph) / p.per); p.recul -= dt;
        if (n !== p.n) { p.n = n; const d = (c.x - p.x) * p.dir; if (d > -40 && d < 1150) { p.recul = 0.25; S.obus.push({ x: p.x + p.dir * 62, y: p.y, vx: p.dir * 270, r: 25, vie: 5 }); S.ev.push(['canon', p.x + p.dir * 50, p.y]); } }
      } else if (p.type === 'barre') { p.ang = S.t * p.v + p.ph; for (let i = 1; i <= p.n; i++) if (rect(p.x + Math.cos(p.ang) * i * 37, 26, p.y + Math.sin(p.ang) * i * 37 - 16, p.y + Math.sin(p.ang) * i * 37 + 16)) toucher(S, p); }
      else {
        p.t -= dt;
        if (p.etat === 0 && Math.abs(c.x - p.x) < 165 && c.y > p.y) { p.etat = 1; p.t = 0.16; }
        else if (p.etat === 1 && p.t <= 0) { p.y += 1000 * dt; if (p.y >= Y) { p.y = Y; p.etat = 2; p.t = 0.7; S.ev.push(['boum', p.x, Y]); } }
        else if (p.etat === 2 && p.t <= 0) { p.y -= 190 * dt; if (p.y <= p.haut) { p.y = p.haut; p.etat = 0; } }
        if (rect(p.x, 104, p.y - 120, p.y)) toucher(S, p);
      }
    }
    for (const o of S.obus) {
      o.x += o.vx * dt; o.vie -= dt; if (auPixel(S, o.x + Math.sign(o.vx) * o.r, o.y)) o.vie = 0;
      if (rect(o.x, o.r * 2 - 6, o.y - o.r, o.y + o.r)) { if (c.invuln <= 0 && c.or <= 0) o.vie = 0; toucher(S, o); }
      const b = S.balles.find(q => q.tir && !q.fin && Math.hypot(q.x - o.x, q.y - o.y) < q.r + o.r + 8);
      if (b && o.vie > 0) { o.vie = 0; S.score += 50; b.vx = Math.max(-420, Math.min(420, (c.x - b.x) / 0.95)); b.vy = -430; b.tir = false; b.t = 0; S.ev.push(['pan', o.x, o.y]); }
    }
    S.obus = S.obus.filter(o => o.vie > 0);
    const [de, a, v] = S.N.poursuite || [];
    if (de && !S.bouleFaite && !S.boule && c.x > de * TILE) { S.boule = { x: c.x - 620, y: Y - 92, r: 92, rot: 0 }; S.ev.push(['court', c.x, c.y]); }
    if (S.boule) {
      const b = S.boule; b.x = Math.max(b.x + v * dt, c.x - 760); b.rot += v * dt / b.r;
      if (Math.abs(b.x - c.x) < b.r + 4 && c.y > Y - 150) toucher(S, b);
      if (b.x > a * TILE) { S.boule = null; S.bouleFaite = true; S.score += 300; S.ev.push(['eclate', b.x, b.y]); }
    }
  }
  // moment fou : une étoile multicolore change les règles pendant quelques secondes
  function momentFou(S, dt) {
    const c = S.c, q = S.graine; if (!q) return;
    if (!q.pris && !S.zone && Math.abs(q.x - c.x) < 62 && c.y - c.h < q.y + 40 && c.y > q.y - 40) { q.pris = true; S.fou = { type: q.type, t: 11, n: 0 }; S.ev.push(['fou', c.x, c.y - 120, q.type]); }
    const mini = S.fou && S.fou.type === 'mini';
    if (mini && c.h > 100) { c.h = 50; c.w = 28; }
    if (!mini && c.h < 100) {   // il ne regrandit que s'il a la place
      c.h = 116; c.w = 50; for (const s of [-1, 1]) if (auPixel(S, c.x + s * 25, c.y - 20)) c.x -= s * 14;
    }
    if (!S.fou) return;
    if (mini && S.fou.t < 0.1 && (auPixel(S, c.x - 24, c.y - 100) || auPixel(S, c.x + 24, c.y - 100))) S.fou.t = 0.1;
    if (S.fou.type === 'aimant') for (const p of S.medailles) { const d = Math.hypot(p.x - c.x, p.y - c.y + 60); if (!p.pris && d < 460) { const v = Math.min(d, 780 * dt); p.x += (c.x - p.x) / d * v; p.y += (c.y - 60 - p.y) / d * v; } }
    S.fou.t -= dt; S.fou.n += dt;
    if (S.fou.type === 'pluie' && S.fou.n > 0.16) { S.fou.n = 0; const h = Math.abs(Math.sin(S.t * 91.7) * 4375.5) % 1; S.medailles.push({ x: c.x - 380 + h * 960, y: -20, vy: 250, pris: false }); }
    if (S.fou.t <= 0 || c.x > S.N.finale - 60) { S.fou = null; S.ev.push(['finfou', c.x, c.y]); }
  }
  function gardien(S, dt) {
    const g = S.gardien, c = S.c; g.joie -= dt; g.battu -= dt;
    if (!S.N.but || c.x < S.N.surface - 700 || S.zone) return;
    if (!S.fini && g.y >= Y && g.battu <= 0) { g.att -= dt; if (g.att <= 0) { g.vy = -880; g.y = Y - 1; g.att = [1.5, 1.15, 0.85][g.buts] / (S.diff ? S.dur : 0.85); g.sauts++;
        // en montant de ville en ville, le gardien ruse : maman feinte d'un petit saut, papa enchaîne deux sauts
        if (S.diff && S.n > 1 && g.sauts % 3 === 0) { if ((S.N.duo ? g.buts % 2 === 1 : S.N.gardien === 'maman')) { g.vy = -330; g.att = 0.5; } else g.att *= 0.6; } S.ev.push(['gsaut', g.x, g.y]); } }
    if (g.y < Y) { g.vy += PHYS.gravite * dt; g.y = Math.min(Y, g.y + g.vy * dt); }
  }

  // canons à Côme : il se glisse dedans, le canon vise, SAUT le fait partir
  function lanceurs(S, dt, k) {
    const c = S.c;
    for (const q of S.lanceurs) {
      q.repos -= dt; q.feu -= dt; q.ang = q.a + (q.b - q.a) * (0.5 - 0.5 * Math.cos(S.t * 2.1));
      if (!c.canon && q.repos <= 0 && !S.fini && Math.abs(c.x - q.x) < 50 && Math.abs(c.y - 60 - q.y) < 66) { c.canon = q; c.elan = 0; S.ev.push(['charge', q.x, q.y]); k.sautAppui = false; c.tampon = 0; }
    }
    const q = c.canon; if (!q) return false;
    c.x = q.x; c.y = Math.min(Y, q.y + 58); c.vx = c.vy = 0; c.sol = false; c.sup = null; c.dir = 1;
    if (k.sautAppui || k.tirAppui) { const a = q.ang * Math.PI / 180; k.sautAppui = k.tirAppui = false; c.canon = null; q.repos = 0.7; q.feu = 0.3; c.vx = c.elan = Math.cos(a) * q.v; c.vy = -Math.sin(a) * q.v; c.propulse = true; c.coyote = c.tampon = 0; S.ev.push(['lance', q.x + Math.cos(a) * 60, q.y - Math.sin(a) * 60]); return false; }
    return true;
  }
  function portes(S) {
    const c = S.c; if (S.passe && Math.abs(S.passe.x - c.x) > 70) S.passe = null;
    if (S.passe || !c.sol) return;
    const p = S.portes.find(q => !q.seule && Math.abs(q.x - c.x) < 24 && Math.abs(q.y - c.y) < 6); if (!p) return;
    const v = p.vers; c.x = v.x; c.y = v.y; c.vx = 0; c.invuln = Math.max(c.invuln, 0.6); S.passe = v; S.zone = zoneDe(v.x);
    if (S.zone) secret(S, 'vestiaires', c.x, c.y - 100); S.ev.push([v.x < p.x ? 'perdu' : 'porte', c.x, c.y]);
  }

  function pas(S, dt, k) {
    const c = S.c; S.t += dt; S.comboT -= dt;
    if (S.fini) { S.finT += dt; k = {}; }
    S.tenu = !!k.s; mobiles(S, dt); const dedans = lanceurs(S, dt, k);
    const glisse = c.sol && !c.sup && c.y >= Y - 1 && (S.N.glisse || []).some(([a, b]) => c.x > a * TILE && c.x < (b + 1) * TILE);
    const cible = c.geste === 'assis' ? 0 : (k.d ? 1 : 0) - (k.g ? 1 : 0);
    if (cible) { c.vx += cible * (glisse ? 900 : c.sol ? PHYS.accelSol : PHYS.accelAir) * dt; c.dir = cible; }
    else if (c.sol) { const f = (glisse ? 330 : PHYS.frein) * dt; c.vx = Math.abs(c.vx) <= f ? 0 : c.vx - Math.sign(c.vx) * f; }
    if (k.combo) faire(S, k.combo); if (k.sautAppui && !c.sol && c.coyote < 0) sombrero(S); c.dribT -= dt; c.dribble = c.sol ? c.dribble - dt : 0; if (c.dribble > 0) c.vx = c.dir * (c.roule ? 330 : 500);
    const vmax = c.dribble > 0 ? 500 : c.geste === 'touche' ? 420 : c.elan && !c.sol ? Math.max(PHYS.vitesse, Math.abs(c.elan)) : S.fou && S.fou.type === 'turbo' ? 440 : c.or > 0 ? 390 : PHYS.vitesse, lune = S.fou && S.fou.type === 'lune';
    c.vx = Math.max(-vmax, Math.min(vmax, c.vx));
    c.coyote = c.sol ? PHYS.coyote : c.coyote - dt;
    c.tampon = k.sautAppui ? PHYS.tampon : c.tampon - dt;
    if (c.tampon > 0 && c.coyote > 0 && c.geste !== 'assis') { c.vy = -PHYS.saut * (lune ? 0.8 : 1); c.tampon = c.coyote = 0; c.sol = false; S.ev.push(['saut', c.x, c.y]); }
    if (c.vy >= 0) c.propulse = false;
    if (!k.s && !c.propulse && c.vy < -PHYS.sautCoupe && c.geste !== 'touche') c.vy = -PHYS.sautCoupe;
    const ailes = S.fou && S.fou.type === 'ailes', entre = l => (l || []).find(([a, b]) => !S.zone && c.x > a * TILE && c.x < (b + 1) * TILE);
    if (ailes && k.sautAppui && !c.sol && c.vy > -780) { c.vy = -600; c.tampon = 0; c.propulse = true; S.ev.push(['aile', c.x, c.y - 60]); }
    c.vy = Math.min(ailes ? 420 : PHYS.chuteMax, c.vy + PHYS.gravite * (lune ? 0.42 : ailes ? 0.6 : 1) * dt);
    if (ailes && c.y < c.h + 8) c.vy = Math.max(0, c.vy);
    const air = entre(S.N.courants); if (air && c.y > air[2] * TILE) { c.vy = Math.max(-520, c.vy - 5600 * dt); c.propulse = true; }
    const vent = entre(S.N.vent), tapis = c.sol && !c.sup && c.y >= Y - 1 && entre(S.N.tapis), pousse = vent && !c.sol ? vent[2] : tapis ? tapis[2] : 0;
    if (pousse) { const v = c.vx; bougerX(S, c, pousse * dt); c.vx = v; }
    if (dedans) c.vy = 0; else bougerX(S, c, c.vx * dt);
    c.sol = false; const avantY = c.y; if (!dedans) { bougerY(S, c, c.vy * dt); poser(S, avantY); } if (c.sol) c.elan = 0; portes(S);
    c.x = Math.max(c.w / 2, S.zone ? c.x : Math.min(S.N.surface, c.x));
    c.dist += Math.abs(c.vx) * dt; c.invuln -= dt; c.tirT -= dt; c.or -= dt; c.gesteT -= dt; if (c.gesteT <= 0) c.geste = null;
    if (k.tirAppui) tirer(S);

    const col = Math.floor(c.x / TILE);
    if (c.y > ROWS * TILE + 60) {
      if (S.N.puits && !S.zone && col >= S.N.puits[0] && col <= S.N.puits[1]) { S.zone = 1; c.x = 198 * TILE; c.y = 4 * TILE; c.vx = c.vy = 0; c.invuln = 1; secret(S, 'vestiaires', c.x, c.y); S.ev.push(['porte', c.x, c.y]); }
      else if (c.filet) { c.brassard = c.filet = false; c.y = Math.min(c.y, Y + c.h); c.vy = -1330; c.propulse = true; c.invuln = 1.5; S.ev.push(['rattrape', c.x, Y - 60]); }
      else { S.ev.push(['chute', c.x, Y]); renaitre(S); }
    }
    if (S.zone && c.x > SORTIE * TILE) { S.zone = 0; c.x = (S.N.retour || RETOUR) * TILE; c.y = 4 * TILE; c.vx = c.vy = 0; c.invuln = 1.2; S.ev.push(['porte', c.x, c.y]); }
    if (lire(S, col, Math.floor((c.y - 60) / TILE)) === T.FAUX) secret(S, 'couloir', c.x, c.y - 100);
    if (S.N.toit && col >= S.N.toit[0] && col <= S.N.toit[1] && c.y <= 3 * TILE + 1 && c.sol) secret(S, 'toit', c.x, c.y - 100);

    for (const [i, [c0, c1, r0, r1]] of (S.N.caches || []).entries()) if (col >= c0 && col <= c1 && c.y > r0 * TILE && c.y <= (r1 + 1) * TILE) secret(S, 'cache' + i, c.x, c.y - 100);
    const a = S.mamie; a.t -= dt; if (S.aide && (S.aide.t -= dt) <= 0) S.aide = null;
    if (!a.vu && !S.zone && Math.abs(a.x - c.x) < 80 && c.y > Y - 90) { a.vu = true; a.t = 4; if (c.tenus < BMAX) c.tenus++; else S.score += 200; S.ev.push(['mamie', a.x, Y - 120, a.geste]); }
    // grand drapeau de fin : plus Côme l'attrape haut, plus il marque de points
    if (S.N.mat && !S.fini && !S.zone && c.x >= S.N.mat * TILE) { const v = 200 + Math.max(0, Math.round((Y - c.y) / 64)) * 300; S.fini = true; c.x = S.N.mat * TILE; c.vx = 0; S.score += v; S.ev.push(['mat', c.x, c.y - 120, v]); }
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
    if (!S.zone) for (const d of S.drapeaux) if (!d.pris && c.x > d.x) { d.pris = true; if (S.propre) S.dur = Math.min(ALLURE[S.diff][1], S.dur + 0.04); S.propre = true; S.reprise = d.x; S.ev.push(['drapeau', d.x, Y - 120]); }

    for (const m of S.mechants) {
      m.t += dt; m.choc -= dt;
      if (m.mort || m.choc > 0) continue;
      if (m.sonne > 0) { m.sonne -= dt; m.charge = false; continue; }
      if (c.dribble > 0 && !m.timide && m.type !== 'pigeon' && Math.abs(m.x - c.x) < (m.w + c.w) / 2 && c.y > m.y - m.h + 10 && c.y - c.h < m.y) { m.sonne = 1.8; m.ph = ''; m.repos = 1; S.ponts++; S.score += 150; S.ev.push(['pont', m.x, m.y - m.h]); continue; }
      bougerMechant(S, m, dt);
      if (!m.timide && Math.abs(m.x - c.x) < (m.w + c.w) / 2 - 8 && c.y > m.y - m.h + 10 && c.y - c.h < m.y) toucher(S, m);
    }
    for (const o of S.ondes) {
      o.x += o.vx * dt; o.vie -= dt; if (auPixel(S, o.x, o.y - 20)) o.vie = 0;
      if (Math.abs(o.x - c.x) < 36 && c.y > o.y - 34 && c.invuln <= 0 && c.or <= 0) { o.vie = 0; c.vx = 0; c.invuln = 1.6; geste(c, 'assis', 0.7); S.ev.push(['sonne', c.x, c.y - 130]); }
    }
    S.ondes = S.ondes.filter(o => o.vie > 0);
    momentFou(S, dt); pieges(S, dt); gardien(S, dt);
    for (const p of S.medailles) if (p.vy) { p.y += p.vy * dt; if (p.y > 900 || auPixel(S, p.x, p.y + 16)) p.pris = true; }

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
  const G = { combo, TILE, ROWS, SOL, COLS, BMAX, T, PHYS, BUT_H, BUTS, NIVEAUX, CAVE, CAVE_FIN, SORTIE, nouvelle, pas, lire, solide, source };
  if (typeof module !== 'undefined') module.exports = G; else racine.G = G;
})(this);
