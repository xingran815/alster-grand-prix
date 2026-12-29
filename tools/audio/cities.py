"""Songs and places of the other cities. Each city has a script of its own, cities_<name>.py; Hamburg's are in music.py and ambience.py.

    python3 tools/audio/cities_berlin.py [name ...]     prints the numbers that go into SOUND of src/cities/berlin/index.js
"""
import sys
from multiprocessing import Pool
import ambience, field


def _job(q):
    kind, name, f = q
    if kind == 'place':
        return kind, *ambience.make(name)
    r = f().finish()
    return kind, name, {'len': round(r['len'], 4), 'hot': r['hot'], 'bar': round(r['bar'], 5)}


def run(city, songs, beds, tapes):
    """songs: {name: function}, beds as in ambience.py, tapes as in field.py; the files are called <city>-<name>."""
    field.TAPES.update(tapes)
    ambience.BEDS.update({f'{city}-{n}': b for n, b in beds.items()})
    want = [n.removeprefix(city + '-') for n in sys.argv[1:]] or [*songs, *beds]
    if unknown := set(want) - {*songs, *beds}:
        sys.exit(f'{city} has no {", ".join(unknown)}')
    with Pool(2) as pool:  # the longest songs need 1 GB each
        for kind, name, info in pool.imap_unordered(_job, [('music', n, songs[n]) if n in songs else ('place', f'{city}-{n}', None) for n in want]):
            print(kind, name, info, flush=True)
