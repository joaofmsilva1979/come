# python3 essai.py : fabrique essai/, une copie du jeu à publier à côté du vrai, sur la même adresse donc avec la même mémoire.
# Ses clés et son cache s'appellent « essai- » : elle ne lit, n'écrit et n'efface rien du vrai jeu. Images et sons restent partagés.
import json, pathlib, re
ici = pathlib.Path(__file__).parent; la = ici / 'essai'; la.mkdir(exist_ok=True)
SEL = "o.encode('come-defi')"   # sel du mot secret : le changer empêcherait de se retrouver en défi avec le vrai jeu
for nom in ['index.html', 'confidentialite.html', 'logique.js', 'jeu.js', 'album.js', 'compte.js', 'tirs.js', 'seance.js', 'sw.js']:
    t = (ici / nom).read_text().replace(SEL, '@SEL@').replace("'come-", "'essai-").replace('/^come-', '/^essai-').replace('@SEL@', SEL)
    t = re.sub(r'''(["'`(])(\./)?(assets|icons)/''', r'\1../\3/', t)
    if nom == 'index.html':
        for a, b in [('app-title" content="Côme"', 'app-title" content="Essai"'), ('<title>Côme, le roi du jongle', '<title>Essai : Côme, le roi du jongle')]:
            assert t.count(a) == 1, a; t = t.replace(a, b)
    reste = [l for l in re.findall(r'.{0,12}come-.{0,12}', t) if '//come-' not in l and "encode('come-defi" not in l]
    assert not reste, (nom, reste)
    (la / nom).write_text(t)
m = json.loads((ici / 'manifest.webmanifest').read_text()); m.update(name='Essai : Côme', short_name='Essai')
for i in m['icons']: i['src'] = '../' + i['src']
(la / 'manifest.webmanifest').write_text(json.dumps(m, ensure_ascii=False, indent=2) + '\n')
